import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/auth-guard';

export async function GET() {
  const authResult = await requireAdmin();
  if (authResult instanceof NextResponse) return authResult;

  try {
    const categories = await prisma.category.findMany({
      orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
      include: {
        _count: {
          select: { products: true },
        },
      },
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
    const body = await request.json();

    const nameAr = typeof body.nameAr === 'string' ? body.nameAr.trim() : '';
    const nameEnRaw = typeof body.nameEn === 'string' ? body.nameEn.trim() : '';
    const codePrefix = typeof body.codePrefix === 'string' ? body.codePrefix.trim() : '';
    const imageUrl =
      typeof body.imageUrl === 'string' && body.imageUrl.trim() !== ''
        ? body.imageUrl.trim()
        : null;
    const isActive = typeof body.isActive === 'boolean' ? body.isActive : true;

    const rawOrder =
      body.displayOrder === '' || body.displayOrder === undefined || body.displayOrder === null
        ? 0
        : Number(body.displayOrder);
    const displayOrder = Number.isFinite(rawOrder) ? Math.trunc(rawOrder) : 0;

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
      },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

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
