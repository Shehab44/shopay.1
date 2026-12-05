import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/auth-guard';

const HAS_IMAGE_CONDITION: Prisma.ProductWhereInput = {
  OR: [
    {
      AND: [
        { mainImageUrl: { not: null } },
        { NOT: { mainImageUrl: '' } },
      ],
    },
    { images: { some: {} } },
  ],
};

export async function GET(request: Request) {
  const authResult = await requireAdmin();
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get('q') || '').trim();
    const noImage = searchParams.get('noImage') === 'true';
    const priceFilter = (searchParams.get('priceFilter') || '').trim(); // 'pictured_zero' | 'all_zero'
    const categoryIdRaw = searchParams.get('categoryId');
    const categoryId = categoryIdRaw ? parseInt(categoryIdRaw, 10) : undefined;
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '30', 10) || 30));

    const andConditions: Prisma.ProductWhereInput[] = [];

    if (q) {
      andConditions.push({
        OR: [
          { nameAr: { contains: q } },
          { matCode: { contains: q } },
        ],
      });
    }

    if (categoryId && !isNaN(categoryId)) {
      andConditions.push({ categoryId });
    }

    if (noImage) {
      andConditions.push({
        OR: [{ mainImageUrl: null }, { mainImageUrl: '' }],
      });
    }

    if (priceFilter === 'pictured_zero') {
      andConditions.push({ price: { lte: 0 } });
      andConditions.push(HAS_IMAGE_CONDITION);
    } else if (priceFilter === 'all_zero') {
      andConditions.push({ price: { lte: 0 } });
    }

    const where: Prisma.ProductWhereInput =
      andConditions.length > 0 ? { AND: andConditions } : {};

    const [products, total, picturedZeroCount, allZeroCount] = await Promise.all([
      prisma.product.findMany({
        where,
        include: { category: true },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { id: 'desc' },
      }),
      prisma.product.count({ where }),
      prisma.product.count({
        where: {
          AND: [{ price: { lte: 0 } }, HAS_IMAGE_CONDITION],
        },
      }),
      prisma.product.count({
        where: { price: { lte: 0 } },
      }),
    ]);

    return NextResponse.json({
      success: true,
      products,
      total,
      page,
      limit,
      counts: {
        picturedZero: picturedZeroCount,
        allZero: allZeroCount,
      },
    });
  } catch (error: unknown) {
    console.error('Admin list products error:', error instanceof Error ? error.message : String(error));
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب قائمة المنتجات' },
      { status: 500 }
    );
  }
}
