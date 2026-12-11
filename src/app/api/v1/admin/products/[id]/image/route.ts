import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/db';
import { requireRoles } from '@/lib/auth-guard';
import { isValidProductImageUrl } from '@/lib/storefront-stock';
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  MAX_UPLOAD_INPUT_BYTES,
  MAX_UPLOAD_REQUEST_BYTES,
  StorageError,
  deleteImageByUrl,
  getActiveStorageProvider,
  hasValidImageMagicBytes,
  uploadOptimizedImage,
} from '@/lib/storage';
import { checkRateLimit, getClientIp, uploadCache } from '@/lib/rateLimit';

type ProductImageType = 'STUDIO_WHITE' | 'LIFESTYLE';

function parseProductImageType(
  raw: unknown,
  fallback?: ProductImageType
): ProductImageType | null {
  if (raw === undefined || raw === null || raw === '') {
    return fallback ?? null;
  }
  if (typeof raw !== 'string') {
    return null;
  }
  const normalized = raw.trim().toUpperCase();
  if (normalized === 'STUDIO_WHITE' || normalized === 'LIFESTYLE') {
    return normalized;
  }
  return null;
}

function parseFormBoolean(raw: unknown): boolean {
  if (typeof raw === 'boolean') return raw;
  if (typeof raw === 'string') {
    const normalized = raw.trim().toLowerCase();
    return normalized === 'true' || normalized === '1' || normalized === 'yes';
  }
  return false;
}

