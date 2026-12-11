"use client";

import { useEffect } from "react";
import { Scale, X } from "lucide-react";
import ProductComparisonTable, {
  type ComparisonProductItem,
} from "@/components/product/ProductComparisonTable";
import type { CatalogProductItem } from "@/components/product/ProductListRow";
export { CompareTray } from "./CompareTray";

function toComparisonItem(p: CatalogProductItem): ComparisonProductItem {
  return {
    id: p.id,
    slug: p.matCode,
    matCode: p.matCode,
    sku: (p.barcode || p.matCode || "").trim(),
    nameAr: p.nameAr,
    price: p.price,
    compareAtPrice: p.compareAtPrice ?? null,
    stockQuantity: p.stockQuantity,
    allowOutOfStockOrder: p.allowOutOfStockOrder,
    mainImageUrl: p.mainImageUrl,
    specificationsJson: p.specificationsJson ?? null,
    category: p.category
      ? { nameAr: p.category.nameAr, slug: p.category.codePrefix }
      : null,
  };
}

interface CategoryCompareModalProps {
  open: boolean;
  items: CatalogProductItem[];
  onClose: () => void;
  onRemoveItem: (productId: number) => void;
  onClearAll: () => void;
}

export default function CategoryCompareModal({
  open,
  items,
  onClose,
  onRemoveItem,
  onClearAll,
}: CategoryCompareModalProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [open, onClose]);

  if (!open || items.length < 2) return null;

  const comparisonItems = items.slice(0, 4).map(toComparisonItem);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="مقارنة الأصناف المختارة"
      className="fixed inset-0 z-[85] flex items-center justify-center p-3 sm:p-6"
    >
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#5C4033]/45 backdrop-blur-[2px]"
      />

      <div className="relative z-10 w-full max-w-5xl max-h-[90vh] bg-white rounded-2xl shadow-2xl border border-[#E7E0D8] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="px-5 py-4 border-b border-[#E7E0D8] bg-[#FAF6F2] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full bg-white border border-[#E7E0D8] text-[#B87333] inline-flex items-center justify-center">
              <Scale className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-[#5C4033]">
                مقارنة الأصناف المختارة ({comparisonItems.length})
              </h2>
              <p className="text-[11px] text-[#5C4033]/65">
                قارن الأسعار، التوفر، والمواصفات جنباً إلى جنب
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClearAll();
                onClose();
              }}
              className="px-3 py-1.5 rounded-full bg-white border border-[#E7E0D8] hover:border-[#B87333] text-xs font-bold text-[#5C4033] transition-colors cursor-pointer"
            >
              مسح الكل
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق نافذة المقارنة"
              className="w-9 h-9 rounded-full bg-white border border-[#E7E0D8] hover:bg-[#5C4033] hover:text-white text-[#5C4033] inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <ProductComparisonTable
            currentProduct={comparisonItems[0]}
            similarProducts={comparisonItems.slice(1)}
            embedded={true}
            highlightCurrent={false}
            onRemoveItem={(id) => {
              onRemoveItem(id);
              if (items.length <= 2) {
                onClose();
              }
            }}
          />
        </div>
      </div>
    </div>
  );
}
