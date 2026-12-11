"use client";

import { useRef } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  ChevronLeft,
  Package,
  Sparkles,
  Truck,
} from "lucide-react";
import ProductImage from "@/components/ui/ProductImage";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import type { HomeCategoryNode, HomeProductItem, HomeSectionData } from "./types";

interface SpotlightSplitSectionProps {
  section: HomeSectionData;
  categories: HomeCategoryNode[];
  fallbackProducts: HomeProductItem[];
}

const DEFAULT_PERKS = [
  "تشكيلة منتقاة بعناية",
  "جودة عالية وأسعار منافسة",
  "توصيل لكافة المناطق اللبنانية",
];

const PERK_ICONS = [Sparkles, BadgeCheck, Truck] as const;

export default function SpotlightSplitSection({
  section,
  categories,
  fallbackProducts,
}: SpotlightSplitSectionProps) {
  const railRef = useRef<HTMLDivElement>(null);
  const config = section.config;

  const targetCategory =
    (config.categoryId
      ? categories.find((c) => c.id === config.categoryId)
      : null) ??
    categories.find((c) => c.featuredProducts.length >= 3) ??
    categories[0] ??
    null;

  const limit = Math.min(8, Math.max(3, config.limit ?? 6));

  const cards =
    targetCategory && targetCategory.featuredProducts.length > 0
      ? targetCategory.featuredProducts.slice(0, limit)
      : fallbackProducts.slice(0, limit).map((p) => ({
          id: p.id,
          slug: p.matCode,
          matCode: p.matCode,
          nameAr: p.nameAr,
          price: p.price,
          compareAtPrice: p.compareAtPrice,
          mainImageUrl: p.mainImageUrl,
          stockQuantity: p.stockQuantity,
        }));

  if (cards.length === 0) return null;

  const badgeText = config.badgeText?.trim() || "اختيار النور المميّز";
  const mainHeadline =
    section.titleAr?.trim() || "اختيارات الموسم لمنزل أكثر أناقة";
  const highlightHeadline =
    config.highlightText?.trim() ||
    targetCategory?.nameAr ||
    "تشكيلة متجددة يومياً";
  const perks =
    config.perks && config.perks.length > 0
      ? config.perks.slice(0, 3)
      : DEFAULT_PERKS;
  const ctaLabel = config.ctaLabel?.trim() || "تسوّق التشكيلة";
  const ctaHref = targetCategory
    ? `/category/${targetCategory.codePrefix}`
    : "/category/all";

  return (
    <section aria-label={mainHeadline} className="w-full">
      <div className="max-w-7xl mx-auto px-4">
        <div className="bg-[#FAF6F2] rounded-3xl p-6 lg:p-10 border border-[#E7E0D8]/80">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Right Column (~35%): Editorial Pitch & Perks */}
            <div className="lg:col-span-4 space-y-5 text-right">
              <span className="inline-flex items-center bg-white text-[#B87333] border border-[#E7E0D8] rounded-full px-3.5 py-1 text-xs font-bold">
                {badgeText}
              </span>

              <h2 className="text-2xl lg:text-3xl font-extrabold leading-tight space-y-1">
                <span className="block text-[#5C4033]">{mainHeadline}</span>
                <span className="block text-[#B87333]">{highlightHeadline}</span>
              </h2>

              {section.subtitleAr && (
                <p className="text-sm text-[#5C4033]/75 leading-relaxed">
                  {section.subtitleAr}
                </p>
              )}

              <ul className="space-y-2.5 pt-1">
                {perks.map((perk, idx) => {
                  const Icon = PERK_ICONS[idx % PERK_ICONS.length];
                  return (
                    <li
                      key={`${perk}-${idx}`}
                      className="flex items-center gap-2.5 text-sm font-semibold text-[#5C4033]"
                    >
                      <span className="bg-white w-7 h-7 rounded-full border border-[#E7E0D8] text-[#B87333] inline-flex items-center justify-center shrink-0">
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <span>{perk}</span>
                    </li>
                  );
                })}
              </ul>

              <div className="pt-2">
                <Link
                  href={ctaHref}
                  className="inline-flex items-center gap-2 rounded-full bg-[#5C4033] text-white hover:bg-[#4A3328] px-7 py-3 text-sm font-bold shadow-sm transition-colors duration-150"
                >
                  <span>{ctaLabel}</span>
                  <ArrowLeft className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Left Column (~65%): Tall Aspect-4/5 Carousel Cards */}
            <div className="lg:col-span-8 relative">
              <div
                ref={railRef}
                className="flex items-stretch gap-4 overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory py-1"
              >
                {cards.map((item) => {
                  const isLimited =
                    item.stockQuantity > 0 && item.stockQuantity <= 5;
                  return (
                    <Link
                      key={item.id}
                      href={`/product/${item.matCode}`}
                      className="aspect-[4/5] w-[240px] sm:w-[270px] shrink-0 snap-start rounded-2xl overflow-hidden relative group bg-[#5C4033] block shadow-sm"
                    >
                      <ProductImage
                        matCode={item.matCode}
                        databaseImageUrl={item.mainImageUrl}
                        alt={item.nameAr}
                        fill
                        sizes="270px"
                        className="object-cover transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04] motion-reduce:transform-none"
                        fallbackIcon={
                          <Package className="w-10 h-10 text-white/35" />
                        }
                      />

                      {/* Top & Bottom Contrast Gradients */}
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-b from-[#5C4033]/80 via-transparent to-[#5C4033]/85 pointer-events-none"
                      />

                      {/* Top Info Overlay */}
                      <div className="absolute inset-x-4 top-4 z-10 text-right space-y-1.5">
                        {isLimited && (
                          <span className="inline-flex items-center bg-[#B87333] text-white text-[10.5px] font-bold px-2.5 py-0.5 rounded-full">
                            كمية محدودة
                          </span>
                        )}
                        <h3 className="text-sm font-bold text-white line-clamp-2 leading-snug drop-shadow-xs">
                          {item.nameAr}
                        </h3>
                        <p
                          dir="ltr"
                          className="text-sm font-extrabold text-white/95 tabular-nums inline-block"
                        >
                          {CURRENCY_SYMBOL}
                          {item.price.toFixed(2)}
                        </p>
                      </div>

                      {/* Bottom White Pill CTA */}
                      <div className="absolute inset-x-4 bottom-4 z-10 flex justify-start">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#5C4033] group-hover:bg-[#FAF6F2] px-5 py-2 text-xs font-bold shadow-md transition-colors duration-150">
                          <span>تسوّق الآن</span>
                          <ArrowLeft className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>

              {/* Floating Quick-Scroll Arrow on Left Edge */}
              {cards.length > 2 && (
                <button
                  type="button"
                  onClick={() =>
                    railRef.current?.scrollBy({ left: -290, behavior: "smooth" })
                  }
                  aria-label="عرض المزيد من البطاقات"
                  className="hidden sm:inline-flex items-center justify-center absolute left-2 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/95 hover:bg-[#5C4033] text-[#5C4033] hover:text-white border border-[#E7E0D8] shadow-md transition-colors duration-150 cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
