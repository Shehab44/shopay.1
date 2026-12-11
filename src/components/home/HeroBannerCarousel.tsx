"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import ProductImage from "@/components/ui/ProductImage";
import BrandLogo from "@/components/BrandLogo";
import { normalizeHref } from "@/lib/social-links";
import type { HomeBannerData } from "./types";

interface HeroBannerCarouselProps {
  banners: HomeBannerData[];
  autoplayMs?: number;
  fallbackTitle?: string | null;
  fallbackSubtitle?: string | null;
}

export default function HeroBannerCarousel({
  banners,
  autoplayMs = 5500,
  fallbackTitle,
  fallbackSubtitle,
}: HeroBannerCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const count = banners.length;
  const safeIndex = count > 0 ? activeIndex % count : 0;

  useEffect(() => {
    if (count <= 1 || isPaused) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const delay = Math.min(15000, Math.max(2500, autoplayMs));
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, delay);
    return () => window.clearInterval(timer);
  }, [count, isPaused, autoplayMs]);

  const handlePrev = () => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev - 1 + count) % count);
  };

  const handleNext = () => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev + 1) % count);
  };

  return (
    <section aria-label="البانر الرئيسي" className="w-full">
      <div className="max-w-7xl mx-auto px-4">
        {count > 0 ? (
          <div
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null || count <= 1) return;
              const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
              const delta = endX - touchStartX.current;
              touchStartX.current = null;
              if (Math.abs(delta) < 40) return;
              if (delta > 0) handlePrev();
              else handleNext();
            }}
            className="relative rounded-2xl overflow-hidden bg-[#5C4033] aspect-[16/9] md:aspect-[21/8] min-h-[300px] max-h-[500px] shadow-md"
          >
            {banners.map((banner, idx) => {
              const isCurrent = idx === safeIndex;
              const hasLink = Boolean(banner.linkUrl && banner.linkUrl.trim() !== "");
              const href = hasLink ? normalizeHref(banner.linkUrl, "/category/all") : "/category/all";
              const isExternal = /^https?:\/\//i.test(href);
              const ctaLabel = banner.ctaText?.trim() || "تسوّق الآن";

              return (
                <div
                  key={banner.id}
                  aria-hidden={!isCurrent}
                  className={`absolute inset-0 transition-opacity duration-[260ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                    isCurrent
                      ? "opacity-100 z-10 pointer-events-auto"
                      : "opacity-0 z-0 pointer-events-none"
                  }`}
                >
                  {/* Responsive Media via unified ProductImage (zero raw <img>) */}
                  {banner.mobileImageUrl ? (
                    <>
                      <div className="md:hidden relative w-full h-full">
                        <ProductImage
                          databaseImageUrl={banner.mobileImageUrl}
                          alt={banner.title || `عرض متجر النور ${idx + 1}`}
                          fill
                          priority={idx === 0}
                          sizes="100vw"
                          className="object-cover"
                        />
                      </div>
                      <div className="hidden md:block relative w-full h-full">
                        <ProductImage
                          databaseImageUrl={banner.imageUrl}
                          alt={banner.title || `عرض متجر النور ${idx + 1}`}
                          fill
                          priority={idx === 0}
                          sizes="(min-width: 1280px) 1280px, 100vw"
                          className="object-cover"
                        />
                      </div>
                    </>
                  ) : (
                    <ProductImage
                      databaseImageUrl={banner.imageUrl}
                      alt={banner.title || `عرض متجر النور ${idx + 1}`}
                      fill
                      priority={idx === 0}
                      sizes="(min-width: 1280px) 1280px, 100vw"
                      className="object-cover"
                    />
                  )}

                  {/* Readability Scrim */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#5C4033]/75 via-[#5C4033]/35 to-transparent"
                  />

                  {/* Editorial Overlay Content */}
                  <div className="absolute inset-0 flex flex-col justify-end sm:justify-center items-start p-6 sm:p-10 lg:p-14 text-right">
                    <div className="max-w-xl space-y-3 sm:space-y-4">
                      {banner.title && (
                        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-white leading-tight drop-shadow-xs">
                          {banner.title}
                        </h1>
                      )}

                      {banner.subtitle && (
                        <p className="text-sm sm:text-base text-white/90 max-w-xl leading-relaxed">
                          {banner.subtitle}
                        </p>
                      )}

                      {(hasLink || banner.ctaText) && (
                        <div className="pt-1">
                          {isExternal ? (
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 rounded-full bg-white text-[#5C4033] hover:bg-[#FAF6F2] px-7 py-3 text-sm font-bold shadow-lg transition-colors duration-150"
                            >
                              <span>{ctaLabel}</span>
                              <ArrowLeft className="w-4 h-4" />
                            </a>
                          ) : (
                            <Link
                              href={href}
                              className="inline-flex items-center gap-2 rounded-full bg-white text-[#5C4033] hover:bg-[#FAF6F2] px-7 py-3 text-sm font-bold shadow-lg transition-colors duration-150"
                            >
                              <span>{ctaLabel}</span>
                              <ArrowLeft className="w-4 h-4" />
                            </Link>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Side Navigation Arrows & Pill Dots */}
            {count > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="الشريحة السابقة"
                  className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/90 hover:bg-white text-[#5C4033] shadow-md inline-flex items-center justify-center transition-transform duration-150 hover:scale-105 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="الشريحة التالية"
                  className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/90 hover:bg-white text-[#5C4033] shadow-md inline-flex items-center justify-center transition-transform duration-150 hover:scale-105 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>

                <div
                  role="tablist"
                  aria-label="مؤشرات الشرائح"
                  className="absolute bottom-4 inset-x-0 z-20 flex items-center justify-center gap-2"
                >
                  {banners.map((b, idx) => {
                    const isCurrent = idx === safeIndex;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        role="tab"
                        aria-selected={isCurrent}
                        aria-label={`الشريحة ${idx + 1}`}
                        onClick={() => setActiveIndex(idx)}
                        className={`h-2 rounded-full transition-colors duration-200 cursor-pointer ${
                          isCurrent
                            ? "w-7 bg-white"
                            : "w-2 bg-white/45 hover:bg-white/75"
                        }`}
                      />
                    );
                  })}
                </div>
              </>
            )}
          </div>
        ) : (
          /* Zero-Media Graceful Fallback Slide in Brand Identity (#5C4033 + #B87333/30) */
          <div className="relative rounded-2xl overflow-hidden bg-[#5C4033] aspect-[16/9] md:aspect-[21/8] min-h-[300px] max-h-[500px] flex items-center px-6 py-10 sm:px-10 lg:px-14 shadow-md">
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-l from-[#5C4033] via-[#5C4033]/95 to-[#B87333]/35 pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="absolute -left-20 -bottom-24 w-80 h-80 rounded-full bg-[#B87333]/25 blur-3xl pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="absolute right-1/3 -top-24 w-72 h-72 rounded-full bg-white/8 blur-3xl pointer-events-none"
            />

            <div className="relative z-10 max-w-2xl space-y-4 sm:space-y-5 text-right">
              <div className="inline-flex items-center gap-2 bg-white/12 border border-white/15 backdrop-blur-xs rounded-full px-3.5 py-1">
                <BrandLogo size="sm" theme="dark" />
              </div>

              <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-white leading-tight">
                {fallbackTitle?.trim() ||
                  "كل ما يحتاجه منزلك بأناقة وجودة تدوم"}
              </h1>

              <p className="text-sm sm:text-base text-white/90 max-w-xl leading-relaxed">
                {fallbackSubtitle?.trim() ||
                  "تشكيلة واسعة ومتجددة من الأدوات المنزلية والأجهزة الكهربائية ومستلزمات العائلة بأسعار واضحة وتوصيل سريع لكافة المناطق اللبنانية."}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/category/all"
                  className="inline-flex items-center gap-2 rounded-full bg-white text-[#5C4033] hover:bg-[#FAF6F2] px-7 py-3 text-sm font-bold shadow-lg transition-colors duration-150"
                >
                  <span>تسوّق التشكيلة الآن</span>
                  <ArrowLeft className="w-4 h-4" />
                </Link>
                <Link
                  href="/category/all?maxPrice=10"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/12 hover:bg-white/20 text-white border border-white/25 px-6 py-3 text-sm font-bold transition-colors duration-150"
                >
                  <span>أقل من $10</span>
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
