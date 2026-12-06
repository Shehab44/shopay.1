"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useState } from "react";
import { SlidersHorizontal, RotateCcw } from "lucide-react";

const SORT_OPTIONS = [
  { value: "newest", label: "الأحدث" },
  { value: "price_asc", label: "السعر: الأقل أولاً" },
  { value: "price_desc", label: "السعر: الأعلى أولاً" },
] as const;

export default function CategoryFilters({
  variant = "sidebar",
}: {
  variant?: "sidebar" | "mobile";
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const currentMin = searchParams.get("min") || "";
  const currentMax = searchParams.get("max") || "";
  const currentSort = searchParams.get("sort") || "newest";

  const [minPrice, setMinPrice] = useState(currentMin);
  const [maxPrice, setMaxPrice] = useState(currentMax);
  const [prevBounds, setPrevBounds] = useState(`${currentMin}|${currentMax}`);
  const [mobilePriceOpen, setMobilePriceOpen] = useState(false);

  const boundsKey = `${currentMin}|${currentMax}`;
  if (boundsKey !== prevBounds) {
    setPrevBounds(boundsKey);
    setMinPrice(currentMin);
    setMaxPrice(currentMax);
  }

  const hasActivePrice = Boolean(currentMin || currentMax);

  const applyFilters = (newSort?: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page");

    if (minPrice.trim()) params.set("min", minPrice.trim());
    else params.delete("min");

    if (maxPrice.trim()) params.set("max", maxPrice.trim());
    else params.delete("max");

    const nextSort = newSort ?? currentSort;
    if (nextSort) params.set("sort", nextSort);

    const qs = params.toString();
    router.push(`${pathname}${qs ? `?${qs}` : ""}`);
  };

  const resetPrice = () => {
    setMinPrice("");
    setMaxPrice("");
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page");
    params.delete("min");
    params.delete("max");
    const qs = params.toString();
    router.push(`${pathname}${qs ? `?${qs}` : ""}`);
  };

  if (variant === "mobile") {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setMobilePriceOpen((prev) => !prev)}
            className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
              hasActivePrice || mobilePriceOpen
                ? "bg-[#5C4033] text-white border-[#5C4033]"
                : "bg-white text-[#1C1917] border-stone-200 hover:border-[#B87333]"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>السعر</span>
          </button>

          {SORT_OPTIONS.map((opt) => {
            const active = currentSort === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => applyFilters(opt.value)}
                className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                  active
                    ? "bg-[#B87333] text-white border-[#B87333]"
                    : "bg-white text-[#57534E] border-stone-200 hover:border-[#5C4033]/50"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {mobilePriceOpen && (
          <div className="rounded-2xl bg-white border border-stone-200/80 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#1C1917]">نطاق السعر ($)</span>
              {hasActivePrice && (
                <button
                  type="button"
                  onClick={resetPrice}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#B87333] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>مسح</span>
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                step="0.5"
                dir="ltr"
                placeholder="من"
                aria-label="الحد الأدنى للسعر"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="alnoor-input py-2 px-3 text-left"
              />
              <span className="text-stone-400 text-xs">—</span>
              <input
                type="number"
                min="0"
                step="0.5"
                dir="ltr"
                placeholder="إلى"
                aria-label="الحد الأعلى للسعر"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="alnoor-input py-2 px-3 text-left"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                applyFilters();
                setMobilePriceOpen(false);
              }}
              className="alnoor-btn-primary w-full py-2.5 text-xs"
            >
              تطبيق السعر
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white border border-stone-200/80 p-5 sticky top-28 space-y-6 shadow-[0_2px_12px_rgba(28,25,23,0.03)]">
      <div className="flex items-center justify-between pb-3 border-b border-stone-100">
        <h3 className="font-extrabold text-base text-[#1C1917] flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-[#B87333]" />
          <span>تصفية وفرز</span>
        </h3>
        {hasActivePrice && (
          <button
            type="button"
            onClick={resetPrice}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#B87333] hover:underline cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>إعادة ضبط</span>
          </button>
        )}
      </div>

      {/* Sort Pills */}
      <div>
        <h4 className="font-bold mb-2.5 text-xs text-[#57534E]">الترتيب حسب</h4>
        <div className="flex flex-col gap-1.5">
          {SORT_OPTIONS.map((opt) => {
            const active = currentSort === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => applyFilters(opt.value)}
                className={`w-full text-right px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#5C4033] text-white"
                    : "bg-[#FAF6F2]/70 text-[#1C1917] hover:bg-[#FAF6F2] hover:text-[#5C4033]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Price Range */}
      <div className="pt-4 border-t border-stone-100">
        <h4 className="font-bold mb-2.5 text-xs text-[#57534E]">نطاق السعر ($)</h4>
        <div className="flex items-center gap-2 mb-3">
          <input
            type="number"
            min="0"
            step="0.5"
            dir="ltr"
            placeholder="من"
            aria-label="الحد الأدنى للسعر"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            className="alnoor-input py-2 px-3 text-left"
          />
          <span className="text-stone-400 text-xs">—</span>
          <input
            type="number"
            min="0"
            step="0.5"
            dir="ltr"
            placeholder="إلى"
            aria-label="الحد الأعلى للسعر"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="alnoor-input py-2 px-3 text-left"
          />
        </div>
        <button
          type="button"
          onClick={() => applyFilters()}
          aria-label="تطبيق فلتر السعر"
          className="alnoor-btn-primary w-full py-2.5 text-xs sm:text-sm"
        >
          تطبيق السعر
        </button>
      </div>
    </div>
  );
}
