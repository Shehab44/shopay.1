import type { Metadata } from "next";
import prisma from "@/lib/db";
import {
  getCachedHomeSections,
  getCachedBannersByPlacements,
  getCachedHeaderCategories,
  getCategoryFeaturedPreviews,
  findStorefrontProductsStockFirst,
  findStorefrontOfferProducts,
  findMostOrderedStorefrontProducts,
  type StorefrontBannerItem,
} from "@/lib/storefront-stock";
import { getPublicStoreSettings } from "@/lib/store-settings";
import { buildStoreJsonLd } from "@/lib/seo";
import JsonLd from "@/components/seo/JsonLd";
import type {
  HomeBannerData,
  HomeCategoryNode,
  HomeProductItem,
  HomeSectionData,
  HomeUnderPriceItem,
  ProductTabDefinition,
} from "@/components/home/types";
import HomeClient from "./HomeClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

function serializeBanner(b: StorefrontBannerItem): HomeBannerData {
  return {
    id: b.id,
    placement: b.placement,
    title: b.title,
    subtitle: b.subtitle,
    ctaText: b.ctaText,
    imageUrl: b.imageUrl,
    mobileImageUrl: b.mobileImageUrl,
    linkUrl: b.linkUrl,
    countdownEndsAt: b.countdownEndsAt ? b.countdownEndsAt.toISOString() : null,
    collageImages: b.collageImages,
    displayOrder: b.displayOrder,
  };
}

function serializeProduct(raw: {
  id: number;
  matCode: string;
  nameAr: string;
  price: number;
  compareAtPrice: number | null;
  mainImageUrl: string | null;
  stockQuantity: number;
  allowOutOfStockOrder: boolean;
  images?: Array<{ url: string; type: string; sortOrder: number }>;
  category?: { id: number; codePrefix: string; nameAr: string } | null;
}): HomeProductItem {
  return {
    id: raw.id,
    matCode: raw.matCode,
    nameAr: raw.nameAr,
    price: raw.price,
    compareAtPrice: raw.compareAtPrice,
    mainImageUrl: raw.mainImageUrl,
    stockQuantity: raw.stockQuantity,
    allowOutOfStockOrder: raw.allowOutOfStockOrder,
    images: raw.images?.map((img) => ({
      url: img.url,
      type: img.type,
      sortOrder: img.sortOrder,
    })),
    category: raw.category
      ? {
          id: raw.category.id,
          codePrefix: raw.category.codePrefix,
          nameAr: raw.category.nameAr,
        }
      : null,
  };
}

