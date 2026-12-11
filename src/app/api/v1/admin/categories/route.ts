import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/auth-guard';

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

export async function GET() {
  const authResult = await requireAdmin();
  if (authResult instanceof NextResponse) return authResult;

  try {
    const categories = await prisma.category.findMany({
      orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
      include: CATEGORY_INCLUDE,
    });

    return NextResponse.json({ success: true, categories });
  } catch (error) {
    console.error('Admin fetch categories error:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب الأقسام' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const authResult = await requireAdmin();
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body = await request.json().catch(() => ({}));

    const nameAr = typeof body.nameAr === 'string' ? body.nameAr.trim() : '';
    const nameEnRaw = typeof body.nameEn === 'string' ? body.nameEn.trim() : '';
    const codePrefix = typeof body.codePrefix === 'string' ? body.codePrefix.trim() : '';
    const imageUrl =
      typeof body.imageUrl === 'string' && body.imageUrl.trim() !== ''
        ? body.imageUrl.trim()
        : null;
    const bannerImageUrl =
      typeof body.bannerImageUrl === 'string' && body.bannerImageUrl.trim() !== ''
        ? body.bannerImageUrl.trim()
        : null;
    const isActive = typeof body.isActive === 'boolean' ? body.isActive : true;

    const rawOrder =
      body.displayOrder === '' || body.displayOrder === undefined || body.displayOrder === null
        ? 0
        : Number(body.displayOrder);
    const displayOrder = Number.isFinite(rawOrder) ? Math.trunc(rawOrder) : 0;

    let parentId: number | null = null;
    if (body.parentId !== undefined && body.parentId !== null && body.parentId !== '') {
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
      parentId = parsedParent;
    }

    if (!nameAr) {
      return NextResponse.json(
        { success: false, error: 'الاسم العربي للقسم مطلوب' },
        { status: 400 }
      );
    }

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

    const duplicate = await prisma.category.findUnique({
      where: { codePrefix },
      select: { id: true, nameAr: true },
    });

    if (duplicate) {
      return NextResponse.json(
        {
          success: false,
          error: `رمز البادئة "${codePrefix}" مستخدم مسبقاً للقسم "${duplicate.nameAr}"`,
        },
        { status: 409 }
      );
    }

    const created = await prisma.category.create({
      data: {
        nameAr,
        nameEn: nameEnRaw || nameAr,
        codePrefix,
        displayOrder,
        isActive,
        imageUrl,
        bannerImageUrl,
        parentId,
      },
      include: CATEGORY_INCLUDE,
    });

    revalidatePath('/');
    revalidatePath('/', 'layout');
    revalidatePath('/admin/categories');

    return NextResponse.json(
      { success: true, category: created },
      { status: 201 }
    );
  } catch (error) {
    console.error('Admin create category error:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء إنشاء القسم الجديد' },
      { status: 500 }
    );
  }
}
