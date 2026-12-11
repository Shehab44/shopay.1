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
  const [
    rawHomeSections,
    rawHeroBanners,
    rawCountdownBanners,
    rawCategoryTree,
    rawPopularProducts,
    rawNewestProducts,
    rawOfferProducts,
  ] = await Promise.all([
    getCachedHomeSections(),
    getCachedBannersByPlacement("HERO_SLIDER"),
    getCachedBannersByPlacement("MID_COUNTDOWN"),
    getCachedCategoryTree(),
    findMostOrderedStorefrontProducts(12),
    findStorefrontProductsStockFirst({
      orderBy: [{ hasImage: "desc" }, { createdAt: "desc" }, { id: "desc" }],
      take: 12,
    }),
    findStorefrontOfferProducts(12),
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
  const newestProducts = rawNewestProducts.map(serializeProduct);
  const offerProducts = rawOfferProducts.map(serializeProduct);

  return (
    <HomeClient
      homeSections={homeSections}
      heroBanners={heroBanners}
      countdownBanner={countdownBanner}
      categories={categories}
      popularProducts={popularProducts}
      newestProducts={newestProducts}
      offerProducts={offerProducts}
    />
  );
}
