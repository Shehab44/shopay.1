"use server";

import prisma from "@/lib/db";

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

  const where: any = {
    isActive: true,
    stockQuantity: { gt: 0 },
    price: { gt: 0 },
  };

  if (q.trim()) {
    const words = q.split(/\s+/).filter(word => word.length > 0);
    const searchConditions = words.map(word => ({
      OR: [
        { nameAr: { contains: word } },
        { matCode: { contains: word } },
        { description: { contains: word } }
      ]
    }));
    if (searchConditions.length > 0) {
      where.AND = searchConditions;
    }
  }

  if (categoryFilter) {
    where.categoryId = categoryFilter;
  }

  if (subCategoryLabel && subCategoryLabel !== 'all') {
    where.subCategoryLabel = subCategoryLabel;
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    const priceFilter: Record<string, number> = { gt: 0 };
    if (minPrice !== undefined && !isNaN(minPrice) && minPrice > 0) {
      priceFilter.gte = minPrice;
    }
    if (maxPrice !== undefined && !isNaN(maxPrice)) {
      priceFilter.lte = maxPrice;
    }
    where.price = priceFilter;
  }

  let orderBy: any = { id: 'desc' };
  if (sort === 'price_asc') {
    orderBy = { price: 'asc' };
  } else if (sort === 'price_desc') {
    orderBy = { price: 'desc' };
  }

  const products = await prisma.product.findMany({
    where,
    include: { category: true },
    take: limit,
    skip,
    orderBy
  });

  return products;
}
