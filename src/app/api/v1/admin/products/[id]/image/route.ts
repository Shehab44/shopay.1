import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/db';
import { requireRoles } from '@/lib/auth-guard';
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  MAX_UPLOAD_INPUT_BYTES,
  StorageError,
  deleteImageByUrl,
  getActiveStorageProvider,
  uploadOptimizedImage,
} from '@/lib/storage';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Verify Authentication & RBAC (Defense-in-Depth)
    const authResult = await requireRoles(['ADMIN', 'PHOTOGRAPHER']);
    if (authResult instanceof NextResponse) return authResult;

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

    // 4. Extract & Validate File from Request
    const formData = await request.formData();
    const rawFile = formData.get('file');
    const file = rawFile instanceof File ? rawFile : null;

    if (!file) {
      return NextResponse.json({ error: 'لم يتم العثور على صورة' }, { status: 400 });
    }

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

    // 5. Optimize (EXIF rotate + strip metadata + 1200x1200 WebP) and Upload
    const uploadResult = await uploadOptimizedImage({
      buffer,
      folder: 'shopay/products',
      preset: 'product',
      filenameHint: product.matCode,
    });

    // 6. Save uploaded image to ProductImage table (Gallery)
    await prisma.productImage.create({
      data: {
        url: uploadResult.url,
        productId: id,
      },
    });

    // 7. Set mainImageUrl if currently empty, and auto-publish ONLY when both conditions are met:
    //    (has image + price > 0) for inactive unpublished products (isActive === false && publishedAt === null)
    const productUpdateData: {
      mainImageUrl?: string;
      isActive?: boolean;
      publishedAt?: Date;
    } = {};

    if (!product.mainImageUrl) {
      productUpdateData.mainImageUrl = uploadResult.url;
    }

    const canAutoPublish =
      product.isActive === false &&
      product.publishedAt === null &&
      product.price > 0;

    if (canAutoPublish) {
      productUpdateData.isActive = true;
      productUpdateData.publishedAt = new Date();
    }

    if (Object.keys(productUpdateData).length > 0) {
      await prisma.product.update({
        where: { id },
        data: productUpdateData,
      });
    }

    // 8. Always revalidate storefront and admin caches even for 2nd/3rd gallery images
    revalidatePath('/');
    revalidatePath('/category/all');
    revalidatePath(`/product/${product.matCode}`);
    revalidatePath('/admin/products');

    return NextResponse.json({
      success: true,
      imageUrl: uploadResult.url,
      bytes: uploadResult.bytes,
      width: uploadResult.width,
      height: uploadResult.height,
      autoPublished: canAutoPublish,
      awaitingPricing: product.price <= 0,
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
        stack: error instanceof Error ? error.stack : String(error),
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

    const body: { imageUrl?: unknown } = await request.json();
    const imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';

    if (!imageUrl) {
      return NextResponse.json({ error: 'لم يتم توفير رابط الصورة' }, { status: 400 });
    }

    // 3. Anti-IDOR Ownership Check BEFORE touching Cloud Storage or DB
    const product = await prisma.product.findUnique({
      where: { id },
      select: {
        id: true,
        matCode: true,
        mainImageUrl: true,
        images: {
          select: { id: true, url: true },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!product) {
      return NextResponse.json({ error: 'المنتج غير موجود' }, { status: 404 });
    }

    const belongsToProduct =
      product.mainImageUrl === imageUrl ||
      product.images.some((img) => img.url === imageUrl);

    if (!belongsToProduct) {
      return NextResponse.json(
        { success: false, error: 'Forbidden - هذه الصورة لا تنتمي إلى هذا المنتج' },
        { status: 403 }
      );
    }

    // 4. Delete from DB (ProductImage) and promote next mainImageUrl atomically
    const remainingImages = product.images.filter((img) => img.url !== imageUrl);
    const nextMainImage = remainingImages.length > 0 ? remainingImages[0].url : null;

    await prisma.$transaction(async (tx) => {
      await tx.productImage.deleteMany({
        where: {
          productId: id,
          url: imageUrl,
        },
      });

      if (product.mainImageUrl === imageUrl) {
        await tx.product.update({
          where: { id },
          data: { mainImageUrl: nextMainImage },
        });
      }
    });

    // 5. Delete verified product asset from cloud storage safely (Cloudinary or R2)
    await deleteImageByUrl(imageUrl);

    // 6. Always revalidate storefront and admin caches
    revalidatePath('/');
    revalidatePath('/category/all');
    revalidatePath(`/product/${product.matCode}`);
    revalidatePath('/admin/products');

    return NextResponse.json({ success: true, message: 'تم حذف الصورة بنجاح' });
  } catch (error: unknown) {
    console.error('Delete image error:', error);
    return NextResponse.json(
      {
        error: 'حدث خطأ أثناء حذف الصورة',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
