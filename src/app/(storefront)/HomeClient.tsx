"use client";

import CategoryCirclesStrip from "@/components/home/CategoryCirclesStrip";
import HeroBannerCarousel from "@/components/home/HeroBannerCarousel";
import ProductTabsSection from "@/components/home/ProductTabsSection";
import SpotlightSplitSection from "@/components/home/SpotlightSplitSection";
import CountdownBannerSection from "@/components/home/CountdownBannerSection";
import LifestyleFourCardsSection from "@/components/home/LifestyleFourCardsSection";
import UnderPriceGridSection from "@/components/home/UnderPriceGridSection";
import BentoCategoriesSection from "@/components/home/BentoCategoriesSection";
import PopularSearchesStrip from "@/components/home/PopularSearchesStrip";
import ShowroomCollageSection from "@/components/home/ShowroomCollageSection";
import FeaturedCollectionsSplitSection from "@/components/home/FeaturedCollectionsSplitSection";
import FloatingWhatsApp from "@/components/home/FloatingWhatsApp";
import type {
  HomeBannerData,
  HomeCategoryNode,
  HomeProductItem,
  HomeSectionData,
  HomeUnderPriceItem,
  ProductTabDefinition,
} from "@/components/home/types";

interface HomeClientProps {
  homeSections: HomeSectionData[];
  heroBanners: HomeBannerData[];
  countdownBanner: HomeBannerData | null;
  showroomBanner: HomeBannerData | null;
  categories: HomeCategoryNode[];
  popularProducts: HomeProductItem[];
  newestProducts: HomeProductItem[];
  offerProducts: HomeProductItem[];
  underPriceProducts: HomeUnderPriceItem[];
  secondaryTabs: ProductTabDefinition[];
}

export default function HomeClient({
  homeSections,
  heroBanners,
  countdownBanner,
  showroomBanner,
  categories,
  popularProducts,
  newestProducts,
  offerProducts,
  underPriceProducts,
  secondaryTabs,
}: HomeClientProps) {
  const renderSection = (section: HomeSectionData) => {
    switch (section.type) {
      case "CATEGORY_CIRCLES":
        return (
          <CategoryCirclesStrip
            key={section.id}
            categories={categories}
            maxItems={section.config.maxItems}
          />
        );

      case "HERO_BANNER":
        return (
          <HeroBannerCarousel
            key={section.id}
            banners={heroBanners}
            autoplayMs={section.config.autoplayMs}
            fallbackTitle={section.titleAr}
            fallbackSubtitle={section.subtitleAr}
          />
        );

      case "PRODUCT_TABS":
        return (
          <ProductTabsSection
            key={section.id}
            section={section}
            popularProducts={popularProducts}
            newestProducts={newestProducts}
            offerProducts={offerProducts}
          />
        );

      case "SPOTLIGHT_SPLIT":
        return (
          <SpotlightSplitSection
            key={section.id}
            section={section}
            categories={categories}
            fallbackProducts={newestProducts}
          />
        );

      case "COUNTDOWN_BANNER":
        return (
          <CountdownBannerSection
            key={section.id}
            section={section}
            banner={countdownBanner}
          />
        );

      case "LIFESTYLE_4_CARDS":
        return (
          <LifestyleFourCardsSection
            key={section.id}
            section={section}
            categories={categories}
            fallbackProducts={newestProducts}
          />
        );

      case "UNDER_PRICE_GRID":
        return (
          <UnderPriceGridSection
            key={section.id}
            section={section}
            products={underPriceProducts}
          />
        );

      case "BENTO_CATEGORIES":
        return (
          <BentoCategoriesSection
            key={section.id}
            section={section}
            categories={categories}
          />
        );

      case "SECONDARY_TABS":
        return (
          <ProductTabsSection
            key={section.id}
            section={section}
            customTabs={secondaryTabs}
            defaultTitle="تشكيلات متجددة باستمرار"
          />
        );

      case "POPULAR_SEARCHES":
        return <PopularSearchesStrip key={section.id} section={section} />;

      case "SHOWROOM_COLLAGE":
        return (
          <ShowroomCollageSection
            key={section.id}
            section={section}
            banner={showroomBanner}
          />
        );

      case "FEATURED_COLLECTIONS_SPLIT":
        return (
          <FeaturedCollectionsSplitSection
            key={section.id}
            section={section}
            categories={categories}
          />
        );

      // Reserved for Task 9.8 (Trust Marquee + Footer)
      case "TRUST_MARQUEE":
        return null;
    }
  };

  return (
    <div className="flex flex-col gap-10 sm:gap-12 md:gap-14 pb-16 min-h-screen w-full overflow-x-clip bg-white">
      {homeSections.map((section) => renderSection(section))}
      <FloatingWhatsApp />
    </div>
  );
}
