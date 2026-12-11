import { cache } from 'react';
import { Prisma } from '@prisma/client';
import prisma from '@/lib/db';
import {
  type BannerPlacement,
  type HomeSectionConfig,
  type HomeSectionType,
  isBannerPlacement,
  isHomeSectionType,
  parseCollageImages,
  parseHomeSectionConfig,
} from '@/lib/home-sections';

const INVALID_IMAGE_VALUES = new Set(['', '[]', 'null', 'undefined']);

/**
 * Checks whether a single image URL points to a genuine uploaded asset
 * (excluding null, empty strings, "[]", or placeholder/default paths).
 */
export function isValidProductImageUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || INVALID_IMAGE_VALUES.has(trimmed)) return false;
  const lower = trimmed.toLowerCase();
  if (
    lower.includes('placeholder') ||
    lower.includes('no-image') ||
    lower.includes('default')
  ) {
    return false;
  }
  return true;
}

/**
 * Indexed condition for products that have at least one genuine uploaded image.
 * Backed by `Product.hasImage` (`@@index([hasImage, isActive])`).
 */
export const PRODUCT_HAS_IMAGE_WHERE: Prisma.ProductWhereInput = {
  hasImage: true,
};

/**
 * Exact indexed logical complement of PRODUCT_HAS_IMAGE_WHERE.
 */
export const PRODUCT_NO_IMAGE_WHERE: Prisma.ProductWhereInput = {
  hasImage: false,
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
 * Fail-Closed public product select for storefront listings & carousels.
 * Explicitly excludes costPrice, manaraBasePrice, isPriceLocked, isNameLocked, isReviewed.
 */
export const STOREFRONT_CARD_SELECT = {
  id: true,
  matCode: true,
  nameAr: true,
  categoryId: true,
  subCategoryLabel: true,
  mainImageUrl: true,
  hasImage: true,
  price: true,
  compareAtPrice: true,
  stockQuantity: true,
  allowOutOfStockOrder: true,
  isFeatured: true,
  createdAt: true,
  category: {
    select: {
      id: true,
      codePrefix: true,
      nameAr: true,
      nameEn: true,
    },
  },
  images: {
    select: {
      url: true,
      type: true,
      sortOrder: true,
    },
    orderBy: [{ sortOrder: 'asc' as const }, { createdAt: 'asc' as const }],
    take: 3,
  },
} satisfies Prisma.ProductSelect;

export interface StorefrontNavCategory {
  id: number;
  codePrefix: string;
  nameAr: string;
  nameEn: string | null;
  imageUrl: string | null;
  bannerImageUrl: string | null;
  parentId: number | null;
  previewImageUrl: string | null;
  displayOrder: number;
}

/**
 * Per-request memoized (React.cache) storefront categories query shared between
 * Header and HomePage so Prisma executes it only ONCE per SSR render.
 */
export const getCachedStorefrontCategories = cache(
  async (): Promise<StorefrontNavCategory[]> => {
    const rawCategories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
      include: {
        products: {
          where: STOREFRONT_VISIBLE_WHERE,
          select: { mainImageUrl: true },
          take: 1,
          orderBy: { id: 'desc' },
        },
      },
    });

    return rawCategories.map((cat) => ({
      id: cat.id,
      codePrefix: cat.codePrefix,
      nameAr: cat.nameAr,
      nameEn: cat.nameEn,
      imageUrl: cat.imageUrl,
      bannerImageUrl: cat.bannerImageUrl,
      parentId: cat.parentId,
      previewImageUrl: cat.products?.[0]?.mainImageUrl ?? null,
      displayOrder: cat.displayOrder,
    }));
  }
);

export interface MegaMenuProductPreview {
  id: number;
  slug: string;
  matCode: string;
  nameAr: string;
  price: number;
  compareAtPrice: number | null;
  mainImageUrl: string | null;
  stockQuantity: number;
}

export interface StorefrontCategoryTreeNode extends StorefrontNavCategory {
  productCount: number;
  featuredProducts: MegaMenuProductPreview[];
  children: StorefrontCategoryTreeNode[];
}

/**
 * Per-request memoized (React.cache) hierarchical category tree for Mega-Menu,
 * Category Sidebar sub-categories, and split headers.
 */
