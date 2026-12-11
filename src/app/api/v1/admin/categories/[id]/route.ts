import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/auth-guard';
import { deleteImageByUrl } from '@/lib/storage';

const CATEGORY_INCLUDE = {
  parent: {
    select: {
      id: true,
      nameAr: true,
      codePrefix: true,
    },
  },
  _count: {
    select: {
      products: true,
      children: true,
    },
  },
} as const;

async function wouldCreateCategoryCycle(
  categoryId: number,
  candidateParentId: number
): Promise<boolean> {
  if (candidateParentId === categoryId) return true;

  const allCategories = await prisma.category.findMany({
    select: { id: true, parentId: true },
  });
  const parentById = new Map<number, number | null>();
  for (const cat of allCategories) {
    parentById.set(cat.id, cat.parentId);
  }

  let current: number | null = candidateParentId;
  const visited = new Set<number>();
  while (current !== null) {
    if (current === categoryId) return true;
    if (visited.has(current)) return true;
    visited.add(current);
    current = parentById.get(current) ?? null;
  }

  return false;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdmin();
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id } = await params;
    const categoryId = parseInt(id, 10);
    if (isNaN(categoryId) || categoryId <= 0) {
      return NextResponse.json(
        { success: false, error: 'معرف قسم غير صالح' },
        { status: 400 }
      );
    }

    const existing = await prisma.category.findUnique({
      where: { id: categoryId },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'القسم غير موجود' },
        { status: 404 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const updateData: {
      nameAr?: string;
      nameEn?: string | null;
      codePrefix?: string;
      displayOrder?: number;
      isActive?: boolean;
      imageUrl?: string | null;
      bannerImageUrl?: string | null;
      parentId?: number | null;
    } = {};

    if (body.nameAr !== undefined) {
      const nameAr = typeof body.nameAr === 'string' ? body.nameAr.trim() : '';
      if (!nameAr) {
        return NextResponse.json(
          { success: false, error: 'الاسم العربي للقسم لا يمكن أن يكون فارغاً' },
          { status: 400 }
        );
      }
      updateData.nameAr = nameAr;
    }

    if (body.nameEn !== undefined) {
      const nameEn = typeof body.nameEn === 'string' ? body.nameEn.trim() : '';
      updateData.nameEn = nameEn || existing.nameEn;
    }

    if (body.codePrefix !== undefined) {
      const codePrefix = typeof body.codePrefix === 'string' ? body.codePrefix.trim() : '';
      if (!codePrefix) {
        return NextResponse.json(
          { success: false, error: 'رمز بادئة القسم (codePrefix) مطلوب' },
          { status: 400 }
        );
      }
      if (/\s/.test(codePrefix)) {
        return NextResponse.json(
          { success: false, error: 'رمز بادئة القسم يجب أن لا يحتوي على مسافات' },
          { status: 400 }
        );
      }

      if (codePrefix !== existing.codePrefix) {
        const duplicate = await prisma.category.findUnique({
          where: { codePrefix },
          select: { id: true, nameAr: true },
        });
        if (duplicate && duplicate.id !== categoryId) {
          return NextResponse.json(
            {
              success: false,
              error: `رمز البادئة "${codePrefix}" مستخدم مسبقاً للقسم "${duplicate.nameAr}"`,
            },
            { status: 409 }
          );
        }
      }

      updateData.codePrefix = codePrefix;
    }

    if (body.displayOrder !== undefined) {
      const parsedOrder = Number(body.displayOrder);
      if (!Number.isFinite(parsedOrder)) {
        return NextResponse.json(
          { success: false, error: 'ترتيب العرض يجب أن يكون رقماً صحيحاً' },
          { status: 400 }
        );
      }
      updateData.displayOrder = Math.trunc(parsedOrder);
    }

    if (body.isActive !== undefined) {
      if (typeof body.isActive !== 'boolean') {
        return NextResponse.json(
          { success: false, error: 'قيمة حالة التفعيل غير صالحة' },
          { status: 400 }
        );
      }
      updateData.isActive = body.isActive;
    }

    if (body.imageUrl !== undefined) {
      updateData.imageUrl =
        typeof body.imageUrl === 'string' && body.imageUrl.trim() !== ''
          ? body.imageUrl.trim()
          : null;
    }

    if (body.bannerImageUrl !== undefined) {
      updateData.bannerImageUrl =
        typeof body.bannerImageUrl === 'string' && body.bannerImageUrl.trim() !== ''
          ? body.bannerImageUrl.trim()
          : null;
    }

    if (body.parentId !== undefined) {
      if (body.parentId === null || body.parentId === '') {
        updateData.parentId = null;
      } else {
        const parsedParent = Number(body.parentId);
        if (!Number.isInteger(parsedParent) || parsedParent <= 0) {
          return NextResponse.json(
            { success: false, error: 'معرف القسم الأب غير صالح' },
            { status: 400 }
          );
        }

        const parentExists = await prisma.category.findUnique({
          where: { id: parsedParent },
          select: { id: true },
        });
        if (!parentExists) {
          return NextResponse.json(
            { success: false, error: 'القسم الأب المحدد غير موجود' },
            { status: 400 }
          );
        }

        const createsCycle = await wouldCreateCategoryCycle(categoryId, parsedParent);
        if (createsCycle) {
          return NextResponse.json(
            {
              success: false,
              error: 'لا يمكن جعل القسم تابعاً لنفسه أو لأحد أقسامه الفرعية (ترابط دائري ممنوع)',
            },
            { status: 400 }
          );
        }

        updateData.parentId = parsedParent;
      }
    }

    const updated = await prisma.category.update({
      where: { id: categoryId },
      data: updateData,
      include: CATEGORY_INCLUDE,
    });

    const urlsToDelete: string[] = [];
    const previousImageUrl = existing.imageUrl?.trim() || null;
    const nextImageUrl = updated.imageUrl?.trim() || null;
    const nextBannerUrl = updated.bannerImageUrl?.trim() || null;
    if (
      updateData.imageUrl !== undefined &&
      previousImageUrl !== null &&
      previousImageUrl !== nextImageUrl &&
      previousImageUrl !== nextBannerUrl
    ) {
      urlsToDelete.push(previousImageUrl);
    }

    const previousBannerUrl = existing.bannerImageUrl?.trim() || null;
    if (
      updateData.bannerImageUrl !== undefined &&
      previousBannerUrl !== null &&
      previousBannerUrl !== nextBannerUrl &&
      previousBannerUrl !== nextImageUrl
    ) {
      urlsToDelete.push(previousBannerUrl);
    }

    if (urlsToDelete.length > 0) {
      await Promise.allSettled(urlsToDelete.map((url) => deleteImageByUrl(url)));
    }

    revalidatePath('/');
    revalidatePath('/', 'layout');
    revalidatePath('/admin/categories');

    return NextResponse.json({ success: true, category: updated });
  } catch (error: unknown) {
    console.error('Admin update category error:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء تحديث القسم' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdmin();
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id } = await params;
    const categoryId = parseInt(id, 10);
    if (isNaN(categoryId) || categoryId <= 0) {
      return NextResponse.json(
        { success: false, error: 'معرف قسم غير صالح' },
        { status: 400 }
      );
    }

    const existing = await prisma.category.findUnique({
      where: { id: categoryId },
      select: { id: true, nameAr: true, imageUrl: true, bannerImageUrl: true },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'القسم غير موجود' },
        { status: 404 }
      );
    }

    const productCount = await prisma.product.count({
      where: { categoryId },
    });

    if (productCount > 0) {
      return NextResponse.json(
        {
          success: false,
          error: `لا يمكن حذف القسم "${existing.nameAr}" لأنه مرتبط بـ ${productCount} منتج. قم بنقل المنتجات أو إخفاء القسم بدلاً من حذفه.`,
          productCount,
        },
        { status: 400 }
      );
    }

    await prisma.category.delete({
      where: { id: categoryId },
    });

    const urlsToDelete = new Set<string>();
    if (existing.imageUrl?.trim()) urlsToDelete.add(existing.imageUrl.trim());
    if (existing.bannerImageUrl?.trim()) urlsToDelete.add(existing.bannerImageUrl.trim());
    if (urlsToDelete.size > 0) {
      await Promise.allSettled(Array.from(urlsToDelete).map((url) => deleteImageByUrl(url)));
    }

    revalidatePath('/');
    revalidatePath('/', 'layout');
    revalidatePath('/admin/categories');

    return NextResponse.json({
      success: true,
      deletedId: categoryId,
    });
  } catch (error: unknown) {
    console.error('Admin delete category error:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء حذف القسم' },
      { status: 500 }
    );
  }
}
