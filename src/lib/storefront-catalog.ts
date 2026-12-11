import { Prisma } from "@prisma/client";
import prisma from "@/lib/db";
import {
  PRODUCT_IN_STOCK_WHERE,
  PRODUCT_OUT_OF_STOCK_VISIBLE_WHERE,
  STOREFRONT_VISIBLE_WHERE,
} from "@/lib/storefront-stock";
import type { CatalogProductItem } from "@/components/product/ProductListRow";

export type CatalogAvailabilityFilter = "all" | "in_stock" | "out_of_stock";
export type CatalogSortOption = "popular" | "newest" | "price_asc" | "price_desc";

export interface CatalogQueryInput {
  q?: string;
  categoryIds?: number[];
  subCategoryLabel?: string;
  availability?: CatalogAvailabilityFilter;
  offers?: boolean;
  minPrice?: number;
  maxPrice?: number;
  sort?: string;
  skip?: number;
  take?: number;
}

const STOREFRONT_CATALOG_SELECT = {
  id: true,
  matCode: true,
  barcode: true,
  nameAr: true,
  description: true,
  price: true,
  compareAtPrice: true,
  stockQuantity: true,
  allowOutOfStockOrder: true,
  mainImageUrl: true,
  specificationsJson: true,
  categoryId: true,
  isFeatured: true,
  hasImage: true,
  createdAt: true,
  category: {
    select: {
      id: true,
      codePrefix: true,
      nameAr: true,
    },
  },
  images: {
    select: {
      url: true,
      type: true,
      sortOrder: true,
    },
    orderBy: [{ sortOrder: "asc" as const }, { createdAt: "asc" as const }],
    take: 3,
  },
} satisfies Prisma.ProductSelect;

type RawCatalogRow = Prisma.ProductGetPayload<{
  select: typeof STOREFRONT_CATALOG_SELECT;
}>;

function toPublicCatalogProduct(row: RawCatalogRow): CatalogProductItem {
  return {
    id: row.id,
    matCode: row.matCode,
    barcode: row.barcode,
    nameAr: row.nameAr,
    description: row.description,
    price: row.price,
    compareAtPrice: row.compareAtPrice,
    stockQuantity: row.stockQuantity,
    allowOutOfStockOrder: row.allowOutOfStockOrder,
    mainImageUrl: row.mainImageUrl,
    specificationsJson: row.specificationsJson,
    category: row.category,
    images: row.images,
  };
}

export function normalizeCatalogSort(raw?: string): CatalogSortOption {
  if (
    raw === "popular" ||
    raw === "newest" ||
    raw === "price_asc" ||
    raw === "price_desc"
  ) {
    return raw;
  }
  return "popular";
}

export function normalizeAvailability(raw?: string): CatalogAvailabilityFilter {
  if (raw === "in_stock" || raw === "out_of_stock") return raw;
  return "all";
}

function getCatalogOrderBy(
  sort: CatalogSortOption
): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case "price_asc":
      return [{ price: "asc" }, { id: "desc" }];
    case "price_desc":
      return [{ price: "desc" }, { id: "desc" }];
    case "newest":
      return [{ createdAt: "desc" }, { id: "desc" }];
    case "popular":
    default:
      return [
        { hasImage: "desc" },
        { isFeatured: "desc" },
        { stockQuantity: "desc" },
        { id: "desc" },
      ];
  }
}

