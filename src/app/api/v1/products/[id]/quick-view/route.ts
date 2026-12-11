import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import prisma from '@/lib/db';
import { checkRateLimit, getClientIp, quickViewCache } from '@/lib/rateLimit';

const QUICK_VIEW_SELECT = {
  id: true,
  matCode: true,
  barcode: true,
  nameAr: true,
  price: true,
  compareAtPrice: true,
  stockQuantity: true,
  allowOutOfStockOrder: true,
  description: true,
  specificationsJson: true,
  usageInstructions: true,
  mainImageUrl: true,
  images: {
    select: {
      id: true,
      url: true,
      type: true,
      sortOrder: true,
      displayOrder: true,
    },
    orderBy: [
      { displayOrder: 'asc' as const },
      { sortOrder: 'asc' as const },
      { createdAt: 'asc' as const },
    ],
  },
  category: {
    select: {
      id: true,
      nameAr: true,
      codePrefix: true,
    },
  },
} satisfies Prisma.ProductSelect;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(quickViewCache, `qv_${ip}`, 90);
    if (!rate.success) {
      return NextResponse.json(
        { success: false, error: 'طلبات كثيرة جداً. يرجى الانتظار قليلاً.' },
        { status: 429 }
      );
    }

    const { id } = await params;
    const rawIdentifier = decodeURIComponent(id || '').trim();

    if (!rawIdentifier || rawIdentifier.length > 64) {
      return NextResponse.json(
        { success: false, error: 'معرّف الصنف غير صالح' },
        { status: 400 }
      );
    }

    const isNumeric = /^\d+$/.test(rawIdentifier);
    let product = null;

    if (isNumeric) {
      const numericId = parseInt(rawIdentifier, 10);
      if (Number.isSafeInteger(numericId) && numericId > 0) {
        product = await prisma.product.findFirst({
          where: {
            id: numericId,
            isActive: true,
            price: { gt: 0 },
          },
          select: QUICK_VIEW_SELECT,
        });
      }
    }

    if (!product) {
      product = await prisma.product.findFirst({
        where: {
          matCode: rawIdentifier,
          isActive: true,
          price: { gt: 0 },
        },
        select: QUICK_VIEW_SELECT,
      });
    }

    if (!product) {
      return NextResponse.json(
        { success: false, error: 'الصنف غير موجود أو غير متاح حالياً' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      product: {
        id: product.id,
        slug: product.matCode,
        matCode: product.matCode,
        nameAr: product.nameAr,
        sku: product.barcode?.trim() || product.matCode,
        price: product.price,
        compareAtPrice: product.compareAtPrice,
        stockQuantity: product.stockQuantity,
        allowOutOfStockOrder: product.allowOutOfStockOrder,
        description: product.description,
        specificationsJson: product.specificationsJson,
        usageInstructions: product.usageInstructions,
        mainImageUrl: product.mainImageUrl,
        images: product.images,
        category: product.category
          ? {
              id: product.category.id,
              nameAr: product.category.nameAr,
              slug: product.category.codePrefix,
              codePrefix: product.category.codePrefix,
            }
          : null,
      },
    });
  } catch (error: unknown) {
    console.error(
      'Quick view fetch error:',
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      { success: false, error: 'تعذّر تحميل بيانات الصنف حالياً' },
      { status: 500 }
    );
  }
}
