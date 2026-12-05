import { Prisma } from '@prisma/client';
import prisma from '@/lib/db';

/**
 * Condition for products that have at least one image (mainImageUrl or gallery image).
 */
export const PRODUCT_HAS_IMAGE_WHERE: Prisma.ProductWhereInput = {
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

/**
 * Products considered available to purchase (stock > 0 OR manual out-of-stock override enabled).
 */
export const PRODUCT_IN_STOCK_WHERE: Prisma.ProductWhereInput = {
  OR: [
    { stockQuantity: { gt: 0 } },
    { allowOutOfStockOrder: true },
  ],
};

/**
 * Pictured out-of-stock products (shown with "نفد من المخزون" badge and pushed to bottom).
 */
export const PRODUCT_OUT_OF_STOCK_VISIBLE_WHERE: Prisma.ProductWhereInput = {
  AND: [
    { stockQuantity: { lte: 0 } },
    { allowOutOfStockOrder: false },
    PRODUCT_HAS_IMAGE_WHERE,
  ],
};

/**
 * Base storefront visibility condition:
 * - isActive = true
 * - price > 0 (Zero-Price Firewall)
 * - Either available to purchase (stock > 0 or allowOutOfStockOrder) OR pictured (shown as out-of-stock)
 */
export const STOREFRONT_VISIBLE_WHERE: Prisma.ProductWhereInput = {
  AND: [
    { isActive: true },
    { price: { gt: 0 } },
    {
      OR: [
        { stockQuantity: { gt: 0 } },
        { allowOutOfStockOrder: true },
        PRODUCT_HAS_IMAGE_WHERE,
      ],
    },
  ],
};

/**
 * Fetches storefront products with strict stock-first ordering:
 * All available products (stock > 0 or allowOutOfStockOrder) appear first,
 * followed by pictured out-of-stock products (stock <= 0) at the bottom,
 * while preserving the requested sort order and pagination window (skip/take).
 */
export async function findStorefrontProductsStockFirst({
  extraWhere,
  orderBy,
  skip = 0,
  take = 24,
}: {
  extraWhere?: Prisma.ProductWhereInput;
  orderBy: Prisma.ProductOrderByWithRelationInput;
  skip?: number;
  take?: number;
}) {
  const baseAnd: Prisma.ProductWhereInput[] = [
    { isActive: true },
    { price: { gt: 0 } },
  ];
  if (extraWhere) {
    baseAnd.push(extraWhere);
  }

  const inStockWhere: Prisma.ProductWhereInput = {
    AND: [...baseAnd, PRODUCT_IN_STOCK_WHERE],
  };

  const outOfStockWhere: Prisma.ProductWhereInput = {
    AND: [...baseAnd, PRODUCT_OUT_OF_STOCK_VISIBLE_WHERE],
  };

  const inStockCount = await prisma.product.count({ where: inStockWhere });

  const results = [];

  if (skip < inStockCount) {
    const inStockTake = Math.min(take, inStockCount - skip);
    const inStockItems = await prisma.product.findMany({
      where: inStockWhere,
      include: { category: true },
      orderBy,
      skip,
      take: inStockTake,
    });
    results.push(...inStockItems);
  }

  const remaining = take - results.length;
  if (remaining > 0) {
    const oosSkip = Math.max(0, skip - inStockCount);
    const oosItems = await prisma.product.findMany({
      where: outOfStockWhere,
      include: { category: true },
      orderBy,
      skip: oosSkip,
      take: remaining,
    });
    results.push(...oosItems);
  }

  return results;
}

export async function countStorefrontProducts(extraWhere?: Prisma.ProductWhereInput) {
  const where: Prisma.ProductWhereInput = extraWhere
    ? { AND: [STOREFRONT_VISIBLE_WHERE, extraWhere] }
    : STOREFRONT_VISIBLE_WHERE;

  return prisma.product.count({ where });
}