export function buildCatalogExtraConditions(
  input: Omit<CatalogQueryInput, "skip" | "take" | "sort" | "availability">
): Prisma.ProductWhereInput[] {
  const extraAnd: Prisma.ProductWhereInput[] = [];

  if (input.q && input.q.trim()) {
    const words = input.q.trim().split(/\s+/).filter(Boolean);
    for (const word of words) {
      extraAnd.push({
        OR: [
          { nameAr: { contains: word } },
          { matCode: { contains: word } },
          { barcode: { contains: word } },
          { description: { contains: word } },
        ],
      });
    }
  }

  if (input.categoryIds && input.categoryIds.length > 0) {
    const validIds = input.categoryIds.filter((id) => Number.isInteger(id) && id > 0);
    if (validIds.length === 1) {
      extraAnd.push({ categoryId: validIds[0] });
    } else if (validIds.length > 1) {
      extraAnd.push({ categoryId: { in: validIds } });
    }
  }

  if (input.subCategoryLabel && input.subCategoryLabel !== "all") {
    extraAnd.push({ subCategoryLabel: input.subCategoryLabel });
  }

  if (input.minPrice !== undefined || input.maxPrice !== undefined) {
    const priceFilter: Prisma.FloatFilter = { gt: 0 };
    if (
      input.minPrice !== undefined &&
      Number.isFinite(input.minPrice) &&
      input.minPrice > 0
    ) {
      priceFilter.gte = input.minPrice;
    }
    if (
      input.maxPrice !== undefined &&
      Number.isFinite(input.maxPrice) &&
      input.maxPrice >= 0
    ) {
      priceFilter.lte = input.maxPrice;
    }
    extraAnd.push({ price: priceFilter });
  }

  return extraAnd;
}

const OFFER_SCAN_SELECT = {
  id: true,
  price: true,
  compareAtPrice: true,
  stockQuantity: true,
  allowOutOfStockOrder: true,
  hasImage: true,
  isFeatured: true,
  createdAt: true,
} satisfies Prisma.ProductSelect;

type OfferScanRow = Prisma.ProductGetPayload<{
  select: typeof OFFER_SCAN_SELECT;
}>;

function sortRowsInMemory<
  T extends {
    id: number;
    price: number;
    stockQuantity: number;
    allowOutOfStockOrder: boolean;
    hasImage: boolean;
    isFeatured: boolean;
    createdAt: Date;
  },
>(rows: T[], sort: CatalogSortOption): T[] {
  const copy = [...rows];
  copy.sort((a, b) => {
    const aAvail = a.stockQuantity > 0 || a.allowOutOfStockOrder ? 1 : 0;
    const bAvail = b.stockQuantity > 0 || b.allowOutOfStockOrder ? 1 : 0;
    if (aAvail !== bAvail) return bAvail - aAvail;

    if (sort === "price_asc") return a.price - b.price || b.id - a.id;
    if (sort === "price_desc") return b.price - a.price || b.id - a.id;
    if (sort === "newest") {
      return b.createdAt.getTime() - a.createdAt.getTime() || b.id - a.id;
    }

    // popular
    if (a.hasImage !== b.hasImage) return Number(b.hasImage) - Number(a.hasImage);
    if (a.isFeatured !== b.isFeatured)
      return Number(b.isFeatured) - Number(a.isFeatured);
    if (a.stockQuantity !== b.stockQuantity) return b.stockQuantity - a.stockQuantity;
    return b.id - a.id;
  });
  return copy;
}

