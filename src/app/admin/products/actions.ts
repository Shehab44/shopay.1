/* eslint-disable @typescript-eslint/no-explicit-any */
'use server';

import prisma from '@/lib/db';
import { Prisma } from '@prisma/client';
import { requireAdmin } from '@/lib/auth-guard';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';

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

export async function getMoreProducts(
  q: string,
  noImage: boolean,
  skip: number,
  take: number = 30,
  categoryId?: number | null,
  priceFilter?: string | null
) {
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) {
    throw new Error('Unauthorized: Admin access required');
  }

  const andConditions: Prisma.ProductWhereInput[] = [];
  if (q) {
    andConditions.push({
      OR: [
        { nameAr: { contains: q } },
        { matCode: { contains: q } },
      ],
    });
  }
  if (noImage) {
    andConditions.push({
      OR: [{ mainImageUrl: null }, { mainImageUrl: '' }],
    });
  }
  if (categoryId) {
    andConditions.push({ categoryId });
  }
  if (priceFilter === 'pictured_zero') {
    andConditions.push({ price: { lte: 0 } });
    andConditions.push(HAS_IMAGE_CONDITION);
  } else if (priceFilter === 'all_zero') {
    andConditions.push({ price: { lte: 0 } });
  }

  const where: Prisma.ProductWhereInput =
    andConditions.length > 0 ? { AND: andConditions } : {};

  const products = await prisma.product.findMany({
    where,
    include: { category: true },
    skip,
    take,
    orderBy: { id: 'desc' },
  });

  return products;
}

export async function updateProduct(id: number, data: any) {
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) {
    throw new Error('Unauthorized: Admin access required');
  }

  const existing = await prisma.product.findUnique({
    where: { id },
    include: { _count: { select: { images: true } } },
  });
  if (!existing) {
    throw new Error('المنتج غير موجود');
  }

  const updateData: Record<string, any> = {};
  if (data.nameAr !== undefined) updateData.nameAr = data.nameAr;
  if (data.description !== undefined) updateData.description = data.description;
  if (data.isActive !== undefined) updateData.isActive = Boolean(data.isActive);
  if (data.allowOutOfStockOrder !== undefined) {
    updateData.allowOutOfStockOrder = Boolean(data.allowOutOfStockOrder);
  }
  if (data.categoryId !== undefined) updateData.categoryId = data.categoryId ? parseInt(data.categoryId) : null;
  if (data.subCategoryLabel !== undefined) updateData.subCategoryLabel = data.subCategoryLabel ? data.subCategoryLabel.trim() : null;

  if (data.price !== undefined) {
    const parsedPrice = parseFloat(data.price);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      throw new Error('السعر غير صالح');
    }
    updateData.price = parsedPrice;

    if (parsedPrice > 0) {
      updateData.isPriceLocked = true;

      const hasImage =
        Boolean(existing.mainImageUrl && existing.mainImageUrl.trim() !== '') ||
        existing._count.images > 0;

      if (hasImage && existing.isActive === false && existing.publishedAt === null) {
        updateData.isActive = true;
        updateData.publishedAt = new Date();
      }
    }
  }

  if (data.isPriceLocked !== undefined) {
    updateData.isPriceLocked = Boolean(data.isPriceLocked);
  }

  const updated = await prisma.product.update({
    where: { id },
    data: updateData,
    include: { category: true },
  });

  revalidatePath('/');
  revalidatePath(`/product/${updated.matCode}`);
  revalidatePath('/admin/products');
  return updated;
}