export const getCachedCategoryTree = cache(
  async (): Promise<StorefrontCategoryTreeNode[]> => {
    const rawCategories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
      include: {
        _count: {
          select: {
            products: {
              where: STOREFRONT_VISIBLE_WHERE,
            },
          },
        },
        products: {
          where: STOREFRONT_VISIBLE_WHERE,
          select: {
            id: true,
            matCode: true,
            nameAr: true,
            price: true,
            compareAtPrice: true,
            mainImageUrl: true,
            stockQuantity: true,
          },
          take: 8,
          orderBy: [
            { hasImage: 'desc' },
            { isFeatured: 'desc' },
            { stockQuantity: 'desc' },
            { id: 'desc' },
          ],
        },
      },
    });

    const nodeMap = new Map<number, StorefrontCategoryTreeNode>();
    for (const cat of rawCategories) {
      nodeMap.set(cat.id, {
        id: cat.id,
        codePrefix: cat.codePrefix,
        nameAr: cat.nameAr,
        nameEn: cat.nameEn,
        imageUrl: cat.imageUrl,
        bannerImageUrl: cat.bannerImageUrl,
        parentId: cat.parentId,
        previewImageUrl: cat.products?.[0]?.mainImageUrl ?? null,
        displayOrder: cat.displayOrder,
        productCount: cat._count.products,
        featuredProducts: cat.products.map((p) => ({
          id: p.id,
          slug: p.matCode,
          matCode: p.matCode,
          nameAr: p.nameAr,
          price: p.price,
          compareAtPrice: p.compareAtPrice,
          mainImageUrl: p.mainImageUrl,
          stockQuantity: p.stockQuantity,
        })),
        children: [],
      });
    }

    const roots: StorefrontCategoryTreeNode[] = [];
    for (const node of nodeMap.values()) {
      if (node.parentId && nodeMap.has(node.parentId) && node.parentId !== node.id) {
        nodeMap.get(node.parentId)!.children.push(node);
      } else {
        roots.push(node);
      }
    }

    return roots;
  }
);

export interface StorefrontBannerItem {
  id: number;
  placement: BannerPlacement;
  title: string | null;
  subtitle: string | null;
  ctaText: string | null;
  imageUrl: string;
  mobileImageUrl: string | null;
  linkUrl: string | null;
  countdownEndsAt: Date | null;
  collageImages: string[];
  isActive: boolean;
  displayOrder: number;
  startsAt: Date | null;
  endsAt: Date | null;
  createdAt: Date;
}

/**
 * Per-request memoized (React.cache) scheduled active banners query filtered by placement.
 * Respects `isActive = true` AND optional `startsAt` / `endsAt` scheduling window.
 */
