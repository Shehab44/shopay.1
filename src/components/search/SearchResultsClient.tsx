"use client";

import { Grid2X2, Grid3X3, LayoutGrid, List } from "lucide-react";
import InfiniteProductGrid, {
  type InfiniteSearchParams,
} from "@/components/product/InfiniteProductGrid";
import type { CatalogProductItem } from "@/components/product/ProductListRow";
import ViewDensityHud from "@/components/ui/ViewDensityHud";
import {
  STOREFRONT_VIEW_LABELS,
  STOREFRONT_VIEW_LEVELS,
  STOREFRONT_VIEW_STORAGE_KEY,
  type StorefrontViewLevel,
  useViewDensity,
} from "@/hooks/useViewDensity";

interface SearchResultsClientProps {
  initialProducts: CatalogProductItem[];
  totalCount: number;
  limit: number;
  searchParams: InfiniteSearchParams;
}

const VIEW_BUTTONS: Array<{
  level: StorefrontViewLevel;
  shortLabel: string;
  ariaLabel: string;
  icon: "grid-2" | "grid-4" | "grid-6" | "list";
}> = [
  { level: "grid-2", shortLabel: "2", ariaLabel: "عرض عمودين", icon: "grid-2" },
  { level: "grid-4", shortLabel: "4", ariaLabel: "عرض 4 أعمدة", icon: "grid-4" },
  { level: "grid-6", shortLabel: "6", ariaLabel: "عرض 6 أعمدة", icon: "grid-6" },
  { level: "list", shortLabel: "قائمة", ariaLabel: "عرض قائمة تفصيلية", icon: "list" },
];

export default function SearchResultsClient({
  initialProducts,
  totalCount,
  limit,
  searchParams,
}: SearchResultsClientProps) {
  const { level, setLevel, containerRef, hudVisible, hudLabel } = useViewDensity({
    storageKey: STOREFRONT_VIEW_STORAGE_KEY,
    levels: STOREFRONT_VIEW_LEVELS,
    defaultLevel: "grid-4",
    labels: STOREFRONT_VIEW_LABELS,
  });

  return (
    <div className="w-full min-w-0">
      {/* Compact Density Switcher Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white border border-[#E7E0D8] px-3.5 py-2.5">
        <span className="text-xs font-bold text-[#5C4033]/75 tabular-nums">
          عرض النتائج ({totalCount.toLocaleString("en-US")} صنف)
        </span>

        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="تغيير كثافة العرض"
            className="inline-flex items-center p-1 rounded-full bg-[#F3EFEA] border border-[#E7E0D8]"
          >
            {VIEW_BUTTONS.map((btn) => {
              const active = level === btn.level;
              return (
                <button
                  key={btn.level}
                  type="button"
                  onClick={() => setLevel(btn.level, true)}
                  aria-label={btn.ariaLabel}
                  aria-pressed={active}
                  title={btn.ariaLabel}
                  className={`h-7 px-2.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                    active
                      ? "bg-[#5C4033] text-white shadow-2xs"
                      : "text-[#5C4033]/75 hover:text-[#5C4033]"
                  }`}
                >
                  {btn.icon === "grid-2" && <Grid2X2 className="w-3.5 h-3.5" />}
                  {btn.icon === "grid-4" && (
                    <LayoutGrid className="w-3.5 h-3.5" />
                  )}
                  {btn.icon === "grid-6" && <Grid3X3 className="w-3.5 h-3.5" />}
                  {btn.icon === "list" && <List className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">{btn.shortLabel}</span>
                </button>
              );
            })}
          </div>

          <span
            dir="ltr"
            className="hidden xl:inline-flex items-center px-2.5 py-1 rounded-full bg-[#FAF6F2] border border-[#E7E0D8]/80 text-[10.5px] font-semibold text-[#5C4033]/65"
            title="اضغط Ctrl مع عجلة الماوس لتغيير كثافة العرض"
          >
            Ctrl + تمرير الماوس
          </span>
        </div>
      </div>

      <InfiniteProductGrid
        initialProducts={initialProducts}
        totalCount={totalCount}
        limit={limit}
        viewMode={level}
        containerRef={containerRef}
        searchParams={searchParams}
      />

      <ViewDensityHud visible={hudVisible} level={level} label={hudLabel} />
    </div>
  );
}