export default async function Home() {
  const [rawHomeSections, rawHeaderCategories, storeSettings] =
    await Promise.all([
      getCachedHomeSections(),
      getCachedHeaderCategories(),
      getPublicStoreSettings(),
    ]);

  const underPriceSection = rawHomeSections.find(
    (s) => s.type === "UNDER_PRICE_GRID"
  );
  const underMaxPrice = underPriceSection?.config.maxPrice ?? 10;
  const underLimit = Math.min(
    12,
    Math.max(3, underPriceSection?.config.limit ?? 6)
  );

  // Determine the exact minimal set of category IDs whose preview products are
  // actually rendered by active homepage sections (Spotlight, Lifestyle, Bento, Featured Collections).
  const validCategoryIds = new Set(rawHeaderCategories.map((c) => c.id));
  const topByProductCount = [...rawHeaderCategories].sort(
    (a, b) => b.productCount - a.productCount
  );
  const neededPreviewCategoryIds = new Set<number>();

  for (const section of rawHomeSections) {
    if (section.type === "SPOTLIGHT_SPLIT") {
      if (
        section.config.categoryId &&
        validCategoryIds.has(section.config.categoryId)
      ) {
        neededPreviewCategoryIds.add(section.config.categoryId);
      } else {
        const firstActive =
          rawHeaderCategories.find((c) => c.productCount >= 3) ??
          rawHeaderCategories.find((c) => c.productCount > 0) ??
          rawHeaderCategories[0];
        if (firstActive) neededPreviewCategoryIds.add(firstActive.id);
      }
    } else if (section.type === "LIFESTYLE_4_CARDS") {
      const configured = (section.config.categoryIds ?? []).filter((id) =>
        validCategoryIds.has(id)
      );
      configured.slice(0, 4).forEach((id) => neededPreviewCategoryIds.add(id));
      if (configured.length < 4) {
        rawHeaderCategories
          .filter((c) => c.productCount > 0)
          .slice(0, 4)
          .forEach((c) => neededPreviewCategoryIds.add(c.id));
      }
    } else if (section.type === "BENTO_CATEGORIES") {
      const configured = (section.config.categoryIds ?? []).filter((id) =>
        validCategoryIds.has(id)
      );
      configured.slice(0, 3).forEach((id) => neededPreviewCategoryIds.add(id));
      if (configured.length < 3) {
        topByProductCount
          .slice(0, 3)
          .forEach((c) => neededPreviewCategoryIds.add(c.id));
      }
    } else if (section.type === "FEATURED_COLLECTIONS_SPLIT") {
      const configured = (section.config.categoryIds ?? []).filter((id) =>
        validCategoryIds.has(id)
      );
      configured.slice(0, 4).forEach((id) => neededPreviewCategoryIds.add(id));
      if (configured.length < 4) {
        topByProductCount
          .slice(0, 4)
          .forEach((c) => neededPreviewCategoryIds.add(c.id));
      }
    }
  }

  const [
    bannersByPlacement,
    categoryPreviewsMap,
    rawPopularProducts,
    rawNewestProducts,
    rawOfferProducts,
    rawUnderPriceProducts,
    rawFeaturedProducts,
    rawValueProducts,
  ] = await Promise.all([
    getCachedBannersByPlacements([
      "HERO_SLIDER",
      "MID_COUNTDOWN",
      "SHOWROOM_COLLAGE",
    ]),
    getCategoryFeaturedPreviews(Array.from(neededPreviewCategoryIds), 6),
    findMostOrderedStorefrontProducts(12),
    findStorefrontProductsStockFirst({
      orderBy: [{ hasImage: "desc" }, { createdAt: "desc" }, { id: "desc" }],
      take: 22,
    }),
    findStorefrontOfferProducts(12),
    prisma.product.findMany({
      where: {
        isActive: true,
        stockQuantity: { gt: 0 },
        price: { gt: 0, lte: underMaxPrice },
      },
      select: {
        id: true,
        matCode: true,
        nameAr: true,
        price: true,
        compareAtPrice: true,
        mainImageUrl: true,
        stockQuantity: true,
      },
      orderBy: [
        { hasImage: "desc" },
        { isFeatured: "desc" },
        { price: "asc" },
      ],
      take: underLimit,
    }),
    findStorefrontProductsStockFirst({
      extraWhere: { isFeatured: true },
      orderBy: [{ hasImage: "desc" }, { stockQuantity: "desc" }, { id: "desc" }],
      take: 15,
    }),
    findStorefrontProductsStockFirst({
      orderBy: [{ hasImage: "desc" }, { price: "asc" }, { id: "desc" }],
      take: 15,
    }),
  ]);

  const rawHeroBanners = bannersByPlacement.HERO_SLIDER;
  const rawCountdownBanners = bannersByPlacement.MID_COUNTDOWN;
  const rawShowroomBanners = bannersByPlacement.SHOWROOM_COLLAGE;

  const homeSections: HomeSectionData[] = rawHomeSections.map((s) => ({
    id: s.id,
    type: s.type,
    titleAr: s.titleAr,
    subtitleAr: s.subtitleAr,
    isActive: s.isActive,
    displayOrder: s.displayOrder,
    config: s.config,
  }));

  const heroBanners = rawHeroBanners.map(serializeBanner);
  const countdownBanner = rawCountdownBanners[0]
    ? serializeBanner(rawCountdownBanners[0])
    : null;
  const showroomBanner = rawShowroomBanners[0]
    ? serializeBanner(rawShowroomBanners[0])
    : null;

  const categories: HomeCategoryNode[] = rawHeaderCategories.map((cat) => ({
    id: cat.id,
    codePrefix: cat.codePrefix,
    nameAr: cat.nameAr,
    nameEn: null,
    imageUrl: cat.imageUrl,
    bannerImageUrl: cat.bannerImageUrl,
    previewImageUrl: cat.previewImageUrl,
    productCount: cat.productCount,
    featuredProducts: categoryPreviewsMap[cat.id] ?? [],
  }));

  const popularProducts = rawPopularProducts.map(serializeProduct);
  const allNewestProducts = rawNewestProducts.map(serializeProduct);
  const newestProducts = allNewestProducts.slice(0, 12);
  const offerProducts = rawOfferProducts.map(serializeProduct);

  const underPriceProducts: HomeUnderPriceItem[] = rawUnderPriceProducts.map(
    (p) => ({
      id: p.id,
      slug: p.matCode,
      matCode: p.matCode,
      nameAr: p.nameAr,
      price: p.price,
      compareAtPrice: p.compareAtPrice,
      mainImageUrl: p.mainImageUrl,
      stockQuantity: p.stockQuantity,
    })
  );

  // Deduplicate SECONDARY_TABS against the first 5 products shown in primary PRODUCT_TABS
  const primaryLeadProducts =
    popularProducts.length > 0 ? popularProducts : newestProducts;
  const primaryTop5Ids = new Set(
    primaryLeadProducts.slice(0, 5).map((p) => p.id)
  );

  const filterFresh = (list: HomeProductItem[]) => {
    const fresh = list.filter((p) => !primaryTop5Ids.has(p.id));
    return fresh.length >= 5 ? fresh : list;
  };

  const featuredSerialized = filterFresh(
    rawFeaturedProducts.map(serializeProduct)
  );
  const offsetNewest = filterFresh(allNewestProducts.slice(5));
  const valueSerialized = filterFresh(rawValueProducts.map(serializeProduct));

  const secondaryTabs: ProductTabDefinition[] = [
    {
      id: "featured",
      label: "مختارات مميزة",
      href: "/category/all",
      products:
        featuredSerialized.length > 0 ? featuredSerialized : offsetNewest,
    },
    {
      id: "fresh_arrivals",
      label: "وصل حديثاً",
      href: "/category/all?sort=newest",
      products: offsetNewest.length > 0 ? offsetNewest : newestProducts,
    },
    {
      id: "best_value",
      label: "الأفضل قيمة",
      href: "/category/all?sort=price_asc",
      products: valueSerialized,
    },
  ];

  const storeJsonLd = buildStoreJsonLd(storeSettings);

  return (
    <>
      <JsonLd data={storeJsonLd} />
      <HomeClient
        homeSections={homeSections}
        heroBanners={heroBanners}
        countdownBanner={countdownBanner}
        showroomBanner={showroomBanner}
        categories={categories}
        popularProducts={popularProducts}
        newestProducts={newestProducts}
        offerProducts={offerProducts}
        underPriceProducts={underPriceProducts}
        secondaryTabs={secondaryTabs}
      />
    </>
  );
}
