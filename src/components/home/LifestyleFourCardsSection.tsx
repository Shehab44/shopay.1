"use client";

import Link from "next/link";
import { ArrowLeft, Package } from "lucide-react";
import ProductImage from "@/components/ui/ProductImage";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import type { HomeCategoryNode, HomeProductItem, HomeSectionData } from "./types";

interface LifestyleFourCardsSectionProps {
  section: HomeSectionData;
  categories: HomeCategoryNode[];
  fallbackProducts: HomeProductItem[];
}

interface ResolvedLifestyleCard {
  id: string;
  categoryName: string;
  categoryHref: string;
  backdropImage: string | null;
  product: {
    id: number;
    matCode: string;
    nameAr: string;
    price: number;
    mainImageUrl: string | null;
  };
}

export default function LifestyleFourCardsSection({
  section,
  categories,
  fallbackProducts,
}: LifestyleFourCardsSectionProps) {
  const configuredIds = section.config.categoryIds || [];
  const cards: ResolvedLifestyleCard[] = [];
  const usedProductIds = new Set<number>();

  // 1. Honor admin-selected categoryIds first
  const orderedCategories: HomeCategoryNode[] = [];
  for (const catId of configuredIds) {
    const found = categories.find((c) => c.id === catId);
    if (found) orderedCategories.push(found);
  }
  for (const cat of categories) {
    if (!orderedCategories.some((c) => c.id === cat.id)) {
      orderedCategories.push(cat);
    }
  }

  for (const cat of orderedCategories) {
    if (cards.length >= 4) break;
    const candidate = cat.featuredProducts.find((p) => !usedProductIds.has(p.id));
    if (!candidate) continue;
    usedProductIds.add(candidate.id);
    cards.push({
      id: `cat-${cat.id}-${candidate.id}`,
      categoryName: cat.nameAr,
      categoryHref: `/category/${cat.codePrefix}`,
      backdropImage:
        cat.bannerImageUrl ||
        cat.imageUrl ||
        candidate.mainImageUrl ||
        cat.previewImageUrl ||
        null,
      product: {
        id: candidate.id,
        matCode: candidate.matCode,
        nameAr: candidate.nameAr,
        price: candidate.price,
        mainImageUrl: candidate.mainImageUrl,
      },
    });
  }

  // 2. Ultimate fallback from active products if fewer than 4 categories had products
  if (cards.length < 4) {
    for (const prod of fallbackProducts) {
      if (cards.length >= 4) break;
      if (usedProductIds.has(prod.id)) continue;
      usedProductIds.add(prod.id);
      cards.push({
        id: `prod-${prod.id}`,
        categoryName: prod.category?.nameAr || "مختارات النور",
        categoryHref: prod.category?.codePrefix
          ? `/category/${prod.category.codePrefix}`
          : "/category/all",
        backdropImage: prod.mainImageUrl,
        product: {
          id: prod.id,
          matCode: prod.matCode,
          nameAr: prod.nameAr,
          price: prod.price,
          mainImageUrl: prod.mainImageUrl,
        },
      });
    }
  }

  if (cards.length === 0) return null;

  return (
    <section
      aria-label={section.titleAr || "أفكار لكل ركن في منزلك"}
      className="w-full"
    >
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-extrabold text-[#5C4033]">
              {section.titleAr || "أفكار لكل ركن في منزلك"}
            </h2>
            {section.subtitleAr && (
              <p className="text-xs sm:text-sm text-[#5C4033]/70 mt-1">
                {section.subtitleAr}
              </p>
            )}
          </div>

          <Link
            href="/category/all"
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#5C4033] hover:text-[#B87333] transition-colors"
          >
            <span>تصفّح جميع الأقسام</span>
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {cards.map((card) => (
            <div
              key={card.id}
              className="aspect-[3/4] rounded-2xl overflow-hidden relative group bg-[#FAF6F2] border border-[#E7E0D8]/70 shadow-xs"
            >
              {/* Full-bleed Backdrop Image */}
              <Link
                href={card.categoryHref}
                aria-label={card.categoryName}
                className="block absolute inset-0"
              >
                <ProductImage
                  matCode={card.product.matCode}
                  databaseImageUrl={card.backdropImage}
                  alt={card.categoryName}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04] motion-reduce:transform-none"
                  fallbackIcon={
                    <Package className="w-12 h-12 text-[#5C4033]/25" />
                  }
                />
                {/* Bottom Espresso Readability Gradient */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#5C4033]/85 via-[#5C4033]/25 to-transparent"
                />
              </Link>

              {/* Bottom-Third Overlay: Category Title + Embedded Glassmorphic Product Chip */}
              <div className="absolute inset-x-3 bottom-3 z-10 space-y-2.5">
                <Link
                  href={card.categoryHref}
                  className="block text-sm font-bold text-white px-1 hover:text-[#FAF6F2] drop-shadow-xs truncate"
                >
                  {card.categoryName}
                </Link>

                <div className="rounded-xl bg-white/95 backdrop-blur-sm p-2 flex items-center gap-2.5 shadow-lg border border-white/60">
                  <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-[#FAF6F2] border border-[#E7E0D8]/60 shrink-0">
                    <ProductImage
                      matCode={card.product.matCode}
                      databaseImageUrl={card.product.mainImageUrl}
                      alt={card.product.nameAr}
                      fill
                      sizes="40px"
                      className="object-contain p-0.5"
                      fallbackIcon={
                        <Package className="w-4 h-4 text-[#5C4033]/35" />
                      }
                    />
                  </div>

                  <div className="min-w-0 flex-1 text-right">
                    <p className="text-xs font-bold text-[#5C4033] truncate">
                      {card.product.nameAr}
                    </p>
                    <p
                      dir="ltr"
                      className="text-xs font-extrabold text-[#B87333] tabular-nums inline-block"
                    >
                      {CURRENCY_SYMBOL}
                      {card.product.price.toFixed(2)}
                    </p>
                  </div>

                  <Link
                    href={`/product/${card.product.matCode}`}
                    className="rounded-full bg-[#5C4033] text-white hover:bg-[#B87333] px-3 py-1.5 text-[11px] font-bold shrink-0 transition-colors duration-150"
                  >
                    تسوّق
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
