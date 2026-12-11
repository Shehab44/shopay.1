"use client";

import { useEffect } from "react";
import { Package, Scale, Trash2, X } from "lucide-react";
import ProductImage from "@/components/ui/ProductImage";
import ProductComparisonTable, {
  type ComparisonProductItem,
} from "@/components/product/ProductComparisonTable";
import type { CatalogProductItem } from "@/components/product/ProductListRow";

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

interface CompareTrayProps {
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
