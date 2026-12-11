"use client";

import { Package, Scale, Trash2, X } from "lucide-react";
import ProductImage from "@/components/ui/ProductImage";
import type { CatalogProductItem } from "@/components/product/ProductListRow";

export interface CompareTrayProps {
  items: CatalogProductItem[];
  onRemove: (productId: number) => void;
  onClear: () => void;
  onOpenModal: () => void;
}

export function CompareTray({
  items,
  onRemove,
  onClear,
  onOpenModal,
}: CompareTrayProps) {
  if (items.length === 0) return null;

  const canCompare = items.length >= 2;

  return (
    <div
      role="region"
      aria-label="شريط المقارنة السريعة"
      className="fixed bottom-4 inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 z-[65] w-auto sm:w-[min(92vw,720px)] rounded-2xl bg-white/95 backdrop-blur-md border border-[#E7E0D8] shadow-[0_12px_36px_rgba(92,64,51,0.18)] px-4 py-3"
    >
      <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 overflow-x-auto no-scrollbar">
          {items.map((item) => (
            <div
              key={item.id}
              className="relative w-12 h-12 rounded-xl bg-[#FAF6F2] border border-[#E7E0D8] shrink-0 overflow-hidden"
              title={item.nameAr}
            >
              <ProductImage
                matCode={item.matCode}
                databaseImageUrl={item.mainImageUrl}
                alt={item.nameAr}
                fill
                sizes="48px"
                className="object-contain p-1"
                fallbackIcon={<Package className="w-4 h-4 text-[#5C4033]/35" />}
              />
              <button
                type="button"
                onClick={() => onRemove(item.id)}
                aria-label={`إزالة ${item.nameAr} من المقارنة`}
                className="absolute -top-1 -left-1 w-5 h-5 rounded-full bg-[#5C4033] text-white inline-flex items-center justify-center shadow-xs hover:bg-[#B87333] cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}

          {items.length < 4 && (
            <span className="text-[11px] font-semibold text-[#5C4033]/60 whitespace-nowrap pr-1">
              {items.length === 1
                ? "اختر صنفاً آخر على الأقل"
                : `يمكنك إضافة ${4 - items.length} أصناف أخرى`}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={!canCompare}
            onClick={onOpenModal}
            className={`h-9 px-4 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
              canCompare
                ? "bg-[#5C4033] hover:bg-[#B87333] text-white cursor-pointer"
                : "bg-[#F3EFEA] text-[#5C4033]/45 cursor-not-allowed"
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            <span>قارن الآن ({items.length}/4)</span>
          </button>

          <button
            type="button"
            onClick={onClear}
            className="h-9 px-3 rounded-full bg-[#FAF6F2] hover:bg-[#F3EFEA] border border-[#E7E0D8] text-[#5C4033] text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>مسح</span>
          </button>
        </div>
      </div>
    </div>
  );
}
