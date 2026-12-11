"use client";

import Link from "next/link";
import { ArrowLeft, ChevronLeft, Package } from "lucide-react";
import ProductImage from "@/components/ui/ProductImage";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import type { HomeSectionData, HomeUnderPriceItem } from "./types";

interface UnderPriceGridSectionProps {
  section: HomeSectionData;
  products: HomeUnderPriceItem[];
}

export default function UnderPriceGridSection({
  section,
  products,
}: UnderPriceGridSectionProps) {
  const maxPrice = section.config.maxPrice ?? 10;
  const limit = Math.min(12, Math.max(3, section.config.limit ?? 6));
  const visibleProducts = products.slice(0, limit);

  if (visibleProducts.length === 0) return null;

  const title = section.titleAr?.trim() || `أقل من ${CURRENCY_SYMBOL}${maxPrice}`;
  const ctaLabel =
    section.config.ctaLabel?.trim() ||
    `عرض كل أصناف أقل من ${CURRENCY_SYMBOL}${maxPrice}`;

  return (
    <section aria-label={title} className="w-full">
      <div className="max-w-7xl mx-auto px-4">
        {/* Section Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-extrabold text-[#5C4033]">{title}</h2>
            {section.subtitleAr && (
              <p className="text-xs sm:text-sm text-[#5C4033]/70 mt-1">
                {section.subtitleAr}
              </p>
            )}
          </div>

          <Link
            href={`/category/all?maxPrice=${encodeURIComponent(String(maxPrice))}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF6F2] hover:bg-[#5C4033] text-[#5C4033] hover:text-white border border-[#E7E0D8] px-4 py-2 text-xs font-bold transition-colors duration-150 shrink-0"
          >
            <span>{ctaLabel}</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* 3 × 2 Compact Horizontal Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleProducts.map((product) => {
            const hasDiscount =
              product.compareAtPrice !== null &&
              product.compareAtPrice > product.price;

            return (
              <Link
                key={product.id}
                href={`/product/${product.matCode}`}
                className="rounded-xl bg-white border border-[#E7E0D8] p-3 flex items-center gap-3.5 group hover:border-[#B87333]/60 hover:shadow-md hover:shadow-[#5C4033]/6 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
              >
                {/* Right: 64x64 Square Thumbnail */}
                <div className="relative w-16 h-16 rounded-lg bg-[#FAF6F2] border border-[#E7E0D8]/60 overflow-hidden shrink-0">
                  <ProductImage
                    matCode={product.matCode}
                    databaseImageUrl={product.mainImageUrl}
                    alt={product.nameAr}
                    fill
                    sizes="64px"
                    className="object-contain p-1.5"
                    fallbackIcon={
                      <Package className="w-5 h-5 text-[#5C4033]/35" />
                    }
                  />
                </div>

                {/* Middle: 1-line Title + USD Price */}
                <div className="min-w-0 flex-1 text-right">
                  <h3 className="text-sm font-bold text-[#5C4033] truncate group-hover:text-[#B87333] transition-colors duration-150">
                    {product.nameAr}
                  </h3>

                  <div className="mt-1 flex items-baseline gap-2 tabular-nums">
                    <span
                      dir="ltr"
                      className="text-sm font-extrabold text-[#B87333]"
                    >
                      {CURRENCY_SYMBOL}
                      {product.price.toFixed(2)}
                    </span>
                    {hasDiscount && product.compareAtPrice !== null && (
                      <span
                        dir="ltr"
                        className="text-xs font-semibold text-[#5C4033]/45 line-through"
                      >
                        {CURRENCY_SYMBOL}
                        {product.compareAtPrice.toFixed(2)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Left: Circular Arrow Button */}
                <span className="w-9 h-9 rounded-full bg-[#F3EFEA] text-[#5C4033] flex items-center justify-center shrink-0 transition-colors duration-200 group-hover:bg-[#5C4033] group-hover:text-white">
                  <ChevronLeft className="w-4 h-4" />
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
