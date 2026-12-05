"use server";

import { Prisma } from "@prisma/client";
import { findStorefrontProductsStockFirst } from "@/lib/storefront-stock";

export async function getMoreSearchResults({
  q = "",
  categoryFilter,
  subCategoryLabel,
  minPrice,
  maxPrice,
  sort,
  page,
  limit = 24
}: {
  q?: string;
  categoryFilter?: number;
  subCategoryLabel?: string;
  minPrice?: number;
  maxPrice?: number;
  sort: string;
  page: number;
  limit?: number;
}) {
  const skip = (page - 1) * limit;
  const extraAnd: Prisma.ProductWhereInput[] = [];

  if (q.trim()) {
    const words = q.split(/\s+/).filter(word => word.length > 0);
    for (const word of words) {
      extraAnd.push({
        OR: [
          { nameAr: { contains: word } },
          { matCode: { contains: word } },
          { description: { contains: word } }
        ]
      });
    }
  }

  if (categoryFilter) {
    extraAnd.push({ categoryId: categoryFilter });
  }

  if (subCategoryLabel && subCategoryLabel !== 'all') {
    extraAnd.push({ subCategoryLabel });
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    const priceFilter: Prisma.FloatFilter = { gt: 0 };
    if (minPrice !== undefined && !isNaN(minPrice) && minPrice > 0) {
      priceFilter.gte = minPrice;
    }
    if (maxPrice !== undefined && !isNaN(maxPrice)) {
      priceFilter.lte = maxPrice;
    }
    extraAnd.push({ price: priceFilter });
  }

  let orderBy: Prisma.ProductOrderByWithRelationInput = { id: 'desc' };
  if (sort === 'price_asc') {
    orderBy = { price: 'asc' };
  } else if (sort === 'price_desc') {
    orderBy = { price: 'desc' };
  }

  return findStorefrontProductsStockFirst({
    extraWhere: extraAnd.length > 0 ? { AND: extraAnd } : undefined,
    orderBy,
    skip,
    take: limit,
  });
}
