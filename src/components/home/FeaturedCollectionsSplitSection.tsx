"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Layers, Package } from "lucide-react";
import ProductImage from "@/components/ui/ProductImage";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import type { HomeCategoryNode, HomeSectionData } from "./types";

interface FeaturedCollectionsSplitSectionProps {
  section: HomeSectionData;
  categories: HomeCategoryNode[];
}

export default function FeaturedCollectionsSplitSection({
  section,
  categories,
}: FeaturedCollectionsSplitSectionProps) {
  const configuredIds = section.config.categoryIds || [];
  const featuredList: HomeCategoryNode[] = [];

  for (const catId of configuredIds) {
    const found = categories.find((c) => c.id === catId);
    if (found && !featuredList.some((c) => c.id === found.id)) {
      featuredList.push(found);
    }
    if (featuredList.length >= 4) break;
  }

  if (featuredList.length < 4) {
    const sorted = [...categories].sort(
      (a, b) => b.productCount - a.productCount
    );
    for (const cat of sorted) {
      if (!featuredList.some((c) => c.id === cat.id)) {
        featuredList.push(cat);
      }
      if (featuredList.length >= 4) break;
    }
  }

  const [activeIndex, setActiveIndex] = useState(0);
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    };
  }, []);

  if (featuredList.length === 0) return null;

  const safeIndex = Math.min(activeIndex, featuredList.length - 1);
  const ctaBaseLabel = section.config.ctaLabel?.trim() || "استكشف القسم";

  const handleSelectWithIntent = (idx: number, immediate = false) => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    if (idx === safeIndex) return;
    if (immediate) {
      setActiveIndex(idx);
    } else {
      hoverTimerRef.current = setTimeout(() => {
        setActiveIndex(idx);
      }, 60);
    }
  };

  const title = section.titleAr?.trim() || "تشكيلاتنا المختارة";

  return (
    <section aria-label={title} className="w-full">
      <div className="max-w-7xl mx-auto px-4">
        <div className="mb-6">
          <h2 className="text-2xl font-extrabold text-[#5C4033]">{title}</h2>
          {section.subtitleAr && (
            <p className="text-xs sm:text-sm text-[#5C4033]/70 mt-1">
              {section.subtitleAr}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Right Column (lg:col-span-5): Interactive Category Titles + Active Preview Strip */}
          <div className="lg:col-span-5 flex flex-col justify-center divide-y divide-[#E7E0D8] border-y border-[#E7E0D8]">
            {featuredList.map((cat, idx) => {
              const isActive = idx === safeIndex;
              const miniProducts = cat.featuredProducts.slice(0, 4);

              return (
                <div
                  key={cat.id}
                  onMouseEnter={() => handleSelectWithIntent(idx, false)}
                  className="py-5 first:pt-4 last:pb-4"
                >
                  <button
                    type="button"
                    onClick={() => handleSelectWithIntent(idx, true)}
                    onFocus={() => handleSelectWithIntent(idx, true)}
                    aria-expanded={isActive}
                    className="w-full text-right flex items-center justify-between gap-3 cursor-pointer group focus:outline-none"
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span
                        aria-hidden="true"
                        className={`w-2.5 h-2.5 rounded-full shrink-0 transition-all duration-200 ${
                          isActive
                            ? "bg-[#B87333] scale-100"
                            : "bg-[#E7E0D8] scale-75 group-hover:bg-[#B87333]/50"
                        }`}
                      />
                      <span
                        className={`text-xl sm:text-2xl font-extrabold transition-colors duration-200 truncate ${
                          isActive
                            ? "text-[#5C4033]"
                            : "text-[#5C4033]/40 group-hover:text-[#5C4033]/75"
                        }`}
                      >
                        {cat.nameAr}
                      </span>
                    </span>

                    {cat.productCount > 0 && (
                      <span
                        className={`text-xs font-bold tabular-nums shrink-0 transition-colors duration-200 ${
                          isActive ? "text-[#B87333]" : "text-[#5C4033]/35"
                        }`}
                      >
                        {cat.productCount.toLocaleString("en-US")}
                      </span>
                    )}
                  </button>

                  {isActive && (
                    <div className="mt-3.5 pr-5 space-y-3.5">
                      <p className="text-xs sm:text-sm text-[#5C4033]/75 leading-relaxed">
                        اكتشف تشكيلة {cat.nameAr} المتجددة في متجر النور مع أبرز الأصناف المتوفرة للطلب المباشر.
                      </p>

                      {miniProducts.length > 0 && (
                        <div className="flex items-center gap-2.5 flex-wrap">
                          {miniProducts.map((prod) => (
                            <Link
                              key={prod.id}
                              href={`/product/${prod.matCode}`}
                              title={`${prod.nameAr} — ${CURRENCY_SYMBOL}${prod.price.toFixed(2)}`}
                              className="relative w-14 h-14 rounded-xl bg-[#FAF6F2] border border-[#E7E0D8] hover:border-[#B87333] overflow-hidden shrink-0 transition-transform duration-150 hover:scale-105 motion-reduce:transform-none"
                            >
                              <ProductImage
                                matCode={prod.matCode}
                                databaseImageUrl={prod.mainImageUrl}
                                alt={prod.nameAr}
                                fill
                                sizes="56px"
                                className="object-contain p-1"
                                fallbackIcon={
                                  <Package className="w-4 h-4 text-[#5C4033]/35" />
                                }
                              />
                            </Link>
                          ))}
                        </div>
                      )}

                      <div>
                        <Link
                          href={`/category/${cat.codePrefix}`}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF6F2] hover:bg-[#5C4033] text-[#5C4033] hover:text-white border border-[#E7E0D8] px-4 py-2 text-xs font-bold transition-colors duration-150"
                        >
                          <span>تسوّق {cat.nameAr}</span>
                          <ArrowLeft className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Left Column (lg:col-span-7): Synchronized Split-View Showcase (350ms Crossfade + Scale Settle) */}
          <div className="lg:col-span-7">
            <div className="rounded-3xl overflow-hidden bg-[#FAF6F2] border border-[#E7E0D8] relative min-h-[340px] lg:min-h-[480px] h-full shadow-sm">
              {featuredList.map((cat, idx) => {
                const isActive = idx === safeIndex;
                const showcaseImg =
                  cat.bannerImageUrl ||
                  cat.imageUrl ||
                  cat.featuredProducts[0]?.mainImageUrl ||
                  cat.previewImageUrl ||
                  null;

                return (
                  <div
                    key={cat.id}
                    aria-hidden={!isActive}
                    className={`absolute inset-0 transition-[transform,opacity] duration-[350ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                      isActive
                        ? "opacity-100 scale-100 z-10 pointer-events-auto"
                        : "opacity-0 scale-[1.03] z-0 pointer-events-none"
                    }`}
                  >
                    {showcaseImg ? (
                      <ProductImage
                        databaseImageUrl={showcaseImg}
                        alt={cat.nameAr}
                        fill
                        sizes="(max-width: 1024px) 100vw, 58vw"
                        className="object-cover"
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-br from-[#5C4033] via-[#6E4D3E] to-[#B87333]/85 flex items-center justify-center"
                      >
                        <Layers className="w-16 h-16 text-white/25" />
                      </div>
                    )}

                    {/* Soft Bottom Gradient Overlay */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#5C4033]/85 via-[#5C4033]/25 to-transparent pointer-events-none"
                    />

                    <div className="absolute inset-x-6 bottom-6 z-10 flex flex-wrap items-end justify-between gap-4">
                      <div className="text-right">
                        {cat.productCount > 0 && (
                          <span className="inline-block text-[11px] font-bold text-white/90 bg-white/15 backdrop-blur-xs rounded-full px-3 py-0.5 mb-2 tabular-nums">
                            {cat.productCount.toLocaleString("en-US")} صنف متوفر
                          </span>
                        )}
                        <h3 className="text-2xl sm:text-3xl font-extrabold text-white drop-shadow-xs">
                          {cat.nameAr}
                        </h3>
                      </div>

                      <Link
                        href={`/category/${cat.codePrefix}`}
                        className="inline-flex items-center gap-2 rounded-full bg-white text-[#5C4033] hover:bg-[#FAF6F2] px-6 py-2.5 text-xs sm:text-sm font-bold shadow-md transition-colors duration-150 shrink-0"
                      >
                        <span>{ctaBaseLabel}</span>
                        <ArrowLeft className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
