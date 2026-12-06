/* eslint-disable @typescript-eslint/no-explicit-any */
'use server';

import prisma from '@/lib/db';
import { Prisma } from '@prisma/client';
import { requireStaff } from '@/lib/auth-guard';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import {
  PRODUCT_HAS_IMAGE_WHERE,
  PRODUCT_NO_IMAGE_WHERE,
} from '@/lib/storefront-stock';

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

export type AdminProductTab =
  | 'all'
  | 'in_stock'
  | 'photographed'
  | 'new_items'
  | 'reviewed'
  | 'zero_price'
  | 'zero_stock'
  | 'pending_photo';

export async function getMoreProducts(
  q: string,
  tab: AdminProductTab,
  skip: number,
  take: number = 30,
  categoryId?: number | null
) {
  const auth = await requireStaff();
  if (auth instanceof NextResponse) {
    throw new Error('Unauthorized: Staff access required');
  }

  const isPhotographer = auth.role === 'PHOTOGRAPHER';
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
  if (categoryId) {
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
    // Strictly hide price, costPrice, manaraBasePrice, stockQuantity from PHOTOGRAPHER
    return prisma.product.findMany({
      where,
      select: {
        id: true,
        matCode: true,
        barcode: true,
        nameAr: true,
        mainImageUrl: true,
        categoryId: true,
        category: { select: { id: true, codePrefix: true, nameAr: true } },
      },
      skip,
      take,
      orderBy: { id: 'desc' },
    });
  }

  return prisma.product.findMany({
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
      category: { select: { id: true, codePrefix: true, nameAr: true } },
    },
    skip,
    take,
    orderBy: { id: 'desc' },
  });
}

export async function updateProduct(id: number, data: any) {
  const auth = await requireStaff();
  if (auth instanceof NextResponse) {
    throw new Error('Unauthorized: Staff access required');
  }

  const existing = await prisma.product.findUnique({
    where: { id },
    include: { _count: { select: { images: true } } },
  });
  if (!existing) {
    throw new Error('المنتج غير موجود');
  }

  if (auth.role === 'PHOTOGRAPHER') {
    const attemptedForbidden = PHOTOGRAPHER_FORBIDDEN_FIELDS.filter(
      (field) => data[field] !== undefined
    );
    if (attemptedForbidden.length > 0) {
      throw new Error('Forbidden: صلاحية المصوّر لا تسمح بتعديل الأسعار أو الحالة أو التوفر');
    }

    const photoUpdate: Record<string, any> = {};
    if (data.nameAr !== undefined) {
      const cleanName = String(data.nameAr).trim();
      if (!cleanName) throw new Error('اسم المنتج لا يمكن أن يكون فارغاً');
      photoUpdate.nameAr = cleanName;
      if (cleanName !== existing.nameAr) {
        photoUpdate.isNameLocked = true;
      }
    }
    if (data.description !== undefined) photoUpdate.description = data.description;

    const updated = await prisma.product.update({
      where: { id },
      data: photoUpdate,
      select: {
        id: true,
        matCode: true,
        barcode: true,
        nameAr: true,
        description: true,
        mainImageUrl: true,
        categoryId: true,
        category: { select: { id: true, codePrefix: true, nameAr: true } },
      },
    });

    revalidatePath('/');
    revalidatePath(`/product/${updated.matCode}`);
    revalidatePath('/admin/products');
    return updated;
  }

  const updateData: Record<string, any> = {};
  if (data.nameAr !== undefined) {
    const cleanName = String(data.nameAr).trim();
    if (!cleanName) throw new Error('اسم المنتج لا يمكن أن يكون فارغاً');
    updateData.nameAr = cleanName;
    if (cleanName !== existing.nameAr) {
      updateData.isNameLocked = true;
    }
  }
  if (data.description !== undefined) updateData.description = data.description;
  if (data.isActive !== undefined) updateData.isActive = Boolean(data.isActive);
  if (data.allowOutOfStockOrder !== undefined) {
    updateData.allowOutOfStockOrder = Boolean(data.allowOutOfStockOrder);
  }
  if (data.categoryId !== undefined) {
    updateData.categoryId = data.categoryId ? parseInt(data.categoryId, 10) : null;
  }
  if (data.subCategoryLabel !== undefined) {
    updateData.subCategoryLabel = data.subCategoryLabel ? data.subCategoryLabel.trim() : null;
  }

  if (data.price !== undefined) {
    const parsedPrice = parseFloat(data.price);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      throw new Error('السعر غير صالح');
    }
    const roundedPrice = Math.round(parsedPrice * 100) / 100;
    updateData.price = roundedPrice;

    if (roundedPrice > 0) {
      updateData.isPriceLocked = true;
      updateData.isReviewed = true;

      const hasImage =
        Boolean(existing.mainImageUrl && existing.mainImageUrl.trim() !== '') ||
        existing._count.images > 0;

      if (hasImage && existing.isActive === false && existing.publishedAt === null) {
        updateData.isActive = true;
        updateData.publishedAt = new Date();
      }
    }
  }

  if (data.compareAtPrice !== undefined) {
    if (data.compareAtPrice === null || String(data.compareAtPrice).trim() === '') {
      updateData.compareAtPrice = null;
    } else {
      const parsedCompare = parseFloat(String(data.compareAtPrice));
      if (!Number.isFinite(parsedCompare) || parsedCompare < 0) {
        throw new Error('السعر قبل الخصم غير صالح');
      }
      const roundedCompare = Math.round(parsedCompare * 100) / 100;
      updateData.compareAtPrice = roundedCompare > 0 ? roundedCompare : null;
    }
  }

  const updated = await prisma.product.update({
    where: { id },
    data: updateData,
    include: { category: true },
  });

  revalidatePath('/');
  revalidatePath('/category/all');
  revalidatePath(`/product/${updated.matCode}`);
  revalidatePath('/admin/products');
  return updated;
}
