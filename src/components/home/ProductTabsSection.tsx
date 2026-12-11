"use client";

import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import ProductCard from "@/components/product/ProductCard";
import type {
  HomeProductItem,
  HomeSectionData,
  ProductTabDefinition,
} from "./types";

interface ProductTabsSectionProps {
  section: HomeSectionData;
  popularProducts?: HomeProductItem[];
  newestProducts?: HomeProductItem[];
  offerProducts?: HomeProductItem[];
  customTabs?: ProductTabDefinition[];
  defaultTitle?: string;
}

export default function ProductTabsSection({
  section,
  popularProducts = [],
  newestProducts = [],
  offerProducts = [],
  customTabs,
  defaultTitle = "مختارات النور",
}: ProductTabsSectionProps) {
  const railRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0.18);

  const limit = Math.min(20, Math.max(4, section.config.limit ?? 10));

  const tabs = useMemo<ProductTabDefinition[]>(() => {
    const tabLabels = section.config.tabLabels || [];

    if (customTabs && customTabs.length > 0) {
      return customTabs
        .filter((t) => t.products.length > 0)
        .map((t, idx) => ({
          ...t,
          label: tabLabels[idx] || t.label,
          products: t.products.slice(0, limit),
        }));
    }

    const result: ProductTabDefinition[] = [];

    const effectivePopular =
      popularProducts.length > 0 ? popularProducts : newestProducts;

    if (effectivePopular.length > 0) {
      result.push({
        id: "popular",
        label: tabLabels[0] || "الأكثر طلباً",
        href: "/category/all?sort=popular",
        products: effectivePopular.slice(0, limit),
      });
    }

    if (newestProducts.length > 0) {
      result.push({
        id: "newest",
        label: tabLabels[1] || "وصل حديثاً",
        href: "/category/all?sort=newest",
        products: newestProducts.slice(0, limit),
      });
    }

    if (offerProducts.length > 0) {
      result.push({
        id: "offers",
        label: tabLabels[2] || "عروض التوفير",
        href: "/category/all?offers=1",
        products: offerProducts.slice(0, limit),
      });
    }

    return result;
  }, [
    customTabs,
    popularProducts,
    newestProducts,
    offerProducts,
    section.config.tabLabels,
    limit,
  ]);

  const [selectedTabId, setSelectedTabId] = useState<string>(
    tabs[0]?.id ?? "popular"
  );

  const activeTab = tabs.find((t) => t.id === selectedTabId) ?? tabs[0] ?? null;

  const updateProgress = useCallback(() => {
    const el = railRef.current;
    if (!el) return;
    const maxScroll = Math.max(1, el.scrollWidth - el.clientWidth);
    const ratio = Math.min(1, Math.max(0, Math.abs(el.scrollLeft) / maxScroll));
    setProgress(Math.max(0.18, 0.18 + ratio * 0.82));
  }, []);

  useEffect(() => {
    const el = railRef.current;
    if (!el) return;
    el.scrollTo({ left: 0 });
    const rafId = requestAnimationFrame(updateProgress);
    el.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      el.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, [activeTab?.id, updateProgress]);

  if (!activeTab) return null;

  const scrollRail = (delta: number) => {
    railRef.current?.scrollBy({ left: delta, behavior: "smooth" });
  };

  const heading = section.titleAr?.trim() || defaultTitle;

  return (
    <section aria-label={heading} className="w-full">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header Row */}
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-extrabold text-[#5C4033]">{heading}</h2>
            {section.subtitleAr && (
              <p className="text-xs sm:text-sm text-[#5C4033]/70 mt-1">
                {section.subtitleAr}
              </p>
            )}
          </div>

          <div
            role="tablist"
            aria-label={`تبويبات ${heading}`}
            className="flex items-center gap-6"
          >
            {tabs.map((tab) => {
              const isActive = tab.id === activeTab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedTabId(tab.id)}
                  className={`pb-1.5 text-sm transition-colors duration-150 cursor-pointer border-b-2 ${
                    isActive
                      ? "text-[#5C4033] font-bold border-[#B87333]"
                      : "text-[#5C4033]/55 hover:text-[#5C4033] font-semibold border-transparent"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Horizontal 5-Column Desktop Snap Rail */}
        <div
          ref={railRef}
          className="flex items-stretch gap-4 overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory pb-1"
        >
          {activeTab.products.map((product) => (
            <div
              key={`${section.id}-${activeTab.id}-${product.id}`}
              className="w-[47%] sm:w-[31%] lg:w-[19%] shrink-0 snap-start"
            >
              <ProductCard product={product} />
            </div>
          ))}
        </div>

        {/* Bottom Scroll-Linked Progress Indicator + Controls */}
        <div className="mt-6 flex items-center justify-between gap-4 sm:gap-6">
          <div
            aria-hidden="true"
            className="flex-1 h-[2px] bg-[#E7E0D8] rounded-full overflow-hidden"
          >
            <div
              className="h-full w-full bg-[#5C4033] origin-right transition-transform duration-150 ease-out motion-reduce:transition-none"
              style={{ transform: `scaleX(${progress})` }}
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => scrollRail(360)}
              aria-label="السابق"
              className="w-9 h-9 rounded-full border border-[#E7E0D8] bg-white hover:bg-[#5C4033] text-[#5C4033] hover:text-white inline-flex items-center justify-center transition-colors duration-150 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollRail(-360)}
              aria-label="التالي"
              className="w-9 h-9 rounded-full border border-[#E7E0D8] bg-white hover:bg-[#5C4033] text-[#5C4033] hover:text-white inline-flex items-center justify-center transition-colors duration-150 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <Link
              href={activeTab.href}
              className="mr-1 inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#5C4033] hover:text-[#B87333] transition-colors"
            >
              <span>عرض الكل</span>
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
