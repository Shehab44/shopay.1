import prisma from "@/lib/db";
import {
  getCachedHomeSections,
  getCachedBannersByPlacement,
  getCachedCategoryTree,
  findStorefrontProductsStockFirst,
  findStorefrontOfferProducts,
  findMostOrderedStorefrontProducts,
  type StorefrontBannerItem,
} from "@/lib/storefront-stock";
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
  const rawHomeSections = await getCachedHomeSections();

  const underPriceSection = rawHomeSections.find(
    (s) => s.type === "UNDER_PRICE_GRID"
  );
  const underMaxPrice = underPriceSection?.config.maxPrice ?? 10;
  const underLimit = Math.min(
    12,
    Math.max(3, underPriceSection?.config.limit ?? 6)
  );

  const [
    rawHeroBanners,
    rawCountdownBanners,
    rawShowroomBanners,
    rawCategoryTree,
    rawPopularProducts,
    rawNewestProducts,
    rawOfferProducts,
    rawUnderPriceProducts,
    rawFeaturedProducts,
    rawValueProducts,
  ] = await Promise.all([
    getCachedBannersByPlacement("HERO_SLIDER"),
    getCachedBannersByPlacement("MID_COUNTDOWN"),
    getCachedBannersByPlacement("SHOWROOM_COLLAGE"),
    getCachedCategoryTree(),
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

  const categories: HomeCategoryNode[] = rawCategoryTree.map((cat) => ({
    id: cat.id,
    codePrefix: cat.codePrefix,
    nameAr: cat.nameAr,
    nameEn: cat.nameEn,
    imageUrl: cat.imageUrl,
    bannerImageUrl: cat.bannerImageUrl,
    previewImageUrl: cat.previewImageUrl,
    productCount: cat.productCount,
    featuredProducts: cat.featuredProducts,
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

  return (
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
  );
}
