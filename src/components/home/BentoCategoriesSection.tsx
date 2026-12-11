"use client";

import Link from "next/link";
import { ArrowLeft, Layers } from "lucide-react";
import ProductImage from "@/components/ui/ProductImage";
import type { HomeCategoryNode, HomeSectionData } from "./types";

interface BentoCategoriesSectionProps {
  section: HomeSectionData;
  categories: HomeCategoryNode[];
}

function BentoCard({
  category,
  ctaLabel,
  className,
  priority = false,
}: {
  category: HomeCategoryNode;
  ctaLabel: string;
  className: string;
  priority?: boolean;
}) {
  const imageUrl =
    category.bannerImageUrl ||
    category.imageUrl ||
    category.featuredProducts[0]?.mainImageUrl ||
    category.previewImageUrl ||
    null;

  return (
    <Link
      href={`/category/${category.codePrefix}`}
      className={`rounded-2xl overflow-hidden relative group bg-[#5C4033] block shadow-sm ${className}`}
    >
      {imageUrl ? (
        <ProductImage
          databaseImageUrl={imageUrl}
          alt={category.nameAr}
          fill
          priority={priority}
          sizes="(max-width: 1024px) 100vw, 58vw"
          className="object-cover transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04] motion-reduce:transform-none"
        />
      ) : (
        /* Zero-Media Graceful Identity Gradient */
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#5C4033] via-[#6E4D3E] to-[#B87333]/85"
        >
          <div className="absolute -top-12 -left-12 w-48 h-48 rounded-full bg-white/8 blur-2xl" />
          <div className="absolute top-6 left-6 w-12 h-12 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center text-white/60">
            <Layers className="w-6 h-6" />
          </div>
        </div>
      )}

      {/* Readability Bottom Gradient */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#5C4033]/85 via-[#5C4033]/30 to-transparent pointer-events-none"
      />

      {/* Bottom Overlay Content */}
      <div className="absolute inset-x-6 bottom-6 z-10 flex items-end justify-between gap-4">
        <div className="min-w-0 text-right">
          {category.productCount > 0 && (
            <span className="text-[11px] font-semibold text-white/90 bg-white/15 backdrop-blur-xs px-2.5 py-0.5 rounded-full inline-block mb-2 tabular-nums">
              {category.productCount.toLocaleString("en-US")} صنف
            </span>
          )}
          <h3 className="text-xl lg:text-2xl font-extrabold text-white leading-snug line-clamp-2 drop-shadow-xs">
            {category.nameAr}
          </h3>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#5C4033] group-hover:bg-[#FAF6F2] px-5 py-2.5 text-xs font-bold shrink-0 shadow-md transition-colors duration-150">
          <span>{ctaLabel}</span>
          <ArrowLeft className="w-3.5 h-3.5" />
        </span>
      </div>
    </Link>
  );
}

export default function BentoCategoriesSection({
  section,
  categories,
}: BentoCategoriesSectionProps) {
  const configuredIds = section.config.categoryIds || [];
  const chosen: HomeCategoryNode[] = [];

  for (const catId of configuredIds) {
    const found = categories.find((c) => c.id === catId);
    if (found && !chosen.some((c) => c.id === found.id)) {
      chosen.push(found);
    }
    if (chosen.length >= 3) break;
  }

  if (chosen.length < 3) {
    const bySize = [...categories].sort(
      (a, b) => b.productCount - a.productCount
    );
    for (const cat of bySize) {
      if (!chosen.some((c) => c.id === cat.id)) {
        chosen.push(cat);
      }
      if (chosen.length >= 3) break;
    }
  }

  if (chosen.length === 0) return null;

  const ctaLabel = section.config.ctaLabel?.trim() || "تسوّق الآن";
  const mainCard = chosen[0];
  const sideCards = chosen.slice(1, 3);

  return (
    <section
      aria-label={section.titleAr || "أقسام تستحق الاكتشاف"}
      className="w-full"
    >
      <div className="max-w-7xl mx-auto px-4">
        {(section.titleAr || section.subtitleAr) && (
          <div className="mb-6">
            {section.titleAr && (
              <h2 className="text-2xl font-extrabold text-[#5C4033]">
                {section.titleAr}
              </h2>
            )}
            {section.subtitleAr && (
              <p className="text-xs sm:text-sm text-[#5C4033]/70 mt-1">
                {section.subtitleAr}
              </p>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Primary 7-Column Feature Card */}
          <BentoCard
            category={mainCard}
            ctaLabel={ctaLabel}
            className="lg:col-span-7 min-h-[340px] lg:min-h-[460px]"
          />

          {/* Secondary 5-Column Two Stacked Cards */}
          {sideCards.length > 0 && (
            <div className="lg:col-span-5 flex flex-col gap-5">
              {sideCards.map((cat) => (
                <BentoCard
                  key={cat.id}
                  category={cat}
                  ctaLabel={ctaLabel}
                  className="flex-1 min-h-[210px] lg:min-h-[220px]"
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
