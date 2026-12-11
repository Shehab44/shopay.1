import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/db';
import { requireAdmin, requireStaff } from '@/lib/auth-guard';
import { deleteImageByUrl } from '@/lib/storage';
import { isValidProductImageUrl } from '@/lib/storefront-stock';
import { normalizeProductSpecificationsInput } from '@/lib/home-sections';

const PHOTOGRAPHER_FORBIDDEN_FIELDS = [
  'price',
  'compareAtPrice',
  'costPrice',
  'isPriceLocked',
  'isNameLocked',
  'isReviewed',
  'allowOutOfStockOrder',
  'isActive',
  'stockQuantity',
  'categoryId',
  'subCategoryLabel',
] as const;

const PHOTOGRAPHER_SAFE_SELECT = {
  id: true,
  matCode: true,
  barcode: true,
  nameAr: true,
  description: true,
  specificationsJson: true,
  usageInstructions: true,
  mainImageUrl: true,
  categoryId: true,
  category: { select: { id: true, codePrefix: true, nameAr: true } },
} as const;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireStaff();
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id } = await params;
    const productId = parseInt(id, 10);
    if (isNaN(productId)) {
      return NextResponse.json({ error: 'معرف منتج غير صالح' }, { status: 400 });
    }

    if (authResult.role === 'PHOTOGRAPHER') {
      const product = await prisma.product.findUnique({
        where: { id: productId },
        select: PHOTOGRAPHER_SAFE_SELECT,
      });

      if (!product) {
        return NextResponse.json({ error: 'المنتج غير موجود' }, { status: 404 });
      }

      return NextResponse.json({ success: true, product });
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: { category: true },
    });

    if (!product) {
      return NextResponse.json({ error: 'المنتج غير موجود' }, { status: 404 });
    }

    return NextResponse.json({ success: true, product });
  } catch (error: unknown) {
    console.error('Admin get product error:', error instanceof Error ? error.message : String(error));
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب بيانات المنتج' }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireStaff();
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id } = await params;
    const productId = parseInt(id, 10);
    if (isNaN(productId)) {
      return NextResponse.json({ error: 'معرف منتج غير صالح' }, { status: 400 });
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: { _count: { select: { images: true } } },
    });
    if (!product) {
      return NextResponse.json({ error: 'المنتج غير موجود' }, { status: 404 });
    }

    const body = await request.json();

    // Strict RBAC enforcement & financial field redaction for PHOTOGRAPHER
    if (authResult.role === 'PHOTOGRAPHER') {
      const attemptedForbidden = PHOTOGRAPHER_FORBIDDEN_FIELDS.filter(
        (field) => body[field] !== undefined
      );
      if (attemptedForbidden.length > 0) {
        return NextResponse.json(
          {
            success: false,
            error: 'صلاحية المصوّر تقتصر على الصور والاسم والوصف فقط ولا تسمح بتعديل الأسعار أو الكميات أو الحالة.',
          },
          { status: 403 }
        );
      }

      const photoUpdateData: import('@prisma/client').Prisma.ProductUpdateInput = {};
      if (body.nameAr !== undefined) {
        const cleanName = String(body.nameAr).trim();
        if (!cleanName) {
          return NextResponse.json({ error: 'اسم المنتج لا يمكن أن يكون فارغاً' }, { status: 400 });
        }
        photoUpdateData.nameAr = cleanName;
        if (cleanName !== product.nameAr) {
          photoUpdateData.isNameLocked = true;
        }
      }
      if (body.nameEn !== undefined) {
        photoUpdateData.isNameLocked = true;
      }
      if (body.description !== undefined) photoUpdateData.description = body.description;
      if (body.specificationsJson !== undefined || body.specifications !== undefined) {
        const specsParsed = normalizeProductSpecificationsInput(
          body.specifications !== undefined ? body.specifications : body.specificationsJson
        );
        if (!specsParsed.ok) {
          return NextResponse.json({ error: specsParsed.error }, { status: 400 });
        }
        photoUpdateData.specificationsJson = specsParsed.json;
      }
      if (body.usageInstructions !== undefined) {
        photoUpdateData.usageInstructions =
          typeof body.usageInstructions === 'string' && body.usageInstructions.trim() !== ''
            ? body.usageInstructions.trim().slice(0, 4000)
            : null;
      }

      const updated = await prisma.product.update({
        where: { id: productId },
        data: photoUpdateData,
        select: PHOTOGRAPHER_SAFE_SELECT,
      });

      revalidatePath('/');
      revalidatePath(`/product/${updated.matCode}`);
      revalidatePath('/admin/products');
      return NextResponse.json({ success: true, product: updated, autoPublished: false });
    }

    // ADMIN and ACCOUNTANT update flow
    if (authResult.role === 'ACCOUNTANT' && body.stockQuantity !== undefined) {
      return NextResponse.json(
        {
          success: false,
          error:
            'صلاحية المحاسب لا تسمح بتعديل كمية المخزون. تعديل المخزون محصور بالمدير العام ومزامنة المنارة فقط.',
        },
        { status: 403 }
      );
    }

    const updateData: import('@prisma/client').Prisma.ProductUpdateInput = {};

    if (body.nameAr !== undefined) {
      const cleanName = String(body.nameAr).trim();
      if (!cleanName) {
        return NextResponse.json({ error: 'اسم المنتج لا يمكن أن يكون فارغاً' }, { status: 400 });
      }
      updateData.nameAr = cleanName;
      if (cleanName !== product.nameAr) {
        updateData.isNameLocked = true;
      }
    }
    if (body.nameEn !== undefined) {
      updateData.isNameLocked = true;
    }

    if (body.description !== undefined) updateData.description = body.description;
    if (body.specificationsJson !== undefined || body.specifications !== undefined) {
      const specsParsed = normalizeProductSpecificationsInput(
        body.specifications !== undefined ? body.specifications : body.specificationsJson
      );
      if (!specsParsed.ok) {
        return NextResponse.json({ error: specsParsed.error }, { status: 400 });
      }
      updateData.specificationsJson = specsParsed.json;
    }
    if (body.usageInstructions !== undefined) {
      updateData.usageInstructions =
        typeof body.usageInstructions === 'string' && body.usageInstructions.trim() !== ''
          ? body.usageInstructions.trim().slice(0, 4000)
          : null;
    }
    if (body.isActive !== undefined) updateData.isActive = Boolean(body.isActive);
    if (body.allowOutOfStockOrder !== undefined) {
      updateData.allowOutOfStockOrder = Boolean(body.allowOutOfStockOrder);
    }
    if (body.stockQuantity !== undefined && authResult.role === 'ADMIN') {
      const parsedStock = parseInt(String(body.stockQuantity), 10);
      if (!Number.isFinite(parsedStock) || parsedStock < 0) {
        return NextResponse.json({ error: 'كمية المخزون غير صالحة' }, { status: 400 });
      }
      updateData.stockQuantity = parsedStock;
    }

    if (body.mainImageUrl !== undefined && authResult.role === 'ADMIN') {
      const nextUrl =
        typeof body.mainImageUrl === 'string' && body.mainImageUrl.trim() !== ''
          ? body.mainImageUrl.trim()
          : null;
      updateData.mainImageUrl = nextUrl;
      updateData.hasImage =
        isValidProductImageUrl(nextUrl) || product._count.images > 0;
    }

    let autoPublished = false;
    if (body.price !== undefined) {
      const parsedPrice = parseFloat(body.price);
      if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
        return NextResponse.json({ error: 'السعر غير صالح' }, { status: 400 });
      }
      const roundedPrice = Math.round(parsedPrice * 100) / 100;
      updateData.price = roundedPrice;

      if (roundedPrice > 0) {
        // Silently lock price AND mark as reviewed in the background
        updateData.isPriceLocked = true;
        updateData.isReviewed = true;

        const effectiveMainUrl =
          updateData.mainImageUrl !== undefined
            ? (updateData.mainImageUrl as string | null)
            : product.mainImageUrl;
        const hasImage =
          isValidProductImageUrl(effectiveMainUrl) || product._count.images > 0;

        if (hasImage !== product.hasImage && updateData.hasImage === undefined) {
          updateData.hasImage = hasImage;
        }

        if (hasImage && product.isActive === false && product.publishedAt === null) {
          updateData.isActive = true;
          updateData.publishedAt = new Date();
          autoPublished = true;
        }
      }
    }

    if (body.compareAtPrice !== undefined) {
      if (body.compareAtPrice === null || String(body.compareAtPrice).trim() === '') {
        updateData.compareAtPrice = null;
      } else {
        const parsedCompare = parseFloat(String(body.compareAtPrice));
        if (!Number.isFinite(parsedCompare) || parsedCompare < 0) {
          return NextResponse.json({ error: 'السعر قبل الخصم غير صالح' }, { status: 400 });
        }
        const roundedCompare = Math.round(parsedCompare * 100) / 100;
        updateData.compareAtPrice = roundedCompare > 0 ? roundedCompare : null;
      }
    }

    if (body.categoryId !== undefined) {
      if (body.categoryId === null || body.categoryId === '') {
        updateData.category = { disconnect: true };
      } else {
        const catId = parseInt(body.categoryId, 10);
        if (isNaN(catId)) {
          return NextResponse.json({ error: 'معرف القسم غير صالح' }, { status: 400 });
        }
        const categoryExists = await prisma.category.findUnique({ where: { id: catId } });
        if (!categoryExists) {
          return NextResponse.json({ error: 'القسم المحدد غير موجود' }, { status: 400 });
        }
        updateData.category = { connect: { id: catId } };
      }
    }

    if (body.subCategoryLabel !== undefined) {
      if (body.subCategoryLabel === null || body.subCategoryLabel.trim() === '') {
        updateData.subCategoryLabel = null;
      } else {
        updateData.subCategoryLabel = body.subCategoryLabel.trim();
      }
    }

    const updated = await prisma.product.update({
      where: { id: productId },
      data: updateData,
      include: { category: true },
    });

    revalidatePath('/');
    revalidatePath('/category/all');
    revalidatePath(`/product/${updated.matCode}`);
    revalidatePath('/admin/products');

    return NextResponse.json({ success: true, product: updated, autoPublished });
  } catch (error: unknown) {
    console.error('Admin update product error:', error instanceof Error ? error.message : String(error));
    return NextResponse.json({ error: 'حدث خطأ أثناء تحديث المنتج' }, { status: 500 });
  }
}

