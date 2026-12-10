/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Layers,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  MapPin,
  MessageCircle,
  Package,
  Store,
} from "lucide-react";
import ProductCard from "@/components/product/ProductCard";
import BrandLogo from "@/components/BrandLogo";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import { buildWhatsAppUrl, normalizeHref } from "@/lib/social-links";
import { useStoreSettings } from "@/components/providers/StoreSettingsProvider";
import type { CategorySpotlightData } from "@/lib/storefront-stock";

type PicksTabId = "newest" | "offers" | "most_ordered";

interface HomeBannerItem {
  id: number;
  title?: string | null;
  imageUrl: string;
  mobileImageUrl?: string | null;
  linkUrl?: string | null;
  displayOrder?: number;
}

interface HomeCategoryItem {
  id: number;
  codePrefix: string;
  nameAr: string;
  nameEn?: string | null;
  imageUrl?: string | null;
  previewImageUrl?: string | null;
  displayOrder: number;
}

export default function HomeClient({
  banners,
  newestProducts = [],
  offerProducts = [],
  mostOrderedProducts = [],
  categorySpotlight = null,
  categories = [],
}: {
  banners: HomeBannerItem[];
  newestProducts?: any[];
  offerProducts?: any[];
  mostOrderedProducts?: any[];
  categorySpotlight?: CategorySpotlightData | null;
  categories?: HomeCategoryItem[];
}) {
  const { whatsappNumber } = useStoreSettings();
  const whatsappUrl = buildWhatsAppUrl(
    whatsappNumber,
    "مرحباً، أود الاستفسار عن منتجات ومواعيد صالة عرض ALNOOR STORE في عنجر."
  );

  // Hero Banner Carousel State
  const [activeBannerIdx, setActiveBannerIdx] = useState(0);
  const [isBannerPaused, setIsBannerPaused] = useState(false);
  const bannerTouchStartX = useRef<number | null>(null);
  const bannerCount = banners?.length || 0;
  const safeBannerIdx = bannerCount > 0 ? activeBannerIdx % bannerCount : 0;

  useEffect(() => {
    if (bannerCount <= 1 || isBannerPaused) return;
    const timer = window.setInterval(() => {
      setActiveBannerIdx((prev) => (prev + 1) % bannerCount);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [bannerCount, isBannerPaused]);

  const handlePrevBanner = () => {
    if (bannerCount <= 1) return;
    setActiveBannerIdx((prev) => (prev - 1 + bannerCount) % bannerCount);
  };

  const handleNextBanner = () => {
    if (bannerCount <= 1) return;
    setActiveBannerIdx((prev) => (prev + 1) % bannerCount);
  };

  // Dynamically construct tabs strictly from real non-empty DB datasets
  const availableTabs = useMemo(() => {
    const tabs: Array<{
      id: PicksTabId;
      label: string;
      href: string;
      products: any[];
      accent?: boolean;
    }> = [];

    if (newestProducts.length > 0) {
      tabs.push({
        id: "newest",
        label: "وصل حديثاً",
        href: "/category/all?sort=newest",
        products: newestProducts,
      });
    }

    if (offerProducts.length > 0) {
      tabs.push({
        id: "offers",
        label: "عروض التوفير",
        href: "/category/all?offers=1",
        products: offerProducts,
        accent: true,
      });
    }

    if (mostOrderedProducts.length > 0) {
      tabs.push({
        id: "most_ordered",
        label: "الأكثر طلباً",
        href: "/category/all",
        products: mostOrderedProducts,
      });
    }

    return tabs;
  }, [newestProducts, offerProducts, mostOrderedProducts]);

  const [selectedTabId, setSelectedTabId] = useState<PicksTabId>(
    availableTabs[0]?.id ?? "newest"
  );

  const activeTab =
    availableTabs.find((t) => t.id === selectedTabId) ?? availableTabs[0] ?? null;

  return (
    <div className="flex flex-col gap-9 sm:gap-12 md:gap-14 pb-16 min-h-screen w-full overflow-x-clip">
      {/* 1. Visual Category Bubbles Strip (Directly below Header) */}
      {categories.length > 0 && (
        <section
          aria-label="تصفح الأقسام"
          className="w-full bg-white/90 border-b border-stone-100 py-4 sm:py-5"
        >
          <div className="container mx-auto px-4">
            <div className="flex items-start gap-3.5 sm:gap-6 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 snap-x snap-mandatory scroll-smooth">
              {categories.map((cat) => {
                const bubbleImage = cat.imageUrl || cat.previewImageUrl;
                return (
                  <Link
                    key={cat.id}
                    href={`/category/${cat.codePrefix}`}
                    className="group flex flex-col items-center shrink-0 w-[84px] sm:w-[100px] snap-start"
                  >
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-[#F7F3EF] border border-stone-200/80 group-hover:border-[#B87333] group-hover:shadow-md transition-all duration-300 overflow-hidden flex items-center justify-center p-1">
                      {bubbleImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={bubbleImage}
                          alt={cat.nameAr}
                          loading="lazy"
                          className="w-full h-full rounded-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full rounded-full bg-[#FAF7F2] flex items-center justify-center">
                          <Layers className="w-7 h-7 text-[#5C4033]/70 group-hover:text-[#B87333] transition-colors" />
                        </div>
                      )}
                    </div>
                    <span className="mt-2 text-[11.5px] sm:text-[13px] font-bold text-[#1C1917] group-hover:text-[#5C4033] text-center leading-snug line-clamp-2 transition-colors">
                      {cat.nameAr}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 2. Responsive Main Hero / Banners Carousel Section */}
      <section className="container mx-auto px-4" aria-label="العروض والبانرات الرئيسية">
        {banners && banners.length > 0 ? (
          <div
            className="relative group"
            onMouseEnter={() => setIsBannerPaused(true)}
            onMouseLeave={() => setIsBannerPaused(false)}
            onTouchStart={(e) => {
              bannerTouchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (bannerTouchStartX.current === null || bannerCount <= 1) return;
              const endX = e.changedTouches[0]?.clientX ?? bannerTouchStartX.current;
              const delta = endX - bannerTouchStartX.current;
              bannerTouchStartX.current = null;
              if (Math.abs(delta) < 40) return;
              if (delta > 0) handlePrevBanner();
              else handleNextBanner();
            }}
          >
            {(() => {
              const banner = banners[safeBannerIdx];
              const hasLink = Boolean(banner.linkUrl && banner.linkUrl.trim() !== "");
              const bannerHref = hasLink ? normalizeHref(banner.linkUrl, "/category/all") : "";
              const isExternal = hasLink && /^https?:\/\//i.test(bannerHref);
              const altText =
                banner.title?.trim() || `عرض ALNOOR STORE ${safeBannerIdx + 1}`;

              const bannerPicture = (
                <picture className="block w-full">
                  {banner.mobileImageUrl && (
                    <source
                      media="(max-width: 639px)"
                      srcSet={banner.mobileImageUrl}
                    />
                  )}
                  <img
                    src={banner.imageUrl}
                    alt={altText}
                    className="w-full h-auto block object-contain bg-[#FAF6F2]"
                  />
                </picture>
              );

              const frameClass =
                "block w-full relative rounded-xl sm:rounded-2xl overflow-hidden border border-[#EAE4DC] bg-[#FAF6F2] shadow-[0_4px_20px_rgba(28,25,23,0.04)]";

              if (!hasLink) {
                return <div className={frameClass}>{bannerPicture}</div>;
              }
              if (isExternal) {
                return (
                  <a
                    href={bannerHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={frameClass}
                  >
                    {bannerPicture}
                  </a>
                );
              }
              return (
                <Link href={bannerHref} className={frameClass}>
                  {bannerPicture}
                </Link>
              );
            })()}

            {/* Prev / Next Controls + Dots when more than 1 banner */}
            {bannerCount > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrevBanner}
                  aria-label="البانر السابق"
                  className="absolute right-2.5 sm:right-4 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white/90 hover:bg-white text-[#5C4033] hover:text-[#B87333] border border-[#EAE4DC] shadow-sm flex items-center justify-center transition-all cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
                <button
                  type="button"
                  onClick={handleNextBanner}
                  aria-label="البانر التالي"
                  className="absolute left-2.5 sm:left-4 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white/90 hover:bg-white text-[#5C4033] hover:text-[#B87333] border border-[#EAE4DC] shadow-sm flex items-center justify-center transition-all cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>

                <div
                  className="flex items-center justify-center gap-2 mt-3"
                  role="tablist"
                  aria-label="مؤشرات البانرات"
                >
                  {banners.map((b, idx) => {
                    const isCurrent = idx === safeBannerIdx;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        role="tab"
                        aria-selected={isCurrent}
                        aria-label={`عرض البانر ${idx + 1}`}
                        onClick={() => setActiveBannerIdx(idx)}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          isCurrent
                            ? "w-7 bg-[#5C4033]"
                            : "w-2 bg-stone-300 hover:bg-[#B87333]/70"
                        }`}
                      />
                    );
                  })}
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="relative rounded-2xl overflow-hidden border border-stone-200/80 bg-gradient-to-bl from-[#FAF6F2] via-white to-[#F7F3EF] px-5 py-7 sm:px-8 sm:py-10 md:px-12 md:py-12">
            <div className="max-w-2xl flex flex-col items-start gap-4 sm:gap-5">
              {/* English-only ALNOOR STORE Logo with zero adjacent Arabic text */}
              <BrandLogo size="md" theme="light" />

              <h1 className="text-xl sm:text-3xl md:text-4xl font-extrabold text-[#1C1917] leading-snug">
                كل ما يحتاجه منزلك وعائلتك بأفضل أسعار الجملة والمفرق
              </h1>

              <p className="text-xs sm:text-sm md:text-base text-[#57534E] leading-relaxed">
                تشكيلة واسعة ومنتقاة من الأدوات المنزلية والأجهزة الكهربائية ومستلزمات العائلة مع توصيل سريع لكافة المناطق اللبنانية.
              </p>

              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
                <Link
                  href="/category/all"
                  className="inline-flex items-center gap-2 bg-[#5C4033] hover:bg-[#463026] text-white text-xs sm:text-sm font-bold px-5 py-2.5 sm:px-6 sm:py-3 rounded-full transition-colors"
                >
                  <span>تصفح المنتجات</span>
                  <ArrowLeft className="w-4 h-4" />
                </Link>
                <Link
                  href="/category/all?sort=newest"
                  className="inline-flex items-center gap-1.5 bg-white hover:bg-[#F7F3EF] text-[#5C4033] border border-[#5C4033]/25 text-xs sm:text-sm font-bold px-5 py-2.5 sm:px-6 sm:py-3 rounded-full transition-colors"
                >
                  <span>وصل حديثاً</span>
                </Link>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 3. Al-Noor Curated Picks with Instant Real-Data Tabs */}
      {activeTab && (
        <section className="container mx-auto px-4" aria-label="مختارات النور">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 pb-3 border-b border-stone-100">
            <div>
              <span className="text-[11px] font-extrabold text-[#B87333] tracking-wide block mb-1">
                تشكيلة منتقاة من المخزون الفعلي
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#1C1917]">
                مختارات النور
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                role="tablist"
                aria-label="تصنيفات مختارات النور"
                className="inline-flex flex-wrap items-center gap-1.5 bg-[#F7F3EF] p-1 rounded-full border border-stone-200/70"
              >
                {availableTabs.map((tab) => {
                  const isActive = tab.id === activeTab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setSelectedTabId(tab.id)}
                      className={`px-4 py-1.5 rounded-full text-xs sm:text-[13px] font-bold transition-all cursor-pointer ${
                        isActive
                          ? tab.accent
                            ? "bg-[#B87333] text-white shadow-xs"
                            : "bg-[#5C4033] text-white shadow-xs"
                          : tab.accent
                          ? "text-[#B87333] hover:bg-white/80"
                          : "text-[#57534E] hover:text-[#1C1917] hover:bg-white/70"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <Link
                href={activeTab.href}
                className="inline-flex items-center gap-1 text-xs sm:text-[13px] font-bold text-[#5C4033] hover:text-[#B87333] px-2 py-1 transition-colors"
              >
                <span>عرض الكل</span>
                <ArrowLeft className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
            {activeTab.products.map((product: any) => (
              <ProductCard key={`${activeTab.id}-${product.id}`} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 4. Real-Data Category Spotlight Split Card */}
      {categorySpotlight && categorySpotlight.featuredProducts.length > 0 && (
        <section
          className="container mx-auto px-4"
          aria-label={`تسليط الضوء على ${categorySpotlight.category.nameAr}`}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-[#EAE4DC] bg-white overflow-hidden shadow-[0_10px_30px_rgba(28,25,23,0.04)]">
            {/* Right Editorial Info Panel (RTL start) */}
            <div className="lg:col-span-5 bg-[#FAF6F2] p-6 sm:p-8 md:p-10 flex flex-col justify-between gap-6 border-b lg:border-b-0 lg:border-l border-[#EAE4DC]">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#B87333] bg-white border border-[#EAE4DC] px-3 py-1 rounded-full mb-4">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#B87333]" />
                  <span>قسم مميّز</span>
                </span>

                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1C1917] leading-snug mb-3">
                  {categorySpotlight.category.nameAr}
                </h2>

                <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#5C4033] bg-white/90 border border-[#EAE4DC] px-3.5 py-1.5 rounded-lg mb-4 tabular-nums">
                  <Package className="w-4 h-4 text-[#B87333] shrink-0" />
                  <span>
                    {categorySpotlight.availableCount.toLocaleString("en-US")} منتج متوفر حالياً في المخزون
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
                  تشكيلة مختارة بعناية من قسم {categorySpotlight.category.nameAr} متوفرة مباشرة للطلب الفوري بأسعار الجملة والمفرق.
                </p>
              </div>

              <div>
                <Link
                  href={`/category/${categorySpotlight.category.codePrefix}`}
                  className="inline-flex items-center justify-center gap-2 bg-[#5C4033] hover:bg-[#463026] text-white text-sm font-bold px-6 py-3 rounded-full transition-colors shadow-xs"
                >
                  <span>تسوّق القسم</span>
                  <ArrowLeft className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Left Featured Available Products Showcase (RTL end) */}
            <div className="lg:col-span-7 p-5 sm:p-6 md:p-8 bg-white flex flex-col justify-center">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {categorySpotlight.featuredProducts.map((product) => (
                  <Link
                    key={product.id}
                    href={`/product/${product.matCode}`}
                    className="group flex flex-col rounded-xl border border-[#EAE4DC] bg-white hover:border-[#B87333]/70 hover:shadow-[0_8px_24px_rgba(28,25,23,0.06)] transition-all p-3.5"
                  >
                    <div className="relative aspect-square w-full rounded-xl bg-[#F7F3EF] border border-stone-200/60 overflow-hidden mb-3.5 flex items-center justify-center p-3">
                      {product.mainImageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={product.mainImageUrl}
                          alt={product.nameAr}
                          loading="lazy"
                          className="w-full h-full object-contain group-hover:scale-[1.04] transition-transform duration-300"
                        />
                      ) : (
                        <Layers className="w-10 h-10 text-stone-300" />
                      )}
                    </div>

                    <h3 className="font-bold text-[#1C1917] group-hover:text-[#5C4033] text-sm sm:text-[15px] leading-snug line-clamp-2 mb-2 transition-colors">
                      {product.nameAr}
                    </h3>

                    <div className="mt-auto pt-2 flex items-center justify-between gap-2 border-t border-stone-100">
                      <div className="flex items-baseline gap-1.5 tabular-nums">
                        <span className="font-extrabold text-[#5C4033] text-base sm:text-lg">
                          {product.price.toFixed(2)} {CURRENCY_SYMBOL}
                        </span>
                        {product.compareAtPrice !== null &&
                          product.compareAtPrice > product.price && (
                            <span className="text-xs text-stone-400 line-through font-semibold">
                              {product.compareAtPrice.toFixed(2)} {CURRENCY_SYMBOL}
                            </span>
                          )}
                      </div>

                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#B87333] group-hover:-translate-x-0.5 transition-transform">
                        <span>التفاصيل</span>
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 5. Compact Real Offer Cards (Strictly hidden when no DB products have compareAtPrice > price) */}
      {offerProducts.length > 0 && (
        <section className="container mx-auto px-4" aria-label="عروض التوفير">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-6 pb-3 border-b border-stone-100">
            <div>
              <span className="text-[11px] font-extrabold text-[#B87333] tracking-wide block mb-1">
                تخفيضات فعلية من المتجر
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#1C1917]">
                عروض التوفير
              </h2>
            </div>

            <Link
              href="/category/all?offers=1"
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#B87333] hover:text-[#9A5F28] transition-colors"
            >
              <span>عرض جميع العروض</span>
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
            {offerProducts.slice(0, 6).map((product: any) => {
              const oldPrice = Number(product.compareAtPrice);
              const newPrice = Number(product.price);
              const savePercent =
                oldPrice > newPrice
                  ? Math.round(((oldPrice - newPrice) / oldPrice) * 100)
                  : 0;

              return (
                <Link
                  key={`offer-${product.id}`}
                  href={`/product/${product.matCode}`}
                  className="group flex items-center gap-3.5 p-3 sm:p-3.5 rounded-xl bg-white border border-[#EAE4DC] hover:border-[#B87333]/80 hover:shadow-[0_6px_20px_rgba(28,25,23,0.06)] transition-all"
                >
                  <div className="w-24 h-24 sm:w-28 sm:h-28 aspect-square rounded-xl bg-[#F7F3EF] border border-stone-200/60 shrink-0 overflow-hidden flex items-center justify-center p-2">
                    {product.mainImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={product.mainImageUrl}
                        alt={product.nameAr}
                        loading="lazy"
                        className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <Package className="w-8 h-8 text-stone-300" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                    <h3 className="font-bold text-[#1C1917] group-hover:text-[#5C4033] text-sm sm:text-[15px] leading-snug line-clamp-2 transition-colors">
                      {product.nameAr}
                    </h3>

                    <div className="mt-2.5 flex flex-wrap items-baseline gap-2 tabular-nums">
                      <span className="font-extrabold text-[#B87333] text-base sm:text-lg">
                        {newPrice.toFixed(2)} {CURRENCY_SYMBOL}
                      </span>
                      <span className="text-xs sm:text-sm font-semibold text-stone-400 line-through">
                        {oldPrice.toFixed(2)} {CURRENCY_SYMBOL}
                      </span>
                      {savePercent > 0 && (
                        <span className="text-[11px] font-extrabold text-[#B87333] bg-[#B87333]/10 px-2 py-0.5 rounded-full">
                          -{savePercent}%
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* 6. Anjar Showroom Invitation Card (#FAF6F2) */}
      <section className="container mx-auto px-4" aria-label="زيارة صالة العرض في عنجر">
        <div className="relative rounded-2xl bg-[#FAF6F2] border border-[#EAE4DC] px-5 py-7 sm:px-8 sm:py-10 md:px-12 md:py-11 overflow-hidden">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 lg:gap-10">
            <div className="max-w-2xl space-y-3.5">
              <div className="inline-flex items-center gap-2 text-xs font-extrabold text-[#B87333]">
                <Store className="w-4 h-4 shrink-0" />
                <span>صالة العرض الرئيسية • مبيع جملة ومفرق</span>
              </div>

              <div className="pt-0.5">
                <BrandLogo size="sm" theme="light" />
              </div>

              <h2 className="text-xl sm:text-2xl md:text-[28px] font-extrabold text-[#1C1917] leading-snug">
                زوروا صالة عرضنا في عنجر لتشكيلة أوسع على أرض الواقع
              </h2>

              <p className="text-xs sm:text-sm md:text-[15px] text-[#57534E] leading-relaxed">
                نستقبلكم يومياً في صالة عرض <span className="font-bold text-[#1C1917]" dir="ltr">ALNOOR STORE</span> لتجارة الجملة والمفرق، حيث تتوفر تشكيلة أوسع وأحدث الواردات من الأدوات المنزلية والكهربائية ومستلزمات العائلة بأسعار منافسة وخدمة مباشرة.
              </p>

              <div className="inline-flex items-start sm:items-center gap-2 bg-white border border-[#EAE4DC] rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold text-[#1C1917]">
                <MapPin className="w-4 h-4 text-[#B87333] shrink-0 mt-0.5 sm:mt-0" />
                <span>لبنان — البقاع — عنجر — الطريق العام — بجانب حي الفردوس</span>
              </div>
            </div>

            <div className="flex flex-wrap lg:flex-col items-stretch sm:items-center lg:items-stretch gap-3 shrink-0 lg:min-w-[230px]">
              <Link
                href="/contact"
                className="inline-flex items-center justify-center gap-2 bg-[#5C4033] hover:bg-[#463026] text-white text-sm font-bold px-6 py-3.5 rounded-full transition-colors shadow-xs"
              >
                <MapPin className="w-4 h-4 text-[#E5B887]" />
                <span>موقع المتجر وتواصل معنا</span>
              </Link>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-white hover:bg-[#F7F3EF] text-[#5C4033] border border-[#5C4033]/25 text-sm font-bold px-6 py-3 rounded-full transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#B87333]" />
                <span>تواصل عبر واتساب</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
