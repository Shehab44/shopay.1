"use client";

import { useState, useEffect } from "react";
import { Check, RotateCcw, SlidersHorizontal, Tag, X } from "lucide-react";
import type { CatalogAvailabilityFilter } from "@/lib/storefront-catalog";

export interface CategoryFilterOption {
  id: number;
  codePrefix: string;
  nameAr: string;
  count: number;
}

export interface CategoryFiltersState {
  availability: CatalogAvailabilityFilter;
  minPrice?: number;
  maxPrice?: number;
  offers: boolean;
  selectedSubs: string[];
  subCategoryLabel?: string;
}

interface CategoryFiltersSidebarProps {
  filters: CategoryFiltersState;
  inStockCount: number;
  outOfStockCount: number;
  subCategoryOptions: CategoryFilterOption[];
  subCategorySectionTitle: string;
  onUpdateFilters: (patch: Partial<CategoryFiltersState>) => void;
  onResetFilters: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  desktopVisible: boolean;
}

const PRICE_PRESETS: Array<{ label: string; min?: number; max?: number }> = [
  { label: "أقل من $10", min: undefined, max: 10 },
  { label: "$10 - $25", min: 10, max: 25 },
  { label: "أكثر من $25", min: 25, max: undefined },
];

export default function CategoryFiltersSidebar({
  filters,
  inStockCount,
  outOfStockCount,
  subCategoryOptions,
  subCategorySectionTitle,
  onUpdateFilters,
  onResetFilters,
  mobileOpen,
  onCloseMobile,
  desktopVisible,
}: CategoryFiltersSidebarProps) {
  const [minInput, setMinInput] = useState(
    filters.minPrice !== undefined ? String(filters.minPrice) : ""
  );
  const [maxInput, setMaxInput] = useState(
    filters.maxPrice !== undefined ? String(filters.maxPrice) : ""
  );
  const [priceError, setPriceError] = useState<string | null>(null);

  const [prevPriceKey, setPrevPriceKey] = useState(
    `${filters.minPrice ?? ""}|${filters.maxPrice ?? ""}`
  );
  const currentPriceKey = `${filters.minPrice ?? ""}|${filters.maxPrice ?? ""}`;
  if (currentPriceKey !== prevPriceKey) {
    setPrevPriceKey(currentPriceKey);
    setMinInput(filters.minPrice !== undefined ? String(filters.minPrice) : "");
    setMaxInput(filters.maxPrice !== undefined ? String(filters.maxPrice) : "");
    setPriceError(null);
  }

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseMobile();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [mobileOpen, onCloseMobile]);

  const handlePriceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const rawMin = minInput.trim();
    const rawMax = maxInput.trim();

    const parsedMin = rawMin !== "" ? Number(rawMin) : undefined;
    const parsedMax = rawMax !== "" ? Number(rawMax) : undefined;

    if (parsedMin !== undefined && (Number.isNaN(parsedMin) || parsedMin < 0)) {
      setPriceError("يرجى إدخال حد أدنى صحيح للسعر ($).");
      return;
    }
    if (parsedMax !== undefined && (Number.isNaN(parsedMax) || parsedMax < 0)) {
      setPriceError("يرجى إدخال حد أقصى صحيح للسعر ($).");
      return;
    }
    if (
      parsedMin !== undefined &&
      parsedMax !== undefined &&
      parsedMin > parsedMax
    ) {
      setPriceError("يجب أن يكون الحد الأدنى أقل من أو يساوي الحد الأقصى.");
      return;
    }

    setPriceError(null);
    onUpdateFilters({ minPrice: parsedMin, maxPrice: parsedMax });
    onCloseMobile();
  };

  const handleToggleSub = (codePrefix: string) => {
    const exists = filters.selectedSubs.includes(codePrefix);
    const nextSubs = exists
      ? filters.selectedSubs.filter((s) => s !== codePrefix)
      : [...filters.selectedSubs, codePrefix];
    onUpdateFilters({ selectedSubs: nextSubs });
  };

  const hasAnyActiveFilter =
    filters.availability !== "all" ||
    filters.minPrice !== undefined ||
    filters.maxPrice !== undefined ||
    filters.offers ||
    filters.selectedSubs.length > 0 ||
    Boolean(filters.subCategoryLabel);

  const totalAvailabilityCount = inStockCount + outOfStockCount;

  const filterBody = (
    <div className="space-y-6">
      {/* Section 1: Availability with Live Prisma Counts */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-extrabold text-[#5C4033] tracking-wide">
          التوفر في المخزون
        </h3>
        <div className="space-y-1.5">
          {(
            [
              {
                value: "all" as const,
                label: "جميع الأصناف",
                count: totalAvailabilityCount,
                dotClass: "bg-[#5C4033]/50",
              },
              {
                value: "in_stock" as const,
                label: "متوفر",
                count: inStockCount,
                dotClass: "bg-[#2E7D32]",
              },
              {
                value: "out_of_stock" as const,
                label: "غير متوفر",
                count: outOfStockCount,
                dotClass: "bg-[#5C4033]",
              },
            ] as const
          ).map((opt) => {
            const active = filters.availability === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onUpdateFilters({ availability: opt.value });
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  active
                    ? "bg-[#5C4033] text-white border-[#5C4033]"
                    : "bg-[#FAF6F2]/70 text-[#5C4033] border-transparent hover:border-[#E7E0D8] hover:bg-[#FAF6F2]"
                }`}
              >
                <span className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      active ? "bg-white" : opt.dotClass
                    }`}
                  />
                  <span>{opt.label}</span>
                </span>
                <span
                  className={`tabular-nums text-[11px] px-2 py-0.5 rounded-full ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-white text-[#5C4033]/75 border border-[#E7E0D8]"
                  }`}
                >
                  {opt.count.toLocaleString("en-US")}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <hr className="border-[#E7E0D8]/80" />

      {/* Section 2: Price Range Form (noValidate + Arabic validation + Quick Presets) */}
      <div className="space-y-3">
        <h3 className="text-xs font-extrabold text-[#5C4033] tracking-wide">
          نطاق السعر ($)
        </h3>

        <div className="flex flex-wrap gap-1.5">
          {PRICE_PRESETS.map((preset) => {
            const isPresetActive =
              filters.minPrice === preset.min && filters.maxPrice === preset.max;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setPriceError(null);
                  onUpdateFilters({
                    minPrice: preset.min,
                    maxPrice: preset.max,
                  });
                  onCloseMobile();
                }}
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                  isPresetActive
                    ? "bg-[#B87333] text-white border-[#B87333]"
                    : "bg-[#F3EFEA] text-[#5C4033] border-[#E7E0D8] hover:border-[#B87333]"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <form noValidate onSubmit={handlePriceSubmit} className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="cat-price-min"
                className="block text-[11px] font-semibold text-[#5C4033]/70 mb-1"
              >
                من ($)
              </label>
              <input
                id="cat-price-min"
                type="number"
                inputMode="decimal"
                step="0.5"
                min="0"
                dir="ltr"
                value={minInput}
                onChange={(e) => {
                  setMinInput(e.target.value);
                  if (priceError) setPriceError(null);
                }}
                placeholder="0"
                className="w-full h-9 px-3 rounded-xl bg-[#FAF6F2] border border-[#E7E0D8] text-xs font-bold text-[#5C4033] focus:bg-white focus:outline-none focus:border-[#B87333]"
              />
            </div>

            <div>
              <label
                htmlFor="cat-price-max"
                className="block text-[11px] font-semibold text-[#5C4033]/70 mb-1"
              >
                إلى ($)
              </label>
              <input
                id="cat-price-max"
                type="number"
                inputMode="decimal"
                step="0.5"
                min="0"
                dir="ltr"
                value={maxInput}
                onChange={(e) => {
                  setMaxInput(e.target.value);
                  if (priceError) setPriceError(null);
                }}
                placeholder="100"
                className="w-full h-9 px-3 rounded-xl bg-[#FAF6F2] border border-[#E7E0D8] text-xs font-bold text-[#5C4033] focus:bg-white focus:outline-none focus:border-[#B87333]"
              />
            </div>
          </div>

          {priceError && (
            <p role="alert" className="text-[11px] font-semibold text-red-600">
              {priceError}
            </p>
          )}

          <button
            type="submit"
            className="w-full h-9 rounded-full bg-[#5C4033] hover:bg-[#B87333] text-white text-xs font-bold transition-colors cursor-pointer"
          >
            تطبيق السعر
          </button>
        </form>
      </div>

      <hr className="border-[#E7E0D8]/80" />

      {/* Section 3: Discounted Offers Toggle */}
      <div>
        <button
          type="button"
          onClick={() => {
            onUpdateFilters({ offers: !filters.offers });
            onCloseMobile();
          }}
          className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
            filters.offers
              ? "bg-[#B87333] text-white border-[#B87333]"
              : "bg-[#FAF6F2]/70 text-[#5C4033] border-[#E7E0D8] hover:border-[#B87333]"
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <Tag className="w-3.5 h-3.5" />
            <span>العروض المخفّضة فقط</span>
          </span>
          <span
            className={`w-4 h-4 rounded-[4px] flex items-center justify-center border ${
              filters.offers
                ? "bg-white text-[#B87333] border-white"
                : "bg-white border-[#5C4033]/35"
            }`}
          >
            {filters.offers && <Check className="w-3 h-3 stroke-[3]" />}
          </span>
        </button>
      </div>

      {/* Section 4: Subcategories / Categories Checklist with Real Counts */}
      {subCategoryOptions.length > 0 && (
        <>
          <hr className="border-[#E7E0D8]/80" />
          <div className="space-y-2.5">
            <h3 className="text-xs font-extrabold text-[#5C4033] tracking-wide">
              {subCategorySectionTitle}
            </h3>
            <div className="space-y-1 max-h-[280px] overflow-y-auto pl-1">
              {subCategoryOptions.map((cat) => {
                const checked = filters.selectedSubs.includes(cat.codePrefix);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleToggleSub(cat.codePrefix)}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      checked
                        ? "bg-[#FAF6F2] text-[#5C4033] font-bold border border-[#B87333]/50"
                        : "text-[#5C4033]/85 hover:bg-[#FAF6F2]/80 border border-transparent"
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-4 h-4 rounded-[4px] shrink-0 flex items-center justify-center border transition-colors ${
                          checked
                            ? "bg-[#5C4033] border-[#5C4033] text-white"
                            : "bg-white border-[#5C4033]/30"
                        }`}
                      >
                        {checked && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                      <span className="truncate">{cat.nameAr}</span>
                    </span>
                    <span className="text-[11px] tabular-nums text-[#5C4033]/55 shrink-0">
                      ({cat.count.toLocaleString("en-US")})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}

      {hasAnyActiveFilter && (
        <button
          type="button"
          onClick={() => {
            onResetFilters();
            onCloseMobile();
          }}
          className="w-full h-9 rounded-full border border-[#E7E0D8] bg-white hover:bg-[#FAF6F2] text-[#5C4033] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>مسح جميع الفلاتر</span>
        </button>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Collapsible Sidebar */}
      {desktopVisible && (
        <aside
          aria-label="فلاتر التصنيف"
          className="hidden lg:block w-68 shrink-0 sticky top-24"
        >
          <div className="rounded-2xl bg-white border border-[#E7E0D8] p-5 shadow-2xs">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#E7E0D8]/80">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#5C4033]">
                <SlidersHorizontal className="w-4 h-4 text-[#B87333]" />
                <span>تصفية النتائج</span>
              </div>
              {hasAnyActiveFilter && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="text-[11px] font-bold text-[#B87333] hover:underline cursor-pointer"
                >
                  إعادة ضبط
                </button>
              )}
            </div>
            {filterBody}
          </div>
        </aside>
      )}

      {/* Mobile Slide-Over Filter Drawer */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="فلاتر التصنيف"
          className="fixed inset-0 z-[70] lg:hidden flex justify-start"
        >
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-[#5C4033]/45 backdrop-blur-[2px]"
          />
          <div className="relative z-10 w-[86vw] max-w-sm h-full bg-white shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E7E0D8] bg-[#FAF6F2] flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#5C4033]">
                <SlidersHorizontal className="w-4 h-4 text-[#B87333]" />
                <span>تصفية المنتجات</span>
              </div>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="إغلاق الفلاتر"
                className="w-8 h-8 rounded-full bg-white border border-[#E7E0D8] text-[#5C4033] inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{filterBody}</div>
          </div>
        </div>
      )}
    </>
  );
}