export async function queryStorefrontCatalog(input: CatalogQueryInput): Promise<{
  items: CatalogProductItem[];
  total: number;
  inStockCount: number;
  outOfStockCount: number;
}> {
  const sort = normalizeCatalogSort(input.sort);
  const availability = normalizeAvailability(input.availability);
  const skip = Math.max(0, Math.trunc(input.skip ?? 0));
  const take = Math.min(60, Math.max(1, Math.trunc(input.take ?? 24)));

  const extraAnd = buildCatalogExtraConditions(input);
  const baseAnd: Prisma.ProductWhereInput[] = [
    { isActive: true },
    { price: { gt: 0 } },
    ...extraAnd,
  ];

  // Two-stage handling for offers=true (compareAtPrice > price):
  // Stage 1 scans ONLY minimal scalar fields for filtering, counting, sorting & slicing pageIds.
  // Stage 2 hydrates full STOREFRONT_CATALOG_SELECT strictly for `pageIds`.
  if (input.offers) {
    const offerCandidates: OfferScanRow[] = await prisma.product.findMany({
      where: {
        AND: [
          STOREFRONT_VISIBLE_WHERE,
          ...extraAnd,
          { compareAtPrice: { not: null, gt: 0 } },
        ],
      },
      select: OFFER_SCAN_SELECT,
    });

    const genuineOffers = offerCandidates.filter(
      (p) => p.compareAtPrice !== null && p.compareAtPrice > p.price
    );

    const inStockOffers = genuineOffers.filter(
      (p) => p.stockQuantity > 0 || p.allowOutOfStockOrder
    );
    const outOfStockOffers = genuineOffers.filter(
      (p) => p.stockQuantity <= 0 && !p.allowOutOfStockOrder
    );

    let scoped = genuineOffers;
    if (availability === "in_stock") scoped = inStockOffers;
    else if (availability === "out_of_stock") scoped = outOfStockOffers;

    const sorted = sortRowsInMemory(scoped, sort);
    const pageIds = sorted.slice(skip, skip + take).map((row) => row.id);

    if (pageIds.length === 0) {
      return {
        items: [],
        total: sorted.length,
        inStockCount: inStockOffers.length,
        outOfStockCount: outOfStockOffers.length,
      };
    }

    const hydratedRows = await prisma.product.findMany({
      where: { id: { in: pageIds } },
      select: STOREFRONT_CATALOG_SELECT,
    });

    const byId = new Map<number, RawCatalogRow>(
      hydratedRows.map((row) => [row.id, row])
    );
    const orderedItems = pageIds
      .map((id) => byId.get(id))
      .filter((row): row is RawCatalogRow => Boolean(row))
      .map(toPublicCatalogProduct);

    return {
      items: orderedItems,
      total: sorted.length,
      inStockCount: inStockOffers.length,
      outOfStockCount: outOfStockOffers.length,
    };
  }

  const inStockWhere: Prisma.ProductWhereInput = {
    AND: [...baseAnd, PRODUCT_IN_STOCK_WHERE],
  };
  const outOfStockWhere: Prisma.ProductWhereInput = {
    AND: [...baseAnd, PRODUCT_OUT_OF_STOCK_VISIBLE_WHERE],
  };
  const orderBy = getCatalogOrderBy(sort);

  const [inStockCount, outOfStockCount] = await Promise.all([
    prisma.product.count({ where: inStockWhere }),
    prisma.product.count({ where: outOfStockWhere }),
  ]);

  if (availability === "in_stock") {
    const rows = await prisma.product.findMany({
      where: inStockWhere,
      select: STOREFRONT_CATALOG_SELECT,
      orderBy,
      skip,
      take,
    });
    return {
      items: rows.map(toPublicCatalogProduct),
      total: inStockCount,
      inStockCount,
      outOfStockCount,
    };
  }

  if (availability === "out_of_stock") {
    const rows = await prisma.product.findMany({
      where: outOfStockWhere,
      select: STOREFRONT_CATALOG_SELECT,
      orderBy,
      skip,
      take,
    });
    return {
      items: rows.map(toPublicCatalogProduct),
      total: outOfStockCount,
      inStockCount,
      outOfStockCount,
    };
  }

  // availability === 'all': stock-first pagination
  const results: RawCatalogRow[] = [];
  if (skip < inStockCount) {
    const inStockTake = Math.min(take, inStockCount - skip);
    const inStockRows = await prisma.product.findMany({
      where: inStockWhere,
      select: STOREFRONT_CATALOG_SELECT,
      orderBy,
      skip,
      take: inStockTake,
    });
    results.push(...inStockRows);
  }

  const remaining = take - results.length;
  if (remaining > 0) {
    const oosSkip = Math.max(0, skip - inStockCount);
    const oosRows = await prisma.product.findMany({
      where: outOfStockWhere,
      select: STOREFRONT_CATALOG_SELECT,
      orderBy,
      skip: oosSkip,
      take: remaining,
    });
    results.push(...oosRows);
  }

  return {
    items: results.map(toPublicCatalogProduct),
    total: inStockCount + outOfStockCount,
    inStockCount,
    outOfStockCount,
  };
}
