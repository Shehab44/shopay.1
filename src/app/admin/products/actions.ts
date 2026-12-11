'use server';

import prisma from '@/lib/db';
import { Prisma } from '@prisma/client';
import { requireStaff } from '@/lib/auth-guard';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import {
  PRODUCT_HAS_IMAGE_WHERE,
  PRODUCT_NO_IMAGE_WHERE,
  isValidProductImageUrl,
} from '@/lib/storefront-stock';
import {
  type ProductSpecification,
  normalizeProductSpecificationsInput,
} from '@/lib/home-sections';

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

const PHOTOGRAPHER_FORBIDDEN_TABS = new Set<string>([
  'zero_price',
  'reviewed',
  'zero_stock',
]);

export type AdminProductTab =
  | 'all'
  | 'in_stock'
  | 'photographed'
  | 'new_items'
  | 'reviewed'
  | 'zero_price'
  | 'zero_stock'
  | 'pending_photo';

export interface AdminProductUpdateInput {
  nameAr?: string;
  description?: string | null;
  specificationsJson?: string | null;
  specifications?: ProductSpecification[] | null;
  usageInstructions?: string | null;
  isActive?: boolean;
  allowOutOfStockOrder?: boolean;
  categoryId?: number | string | null;
  subCategoryLabel?: string | null;
  price?: number | string;
  compareAtPrice?: number | string | null;
  costPrice?: number | string;
  isPriceLocked?: boolean;
  isNameLocked?: boolean;
  isReviewed?: boolean;
  stockQuantity?: number | string;
}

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
  const safeTab: AdminProductTab =
    isPhotographer && PHOTOGRAPHER_FORBIDDEN_TABS.has(tab) ? 'in_stock' : tab;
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
    if (safeTab === 'in_stock') {
      andConditions.push({ stockQuantity: { gt: 0 } });
    } else if (safeTab === 'photographed') {
      andConditions.push(PRODUCT_HAS_IMAGE_WHERE);
    } else if (safeTab === 'new_items') {
      andConditions.push({ createdAt: { gte: sevenDaysAgo } });
    } else {
      andConditions.push(PRODUCT_NO_IMAGE_WHERE);
      andConditions.push({ stockQuantity: { gt: 0 } });
    }
  } else {
    if (safeTab === 'in_stock') {
      andConditions.push({ stockQuantity: { gt: 0 } });
    } else if (safeTab === 'photographed') {
      andConditions.push(PRODUCT_HAS_IMAGE_WHERE);
    } else if (safeTab === 'new_items') {
      andConditions.push({ createdAt: { gte: sevenDaysAgo } });
    } else if (safeTab === 'reviewed') {
      andConditions.push({ OR: [{ isPriceLocked: true }, { isReviewed: true }] });
    } else if (safeTab === 'zero_price') {
      andConditions.push({ price: { lte: 0 } });
    } else if (safeTab === 'zero_stock') {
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
        _count: { select: { images: true } },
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
      _count: { select: { images: true } },
    },
    skip,
    take,
    orderBy: { id: 'desc' },
  });
}

export async function updateProduct(id: number, data: AdminProductUpdateInput) {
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

    const photoUpdate: Prisma.ProductUpdateInput = {};
    if (data.nameAr !== undefined) {
      const cleanName = String(data.nameAr).trim();
      if (!cleanName) throw new Error('اسم المنتج لا يمكن أن يكون فارغاً');
      photoUpdate.nameAr = cleanName;
      if (cleanName !== existing.nameAr) {
        photoUpdate.isNameLocked = true;
      }
    }
    if (data.description !== undefined) photoUpdate.description = data.description;
    if (data.specifications !== undefined || data.specificationsJson !== undefined) {
      const specsParsed = normalizeProductSpecificationsInput(
        data.specifications !== undefined ? data.specifications : data.specificationsJson
      );
      if (!specsParsed.ok) {
        throw new Error(specsParsed.error);
      }
      photoUpdate.specificationsJson = specsParsed.json;
    }
    if (data.usageInstructions !== undefined) {
      photoUpdate.usageInstructions =
        typeof data.usageInstructions === 'string' && data.usageInstructions.trim() !== ''
          ? data.usageInstructions.trim().slice(0, 4000)
          : null;
    }

    const updated = await prisma.product.update({
      where: { id },
      data: photoUpdate,
      select: {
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
      },
    });

    revalidatePath('/');
    revalidatePath(`/product/${updated.matCode}`);
    revalidatePath('/admin/products');
    return updated;
  }

  if (auth.role === 'ACCOUNTANT' && data.stockQuantity !== undefined) {
    throw new Error(
      'Forbidden: صلاحية المحاسب لا تسمح بتعديل كمية المخزون. تعديل المخزون محصور بالمدير العام ومزامنة المنارة فقط.'
    );
  }

  const updateData: Prisma.ProductUpdateInput = {};
  if (data.nameAr !== undefined) {
    const cleanName = String(data.nameAr).trim();
    if (!cleanName) throw new Error('اسم المنتج لا يمكن أن يكون فارغاً');
    updateData.nameAr = cleanName;
    if (cleanName !== existing.nameAr) {
      updateData.isNameLocked = true;
    }
  }
  if (data.description !== undefined) updateData.description = data.description;
  if (data.specifications !== undefined || data.specificationsJson !== undefined) {
    const specsParsed = normalizeProductSpecificationsInput(
      data.specifications !== undefined ? data.specifications : data.specificationsJson
    );
    if (!specsParsed.ok) {
      throw new Error(specsParsed.error);
    }
    updateData.specificationsJson = specsParsed.json;
  }
  if (data.usageInstructions !== undefined) {
    updateData.usageInstructions =
      typeof data.usageInstructions === 'string' && data.usageInstructions.trim() !== ''
        ? data.usageInstructions.trim().slice(0, 4000)
        : null;
  }
  if (data.isActive !== undefined) updateData.isActive = Boolean(data.isActive);
  if (data.allowOutOfStockOrder !== undefined) {
    updateData.allowOutOfStockOrder = Boolean(data.allowOutOfStockOrder);
  }
  if (data.stockQuantity !== undefined && auth.role === 'ADMIN') {
    const parsedStock = parseInt(String(data.stockQuantity), 10);
    if (!Number.isFinite(parsedStock) || parsedStock < 0) {
      throw new Error('كمية المخزون غير صالحة');
    }
    updateData.stockQuantity = parsedStock;
  }
  if (data.categoryId !== undefined) {
    const parsedCategoryId = data.categoryId ? parseInt(String(data.categoryId), 10) : null;
    updateData.category = parsedCategoryId
      ? { connect: { id: parsedCategoryId } }
      : { disconnect: true };
  }
  if (data.subCategoryLabel !== undefined) {
    updateData.subCategoryLabel = data.subCategoryLabel ? data.subCategoryLabel.trim() : null;
  }

  if (data.price !== undefined) {
    const parsedPrice = parseFloat(String(data.price));
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      throw new Error('السعر غير صالح');
    }
    const roundedPrice = Math.round(parsedPrice * 100) / 100;
    updateData.price = roundedPrice;

    if (roundedPrice > 0) {
      updateData.isPriceLocked = true;
      updateData.isReviewed = true;

      const hasImage =
        existing.hasImage ||
        isValidProductImageUrl(existing.mainImageUrl) ||
        existing._count.images > 0;

      if (hasImage !== existing.hasImage) {
        updateData.hasImage = hasImage;
      }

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
