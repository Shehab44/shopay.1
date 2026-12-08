import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import prisma from '@/lib/db';
import { requireStaff } from '@/lib/auth-guard';
import {
  PRODUCT_HAS_IMAGE_WHERE,
  PRODUCT_NO_IMAGE_WHERE,
} from '@/lib/storefront-stock';

const PHOTOGRAPHER_FORBIDDEN_TABS = new Set([
  'zero_price',
  'reviewed',
  'zero_stock',
]);

export async function GET(request: Request) {
  const authResult = await requireStaff();
  if (authResult instanceof NextResponse) return authResult;

  try {
    const isPhotographer = authResult.role === 'PHOTOGRAPHER';
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get('q') || '').trim();
    const rawTab = (searchParams.get('tab') || (isPhotographer ? 'pending_photo' : 'all')).trim();
    const tab =
      isPhotographer && PHOTOGRAPHER_FORBIDDEN_TABS.has(rawTab)
        ? 'in_stock'
        : rawTab;
    const categoryIdRaw = searchParams.get('categoryId');
    const categoryId = categoryIdRaw ? parseInt(categoryIdRaw, 10) : undefined;
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '30', 10) || 30));

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const andConditions: Prisma.ProductWhereInput[] = [];

    if (q) {
      andConditions.push({
        OR: [
          { barcode: { contains: q } },
          { matCode: { contains: q } },
          { nameAr: { contains: q } },
        ],
      });
    }

    if (categoryId && !isNaN(categoryId)) {
      andConditions.push({ categoryId });
    }

    if (isPhotographer) {
      if (tab === 'in_stock') {
        andConditions.push({ stockQuantity: { gt: 0 } });
      } else if (tab === 'photographed') {
        andConditions.push(PRODUCT_HAS_IMAGE_WHERE);
      } else if (tab === 'new_items') {
        andConditions.push({ createdAt: { gte: sevenDaysAgo } });
      } else {
        // Default: pending_photo (in stock & missing image)
        andConditions.push(PRODUCT_NO_IMAGE_WHERE);
        andConditions.push({ stockQuantity: { gt: 0 } });
      }
    } else {
      if (tab === 'in_stock') {
        andConditions.push({ stockQuantity: { gt: 0 } });
      } else if (tab === 'photographed') {
        andConditions.push(PRODUCT_HAS_IMAGE_WHERE);
      } else if (tab === 'new_items') {
        andConditions.push({ createdAt: { gte: sevenDaysAgo } });
      } else if (tab === 'reviewed') {
        andConditions.push({ OR: [{ isPriceLocked: true }, { isReviewed: true }] });
      } else if (tab === 'zero_price') {
        andConditions.push({ price: { lte: 0 } });
      } else if (tab === 'zero_stock') {
        andConditions.push({ stockQuantity: { lte: 0 } });
      }
    }

    const where: Prisma.ProductWhereInput =
      andConditions.length > 0 ? { AND: andConditions } : {};

    if (isPhotographer) {
      // Strictly redact costPrice, price, compareAtPrice, manaraBasePrice, stockQuantity for PHOTOGRAPHER
      const [
        products,
        total,
        pendingPhotoCount,
        inStockCount,
        photographedCount,
        newItemsCount,
      ] = await Promise.all([
        prisma.product.findMany({
          where,
          select: {
            id: true,
            matCode: true,
            barcode: true,
            nameAr: true,
            mainImageUrl: true,
            categoryId: true,
            createdAt: true,
            category: { select: { id: true, codePrefix: true, nameAr: true } },
          },
          skip: (page - 1) * limit,
          take: limit,
          orderBy: { id: 'desc' },
        }),
        prisma.product.count({ where }),
        prisma.product.count({
          where: { AND: [PRODUCT_NO_IMAGE_WHERE, { stockQuantity: { gt: 0 } }] },
        }),
        prisma.product.count({ where: { stockQuantity: { gt: 0 } } }),
        prisma.product.count({ where: PRODUCT_HAS_IMAGE_WHERE }),
        prisma.product.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
      ]);

      return NextResponse.json({
        success: true,
        products,
        total,
        page,
        limit,
        counts: {
          pendingPhoto: pendingPhotoCount,
          inStock: inStockCount,
          photographed: photographedCount,
          newItems: newItemsCount,
        },
      });
    }

    const [
      products,
      total,
      allCount,
      inStockCount,
      photographedCount,
      newItemsCount,
      reviewedCount,
      zeroPriceCount,
      zeroStockCount,
    ] = await Promise.all([
      prisma.product.findMany({
        where,
        select: {
          id: true,
          matCode: true,
          barcode: true,
          nameAr: true,
          mainImageUrl: true,
          costPrice: true,
          price: true,
          compareAtPrice: true,
          stockQuantity: true,
          isActive: true,
          isPriceLocked: true,
          isReviewed: true,
          categoryId: true,
          createdAt: true,
          category: { select: { id: true, codePrefix: true, nameAr: true } },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { id: 'desc' },
      }),
      prisma.product.count({ where }),
      prisma.product.count(),
      prisma.product.count({ where: { stockQuantity: { gt: 0 } } }),
      prisma.product.count({ where: PRODUCT_HAS_IMAGE_WHERE }),
      prisma.product.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
      prisma.product.count({
        where: { OR: [{ isPriceLocked: true }, { isReviewed: true }] },
      }),
      prisma.product.count({ where: { price: { lte: 0 } } }),
      prisma.product.count({ where: { stockQuantity: { lte: 0 } } }),
    ]);

    return NextResponse.json({
      success: true,
      products,
      total,
      page,
      limit,
      counts: {
        all: allCount,
        inStock: inStockCount,
        photographed: photographedCount,
        newItems: newItemsCount,
        reviewed: reviewedCount,
        zeroPrice: zeroPriceCount,
        zeroStock: zeroStockCount,
      },
    });
  } catch (error: unknown) {
    console.error(
      'Admin list products error:',
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب قائمة المنتجات' },
      { status: 500 }
    );
  }
}