export const PATCH = PUT;

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdmin();
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id } = await params;
    const productId = parseInt(id, 10);
    if (isNaN(productId) || productId <= 0) {
      return NextResponse.json({ error: 'معرف منتج غير صالح' }, { status: 400 });
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: {
        id: true,
        matCode: true,
        mainImageUrl: true,
        images: {
          select: { url: true },
        },
      },
    });

    if (!product) {
      return NextResponse.json({ error: 'المنتج غير موجود' }, { status: 404 });
    }

    await prisma.product.delete({ where: { id: productId } });

    const imageUrls = new Set<string>();
    if (product.mainImageUrl?.trim()) {
      imageUrls.add(product.mainImageUrl.trim());
    }
    for (const img of product.images) {
      if (img.url?.trim()) {
        imageUrls.add(img.url.trim());
      }
    }

    if (imageUrls.size > 0) {
      await Promise.allSettled(
        Array.from(imageUrls).map((url) => deleteImageByUrl(url))
      );
    }

    revalidatePath('/');
    revalidatePath('/category/all');
    revalidatePath(`/product/${product.matCode}`);
    revalidatePath('/admin/products');
    return NextResponse.json({ success: true, message: 'تم حذف المنتج بنجاح' });
  } catch (error: unknown) {
    console.error('Admin delete product error:', error instanceof Error ? error.message : String(error));
    return NextResponse.json({ error: 'حدث خطأ أثناء حذف المنتج' }, { status: 500 });
  }
}
