import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import prisma from '@/lib/db';
import { requireStaff } from '@/lib/auth-guard';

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

const NO_IMAGE_CONDITION: Prisma.ProductWhereInput = {
  AND: [
    { OR: [{ mainImageUrl: null }, { mainImageUrl: '' }] },
    { images: { none: {} } },
  ],
};

export async function GET(request: Request) {
  const authResult = await requireStaff();
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get('q') || '').trim();
    const noImage = searchParams.get('noImage') === 'true';
    const priceFilter = (searchParams.get('priceFilter') || '').trim(); // 'pictured_zero' | 'all_zero'
    const photoFilter = (searchParams.get('photoFilter') || '').trim(); // 'ready_to_shoot' | 'in_stock_no_image'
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
      andConditions.push(NO_IMAGE_CONDITION);
    }

    if (photoFilter === 'ready_to_shoot') {
      andConditions.push(NO_IMAGE_CONDITION);
      andConditions.push({ stockQuantity: { gt: 0 } });
      andConditions.push({ price: { gt: 0 } });
    } else if (photoFilter === 'in_stock_no_image') {
      andConditions.push(NO_IMAGE_CONDITION);
      andConditions.push({ stockQuantity: { gt: 0 } });
    }

    if (priceFilter === 'pictured_zero') {
      andConditions.push({ price: { lte: 0 } });
      andConditions.push(HAS_IMAGE_CONDITION);
    } else if (priceFilter === 'all_zero') {
      andConditions.push({ price: { lte: 0 } });
    }

    const where: Prisma.ProductWhereInput =
      andConditions.length > 0 ? { AND: andConditions } : {};

    const [
      products,
      total,
      readyToShootCount,
      inStockNoImageCount,
      picturedZeroCount,
      allZeroCount,
    ] = await Promise.all([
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
          AND: [NO_IMAGE_CONDITION, { stockQuantity: { gt: 0 } }, { price: { gt: 0 } }],
        },
      }),
      prisma.product.count({
        where: {
          AND: [NO_IMAGE_CONDITION, { stockQuantity: { gt: 0 } }],
        },
      }),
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
        readyToShoot: readyToShootCount,
        inStockNoImage: inStockNoImageCount,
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