export const getCachedBannersByPlacement = cache(
  async (placement?: BannerPlacement): Promise<StorefrontBannerItem[]> => {
    const now = new Date();
    const banners = await prisma.banner.findMany({
      where: {
        isActive: true,
        ...(placement ? { placement } : {}),
        AND: [
          { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
          { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
        ],
      },
      orderBy: [{ displayOrder: 'asc' }, { id: 'desc' }],
    });

    return banners.map((b) => ({
      id: b.id,
      placement: isBannerPlacement(b.placement) ? b.placement : 'HERO_SLIDER',
      title: b.title,
      subtitle: b.subtitle,
      ctaText: b.ctaText,
      imageUrl: b.imageUrl,
      mobileImageUrl: b.mobileImageUrl,
      linkUrl: b.linkUrl,
      countdownEndsAt: b.countdownEndsAt,
      collageImages: parseCollageImages(b.collageImagesJson),
      isActive: b.isActive,
      displayOrder: b.displayOrder,
      startsAt: b.startsAt,
      endsAt: b.endsAt,
      createdAt: b.createdAt,
    }));
  }
);

/**
 * Per-request memoized (React.cache) scheduled active hero banners query.
 * Respects `isActive = true` AND optional `startsAt` / `endsAt` scheduling window.
 */
export const getCachedActiveBanners = cache(async () => {
  return getCachedBannersByPlacement('HERO_SLIDER');
});

export interface StorefrontHomeSection {
  id: number;
  type: HomeSectionType;
  titleAr: string | null;
  subtitleAr: string | null;
  isActive: boolean;
  displayOrder: number;
  config: HomeSectionConfig;
  updatedAt: Date;
}

/**
 * Per-request memoized (React.cache) active homepage sections ordered for storefront render.
 */
export const getCachedHomeSections = cache(
  async (): Promise<StorefrontHomeSection[]> => {
    const rows = await prisma.homeSection.findMany({
      where: { isActive: true },
      orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
    });

    return rows
      .filter((row) => isHomeSectionType(row.type))
      .map((row) => ({
        id: row.id,
        type: row.type as HomeSectionType,
        titleAr: row.titleAr,
        subtitleAr: row.subtitleAr,
        isActive: row.isActive,
        displayOrder: row.displayOrder,
        config: parseHomeSectionConfig(row.configJson),
        updatedAt: row.updatedAt,
      }));
  }
);

export interface StorefrontSocialPost {
  id: number;
  imageUrl: string;
  postUrl: string | null;
  handle: string;
  caption: string | null;
  displayOrder: number;
  createdAt: Date;
}

/**
 * Per-request memoized (React.cache) active social gallery posts for "نحن على السوشيال ميديا".
 */
export const getCachedSocialPosts = cache(
  async (take = 12): Promise<StorefrontSocialPost[]> => {
    const safeTake = Math.min(24, Math.max(1, Math.trunc(take)));
    return prisma.socialPost.findMany({
      where: { isActive: true },
      orderBy: [{ displayOrder: 'asc' }, { id: 'desc' }],
      take: safeTake,
      select: {
        id: true,
        imageUrl: true,
        postUrl: true,
        handle: true,
        caption: true,
        displayOrder: true,
        createdAt: true,
      },
    });
  }
);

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
  orderBy:
    | Prisma.ProductOrderByWithRelationInput
    | Prisma.ProductOrderByWithRelationInput[];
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
      select: STOREFRONT_CARD_SELECT,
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
      select: STOREFRONT_CARD_SELECT,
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

/**
 * Per-request memoized (React.cache) discounted storefront products pool
 * shared between Header (`hasActiveStorefrontOffers`) and Home/Category pages
 * (`findStorefrontOfferProducts`) to eliminate duplicate offer queries.
 */
const getCachedDiscountedProducts = cache(async () => {
  const candidates = await prisma.product.findMany({
    where: {
      AND: [
        STOREFRONT_VISIBLE_WHERE,
        { compareAtPrice: { not: null, gt: 0 } },
      ],
    },
    select: STOREFRONT_CARD_SELECT,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  });

  const discounted = candidates.filter(
    (p) => p.compareAtPrice !== null && p.compareAtPrice > p.price
  );

  discounted.sort((a, b) => {
    const aAvail = a.stockQuantity > 0 || a.allowOutOfStockOrder ? 1 : 0;
    const bAvail = b.stockQuantity > 0 || b.allowOutOfStockOrder ? 1 : 0;
    if (aAvail !== bAvail) return bAvail - aAvail;
    const aPct = a.compareAtPrice ? (a.compareAtPrice - a.price) / a.compareAtPrice : 0;
    const bPct = b.compareAtPrice ? (b.compareAtPrice - b.price) / b.compareAtPrice : 0;
    return bPct - aPct;
  });

  return discounted;
});

/**
 * Checks whether any active storefront-visible product has a genuine discount
 * (`compareAtPrice > price`) in the database.
 */
export async function hasActiveStorefrontOffers(): Promise<boolean> {
  const discounted = await getCachedDiscountedProducts();
  return discounted.length > 0;
}

/**
 * Fetches storefront-visible discounted products (`compareAtPrice > price`)
 * with available in-stock items prioritized first.
 */
export async function findStorefrontOfferProducts(take = 8) {
  const discounted = await getCachedDiscountedProducts();
  return discounted.slice(0, take);
}

/**
 * Fetches real most-ordered products from the `orders` / `order_items` tables.
 * Returns an empty array if no non-cancelled order items match active storefront products.
 */
export async function findMostOrderedStorefrontProducts(take = 8) {
  const grouped = await prisma.orderItem.groupBy({
    by: ['productId'],
    where: {
      productId: { not: null },
      order: {
        status: { not: 'cancelled' },
      },
    },
    _sum: { quantity: true },
    orderBy: { _sum: { quantity: 'desc' } },
    take: Math.max(take * 4, 32),
  });

  const rankedIds = grouped
    .map((entry) => entry.productId)
    .filter((id): id is number => typeof id === 'number');

  if (rankedIds.length === 0) {
    return [];
  }

  const rankIndex = new Map<number, number>();
  rankedIds.forEach((id, index) => rankIndex.set(id, index));

  const products = await prisma.product.findMany({
    where: {
      AND: [
        STOREFRONT_VISIBLE_WHERE,
        { id: { in: rankedIds } },
      ],
    },
    select: STOREFRONT_CARD_SELECT,
  });

  products.sort((a, b) => {
    const aAvail = a.stockQuantity > 0 || a.allowOutOfStockOrder ? 1 : 0;
    const bAvail = b.stockQuantity > 0 || b.allowOutOfStockOrder ? 1 : 0;
    if (aAvail !== bAvail) return bAvail - aAvail;
    return (rankIndex.get(a.id) ?? 9999) - (rankIndex.get(b.id) ?? 9999);
  });

  return products.slice(0, take);
}

export interface CategorySpotlightData {
  category: {
    id: number;
    codePrefix: string;
    nameAr: string;
    imageUrl: string | null;
  };
  availableCount: number;
  featuredProducts: Array<{
    id: number;
    matCode: string;
    nameAr: string;
    price: number;
    compareAtPrice: number | null;
    mainImageUrl: string | null;
    stockQuantity: number;
    allowOutOfStockOrder: boolean;
  }>;
}

/**
 * Selects a rich active category from Prisma with real available in-stock count
 * and up to 2 top available products that have real photos.
 */
export async function findCategorySpotlight(): Promise<CategorySpotlightData | null> {
  const availableWhere: Prisma.ProductWhereInput = {
    AND: [
      { isActive: true },
      { price: { gt: 0 } },
      PRODUCT_IN_STOCK_WHERE,
    ],
  };

  const picturedAvailableWhere: Prisma.ProductWhereInput = {
    AND: [
      { isActive: true },
      { price: { gt: 0 } },
      PRODUCT_IN_STOCK_WHERE,
      PRODUCT_HAS_IMAGE_WHERE,
    ],
  };

  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: { displayOrder: 'asc' },
    select: {
      id: true,
      codePrefix: true,
      nameAr: true,
      imageUrl: true,
      _count: {
        select: {
          products: {
            where: availableWhere,
          },
        },
      },
      products: {
        where: picturedAvailableWhere,
        orderBy: [{ isFeatured: 'desc' }, { stockQuantity: 'desc' }, { createdAt: 'desc' }],
        take: 2,
        select: {
          id: true,
          matCode: true,
          nameAr: true,
          price: true,
          compareAtPrice: true,
          mainImageUrl: true,
          stockQuantity: true,
          allowOutOfStockOrder: true,
          images: {
            orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
            take: 1,
            select: { url: true },
          },
        },
      },
    },
  });

  const withTwoPhotos = categories
    .filter((cat) => cat.products.length >= 2 && cat._count.products > 0)
    .sort((a, b) => b._count.products - a._count.products);

  const withAnyPhoto = categories
    .filter((cat) => cat.products.length >= 1 && cat._count.products > 0)
    .sort((a, b) => b._count.products - a._count.products);

  const chosen = withTwoPhotos[0] ?? withAnyPhoto[0];
  if (!chosen) {
    return null;
  }

  return {
    category: {
      id: chosen.id,
      codePrefix: chosen.codePrefix,
      nameAr: chosen.nameAr,
      imageUrl: chosen.imageUrl,
    },
    availableCount: chosen._count.products,
    featuredProducts: chosen.products.map((p) => ({
      id: p.id,
      matCode: p.matCode,
      nameAr: p.nameAr,
      price: p.price,
      compareAtPrice: p.compareAtPrice,
      mainImageUrl: p.mainImageUrl || p.images[0]?.url || null,
      stockQuantity: p.stockQuantity,
      allowOutOfStockOrder: p.allowOutOfStockOrder,
    })),
  };
}