function revalidateProductMediaPaths(productId: number, matCode: string) {
  revalidatePath('/');
  revalidatePath('/category/all');
  revalidatePath(`/product/${matCode}`);
  revalidatePath('/admin/products');
  revalidatePath(`/admin/products/${productId}/edit`);
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await requireRoles(['ADMIN', 'PHOTOGRAPHER']);
    if (authResult instanceof NextResponse) return authResult;

    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id, 10);
    if (isNaN(id) || id <= 0) {
      return NextResponse.json({ error: 'معرف المنتج غير صحيح' }, { status: 400 });
    }

    const product = await prisma.product.findUnique({
      where: { id },
      select: {
        id: true,
        matCode: true,
        nameAr: true,
        mainImageUrl: true,
        images: {
          select: {
            id: true,
            url: true,
            type: true,
            sortOrder: true,
            createdAt: true,
          },
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        },
      },
    });

    if (!product) {
      return NextResponse.json({ error: 'المنتج غير موجود' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      product: {
        id: product.id,
        matCode: product.matCode,
        nameAr: product.nameAr,
        mainImageUrl: product.mainImageUrl,
      },
      mainImageUrl: product.mainImageUrl,
      images: product.images,
    });
  } catch (error: unknown) {
    console.error('Get product images error:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء جلب صور المنتج' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Verify Authentication & RBAC (Defense-in-Depth)
    const authResult = await requireRoles(['ADMIN', 'PHOTOGRAPHER']);
    if (authResult instanceof NextResponse) return authResult;

    const ip = getClientIp(request);
    const rate = checkRateLimit(uploadCache, `prod_upload_${authResult.user.id}_${ip}`, 40);
    if (!rate.success) {
      return NextResponse.json(
        { error: 'تم تجاوز الحد الأقصى لرفع الصور في الدقيقة. يرجى الانتظار قليلاً.' },
        { status: 429 }
      );
    }

    const rawContentLength = request.headers.get('content-length');
    if (rawContentLength) {
      const parsedLength = Number(rawContentLength);
      if (Number.isFinite(parsedLength) && parsedLength > MAX_UPLOAD_REQUEST_BYTES) {
        return NextResponse.json(
          { error: 'حجم الطلب يتجاوز الحد الأقصى المسموح (12MB)' },
          { status: 413 }
        );
      }
    }

    // 2. Fail Closed: Verify active storage provider configuration
    getActiveStorageProvider();

    // 3. Validate Product
    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id, 10);
    if (isNaN(id) || id <= 0) {
      return NextResponse.json({ error: 'معرف المنتج غير صحيح' }, { status: 400 });
    }

    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) {
      return NextResponse.json({ error: 'المنتج غير موجود' }, { status: 404 });
    }

    // 4. Extract & Validate File + Metadata from Request
    const formData = await request.formData();
    const rawFile = formData.get('file');
    const file = rawFile instanceof File ? rawFile : null;

    if (!file) {
      return NextResponse.json({ error: 'لم يتم العثور على صورة' }, { status: 400 });
    }

    const imageType = parseProductImageType(formData.get('type'), 'STUDIO_WHITE');
    if (!imageType) {
      return NextResponse.json(
        { error: 'نوع الصورة غير صالح. القيم المسموحة: STUDIO_WHITE أو LIFESTYLE' },
        { status: 400 }
      );
    }

    const setAsMain = parseFormBoolean(formData.get('setAsMain'));

    if (file.size <= 0) {
      return NextResponse.json({ error: 'ملف الصورة فارغ' }, { status: 400 });
    }

    if (file.size > MAX_UPLOAD_INPUT_BYTES) {
      return NextResponse.json(
        { error: 'حجم الصورة يتجاوز الحد الأقصى المسموح (10MB قبل الضغط)' },
        { status: 400 }
      );
    }

    if (file.type && !ALLOWED_UPLOAD_MIME_TYPES.has(file.type.toLowerCase())) {
      return NextResponse.json(
        { error: 'صيغة الملف غير مدعومة. يرجى رفع صورة بصيغة JPEG أو PNG أو WebP' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (!hasValidImageMagicBytes(buffer)) {
      return NextResponse.json(
        { error: 'توقيع الملف غير صالح كصورة. يرجى رفع صورة حقيقية بصيغة JPEG أو PNG أو WebP' },
        { status: 400 }
      );
    }

    // 5. Optimize (EXIF rotate + strip metadata + 1200x1200 WebP) and Upload
    const uploadResult = await uploadOptimizedImage({
      buffer,
      folder: 'shopay/products',
      preset: 'product',
      filenameHint: product.matCode,
    });

    // 6. Save uploaded image to ProductImage table with automatic sortOrder + update Product atomically
    const canAutoPublish =
      product.isActive === false &&
      product.publishedAt === null &&
      product.price > 0;

    const { createdImage, nextMainImageUrl } = await prisma.$transaction(async (tx) => {
      const aggregate = await tx.productImage.aggregate({
        where: { productId: id },
        _max: { sortOrder: true },
      });
      const nextSortOrder = (aggregate._max.sortOrder ?? -1) + 1;

      const created = await tx.productImage.create({
        data: {
          url: uploadResult.url,
          type: imageType,
          sortOrder: nextSortOrder,
          displayOrder: nextSortOrder,
          productId: id,
        },
        select: {
          id: true,
          url: true,
          type: true,
          sortOrder: true,
          createdAt: true,
        },
      });

      const productUpdateData: {
        mainImageUrl?: string;
        hasImage?: boolean;
        isActive?: boolean;
        publishedAt?: Date;
      } = {};

      if (setAsMain || !product.mainImageUrl) {
        productUpdateData.mainImageUrl = uploadResult.url;
      }

      if (isValidProductImageUrl(uploadResult.url) && !product.hasImage) {
        productUpdateData.hasImage = true;
      }

      if (canAutoPublish) {
        productUpdateData.isActive = true;
        productUpdateData.publishedAt = new Date();
      }

      if (Object.keys(productUpdateData).length > 0) {
        await tx.product.update({
          where: { id },
          data: productUpdateData,
        });
      }

      return {
        createdImage: created,
        nextMainImageUrl: productUpdateData.mainImageUrl ?? product.mainImageUrl,
      };
    });

    // 7. Always revalidate storefront and admin caches even for 2nd/3rd gallery images
    revalidateProductMediaPaths(id, product.matCode);

    const isPhotographer = authResult.role === 'PHOTOGRAPHER';

    return NextResponse.json({
      success: true,
      imageUrl: uploadResult.url,
      image: createdImage,
      mainImageUrl: nextMainImageUrl,
      bytes: uploadResult.bytes,
      width: uploadResult.width,
      height: uploadResult.height,
      ...(isPhotographer
        ? {}
        : {
            autoPublished: canAutoPublish,
            awaitingPricing: product.price <= 0,
          }),
    });
  } catch (error: unknown) {
    console.error('Upload image error:', error);

    if (error instanceof StorageError && error.statusCode === 400) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json(
        { error: 'حدث خطأ أثناء رفع الصورة. يرجى المحاولة لاحقاً أو الاتصال بالدعم.' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        error:
          (error instanceof Error ? error.message : String(error)) ||
          'حدث خطأ أثناء رفع الصورة',
      },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Verify Authentication & RBAC
    const authResult = await requireRoles(['ADMIN', 'PHOTOGRAPHER']);
    if (authResult instanceof NextResponse) return authResult;

    // 2. Validate Product ID & Payload
    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id, 10);
    if (isNaN(id) || id <= 0) {
      return NextResponse.json({ error: 'معرف المنتج غير صحيح' }, { status: 400 });
    }

    let body: {
      imageId?: unknown;
      imageUrl?: unknown;
      setAsMain?: unknown;
      type?: unknown;
      sortOrder?: unknown;
    };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'بيانات الطلب غير صالحة' }, { status: 400 });
    }

    const imageId = typeof body.imageId === 'string' ? body.imageId.trim() : '';
    const imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';

    if (!imageId && !imageUrl) {
      return NextResponse.json(
        { error: 'يجب تحديد معرف الصورة (imageId) أو رابطها (imageUrl)' },
        { status: 400 }
      );
    }

    if (body.setAsMain !== undefined && typeof body.setAsMain !== 'boolean') {
      return NextResponse.json({ error: 'قيمة setAsMain يجب أن تكون منطقية' }, { status: 400 });
    }
    const setAsMain = body.setAsMain === true;

    let nextType: ProductImageType | undefined;
    if (body.type !== undefined) {
      const parsedType = parseProductImageType(body.type);
      if (!parsedType) {
        return NextResponse.json(
          { error: 'نوع الصورة غير صالح. القيم المسموحة: STUDIO_WHITE أو LIFESTYLE' },
          { status: 400 }
        );
      }
      nextType = parsedType;
    }

    let nextSortOrder: number | undefined;
    if (body.sortOrder !== undefined) {
      const parsedOrder = Number(body.sortOrder);
      if (!Number.isInteger(parsedOrder) || parsedOrder < 0) {
        return NextResponse.json(
          { error: 'ترتيب الصورة (sortOrder) يجب أن يكون عدداً صحيحاً غير سالب' },
          { status: 400 }
        );
      }
      nextSortOrder = parsedOrder;
    }

    if (!setAsMain && nextType === undefined && nextSortOrder === undefined) {
      return NextResponse.json(
        { error: 'لم يتم تحديد أي تعديل مطلوب (setAsMain أو type أو sortOrder)' },
        { status: 400 }
      );
    }

    // 3. Anti-IDOR Ownership Check BEFORE modifying anything
    const product = await prisma.product.findUnique({
      where: { id },
      select: {
        id: true,
        matCode: true,
        mainImageUrl: true,
        images: {
          select: {
            id: true,
            url: true,
            type: true,
            sortOrder: true,
            createdAt: true,
          },
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        },
      },
    });

    if (!product) {
      return NextResponse.json({ error: 'المنتج غير موجود' }, { status: 404 });
    }

    const matchedImage = imageId
      ? product.images.find(
          (img) => img.id === imageId && (!imageUrl || img.url === imageUrl)
        )
      : product.images.find((img) => img.url === imageUrl);

    const matchesLegacyMainOnly =
      !matchedImage && Boolean(imageUrl) && product.mainImageUrl === imageUrl;

    if (!matchedImage && !matchesLegacyMainOnly) {
      return NextResponse.json(
        { success: false, error: 'Forbidden - هذه الصورة لا تنتمي إلى هذا المنتج' },
        { status: 403 }
      );
    }

    const targetUrl = matchedImage ? matchedImage.url : imageUrl;

    // 4. Execute requested updates atomically
    const { updatedImage, nextMainImageUrl, updatedImages } = await prisma.$transaction(
      async (tx) => {
        let imageRecord = matchedImage ?? null;

        if (matchedImage) {
          if (nextType !== undefined || nextSortOrder !== undefined) {
            imageRecord = await tx.productImage.update({
              where: { id: matchedImage.id },
              data: {
                ...(nextType !== undefined ? { type: nextType } : {}),
                ...(nextSortOrder !== undefined
                  ? { sortOrder: nextSortOrder, displayOrder: nextSortOrder }
                  : {}),
              },
              select: {
                id: true,
                url: true,
                type: true,
                sortOrder: true,
                createdAt: true,
              },
            });
          }
        } else if (matchesLegacyMainOnly) {
          const order = nextSortOrder ?? 0;
          imageRecord = await tx.productImage.create({
            data: {
              url: targetUrl,
              productId: id,
              type: nextType ?? 'STUDIO_WHITE',
              sortOrder: order,
              displayOrder: order,
            },
            select: {
              id: true,
              url: true,
              type: true,
              sortOrder: true,
              createdAt: true,
            },
          });
        }

        let finalMainUrl = product.mainImageUrl;
        const patchProductData: { mainImageUrl?: string; hasImage?: boolean } = {};
        if (setAsMain && product.mainImageUrl !== targetUrl) {
          patchProductData.mainImageUrl = targetUrl;
          finalMainUrl = targetUrl;
        }
        if (isValidProductImageUrl(targetUrl)) {
          patchProductData.hasImage = true;
        }
        if (Object.keys(patchProductData).length > 0) {
          await tx.product.update({
            where: { id },
            data: patchProductData,
          });
        }

        const allImages = await tx.productImage.findMany({
          where: { productId: id },
          select: {
            id: true,
            url: true,
            type: true,
            sortOrder: true,
            createdAt: true,
          },
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        });

        return {
          updatedImage: imageRecord,
          nextMainImageUrl: finalMainUrl,
          updatedImages: allImages,
        };
      }
    );

    // 5. Revalidate storefront and admin caches
    revalidateProductMediaPaths(id, product.matCode);

    return NextResponse.json({
      success: true,
      image: updatedImage,
      mainImageUrl: nextMainImageUrl,
      images: updatedImages,
    });
  } catch (error: unknown) {
    console.error('Update product image error:', error);
    return NextResponse.json(
      process.env.NODE_ENV === 'production'
        ? { error: 'حدث خطأ أثناء تحديث بيانات الصورة، يرجى المحاولة لاحقاً' }
        : {
            error: 'حدث خطأ أثناء تحديث بيانات الصورة',
            details: error instanceof Error ? error.message : String(error),
          },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Verify Authentication & RBAC
    const authResult = await requireRoles(['ADMIN', 'PHOTOGRAPHER']);
    if (authResult instanceof NextResponse) return authResult;

    // 2. Validate Product ID & Payload
    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id, 10);
    if (isNaN(id) || id <= 0) {
      return NextResponse.json({ error: 'معرف المنتج غير صحيح' }, { status: 400 });
    }

    const body: { imageUrl?: unknown; imageId?: unknown } = await request.json();
    const rawImageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
    const rawImageId = typeof body.imageId === 'string' ? body.imageId.trim() : '';

    if (!rawImageUrl && !rawImageId) {
      return NextResponse.json({ error: 'لم يتم توفير رابط أو معرف الصورة' }, { status: 400 });
    }

    // 3. Anti-IDOR Ownership Check BEFORE touching Cloud Storage or DB
    const product = await prisma.product.findUnique({
      where: { id },
      select: {
        id: true,
        matCode: true,
        mainImageUrl: true,
        images: {
          select: { id: true, url: true, sortOrder: true, createdAt: true },
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        },
      },
    });

    if (!product) {
      return NextResponse.json({ error: 'المنتج غير موجود' }, { status: 404 });
    }

    const matchedById = rawImageId
      ? product.images.find((img) => img.id === rawImageId)
      : undefined;

    const imageUrl = rawImageUrl || matchedById?.url || '';

    const belongsToProduct =
      Boolean(imageUrl) &&
      (product.mainImageUrl === imageUrl ||
        product.images.some((img) => img.url === imageUrl));

    if (!belongsToProduct || (rawImageId && !matchedById)) {
      return NextResponse.json(
        { success: false, error: 'Forbidden - هذه الصورة لا تنتمي إلى هذا المنتج' },
        { status: 403 }
      );
    }

    // 4. Delete from DB (ProductImage), promote next mainImageUrl, and sync hasImage atomically
    const remainingImages = product.images.filter((img) => img.url !== imageUrl);
    const nextMainImage =
      product.mainImageUrl === imageUrl
        ? remainingImages.length > 0
          ? remainingImages[0].url
          : null
        : product.mainImageUrl;
    const nextHasImage =
      isValidProductImageUrl(nextMainImage) ||
      remainingImages.some((img) => isValidProductImageUrl(img.url));

    await prisma.$transaction(async (tx) => {
      await tx.productImage.deleteMany({
        where: {
          productId: id,
          url: imageUrl,
        },
      });

      await tx.product.update({
        where: { id },
        data: {
          ...(product.mainImageUrl === imageUrl ? { mainImageUrl: nextMainImage } : {}),
          hasImage: nextHasImage,
        },
      });
    });

    // 5. Delete verified product asset from cloud storage safely (Cloudinary or R2)
    await deleteImageByUrl(imageUrl);

    // 6. Always revalidate storefront and admin caches
    revalidateProductMediaPaths(id, product.matCode);

    return NextResponse.json({
      success: true,
      message: 'تم حذف الصورة بنجاح',
      mainImageUrl: nextMainImage,
    });
  } catch (error: unknown) {
    console.error('Delete image error:', error);
    return NextResponse.json(
      process.env.NODE_ENV === 'production'
        ? { error: 'حدث خطأ أثناء حذف الصورة، يرجى المحاولة لاحقاً' }
        : {
            error: 'حدث خطأ أثناء حذف الصورة',
            details: error instanceof Error ? error.message : String(error),
          },
      { status: 500 }
    );
  }
}
