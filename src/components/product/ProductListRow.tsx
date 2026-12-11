"use client";

import Link from "next/link";
import { Check, Eye, Package, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import ProductImage from "@/components/ui/ProductImage";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import { useCartStore } from "@/lib/store/cartStore";
import { useQuickView } from "@/components/providers/QuickViewProvider";

export interface CatalogProductItem {
  id: number;
  nameAr: string;
  matCode: string;
  barcode?: string | null;
  description?: string | null;
  price: number;
  compareAtPrice?: number | null;
  mainImageUrl: string | null;
  stockQuantity: number;
  allowOutOfStockOrder: boolean;
  specificationsJson?: string | null;
  category?: {
    id?: number;
    codePrefix: string;
    nameAr: string;
  } | null;
  images?: Array<{
    url: string;
    type?: string | null;
    sortOrder?: number | null;
  }>;
}

interface ProductListRowProps {
  product: CatalogProductItem;
  compareMode?: boolean;
  isCompared?: boolean;
  onToggleCompare?: () => void;
}

export default function ProductListRow({
  product,
  compareMode = false,
  isCompared = false,
  onToggleCompare,
}: ProductListRowProps) {
  const addItem = useCartStore((state) => state.addItem);
  const { openQuickView } = useQuickView();

  const isOutOfStock =
    product.stockQuantity <= 0 && !product.allowOutOfStockOrder;
  const isLowStock =
    !isOutOfStock && product.stockQuantity > 0 && product.stockQuantity <= 5;

  const hasDiscount =
    product.compareAtPrice !== null &&
    product.compareAtPrice !== undefined &&
    product.compareAtPrice > product.price;
  const discountPct = hasDiscount
    ? Math.round(
        ((Number(product.compareAtPrice) - product.price) /
          Number(product.compareAtPrice)) *
          100
      )
    : 0;

  const skuDisplay = (product.barcode || product.matCode || "").trim();

  const handleQuickView = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    openQuickView(product.id);
  };

  const handleToggleCompare = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onToggleCompare?.();
  };

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;

    const res = addItem({
      productId: product.id,
      nameAr: product.nameAr,
      matCode: product.matCode,
      price: product.price,
      mainImageUrl: product.mainImageUrl || "",
      quantity: 1,
      stockQuantity: product.stockQuantity,
      allowOutOfStockOrder: Boolean(product.allowOutOfStockOrder),
    });

    if (!res.ok) {
      toast.error(res.error || "تعذّر إضافة الصنف إلى السلة");
      return;
    }
    toast.success("تمت إضافة الصنف إلى السلة");
  };

  return (
    <article
      className={`rounded-2xl bg-white border p-3.5 sm:p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-4 hover:border-[#B87333]/60 hover:shadow-md hover:shadow-[#5C4033]/6 transition-[border-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
        compareMode && isCompared
          ? "border-[#B87333] ring-2 ring-[#B87333]/25 bg-[#FAF6F2]/30"
          : "border-[#E7E0D8]"
      }`}
    >
      {/* Right (RTL): Square Product Image */}
      <Link
        href={`/product/${product.matCode}`}
        className="w-full sm:w-32 md:w-36 aspect-square rounded-xl bg-[#FAF6F2] border border-[#E7E0D8]/60 overflow-hidden relative shrink-0 block group"
      >
        {isOutOfStock ? (
          <span className="absolute top-2 right-2 z-10 bg-[#5C4033] text-white text-[10.5px] font-bold px-2 py-0.5 rounded-full">
            نفدت الكمية
          </span>
        ) : hasDiscount && discountPct > 0 ? (
          <span
            dir="ltr"
            className="absolute top-2 right-2 z-10 bg-[#B87333] text-white text-[10.5px] font-bold px-2 py-0.5 rounded-full"
          >
            -{discountPct}%
          </span>
        ) : null}

        {compareMode && onToggleCompare && (
          <button
            type="button"
            onClick={handleToggleCompare}
            aria-pressed={isCompared}
            aria-label={isCompared ? "إزالة من المقارنة" : "إضافة للمقارنة"}
            className={`absolute top-2 left-2 z-20 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-xs border transition-colors cursor-pointer ${
              isCompared
                ? "bg-[#B87333] text-white border-[#B87333]"
                : "bg-white/95 text-[#5C4033] border-[#E7E0D8] hover:border-[#B87333]"
            }`}
          >
            <span
              className={`w-3.5 h-3.5 rounded-[4px] flex items-center justify-center border ${
                isCompared
                  ? "bg-white text-[#B87333] border-white"
                  : "border-[#5C4033]/40 bg-white"
              }`}
            >
              {isCompared && <Check className="w-2.5 h-2.5 stroke-[3]" />}
            </span>
            <span>{isCompared ? "مختار" : "قارن"}</span>
          </button>
        )}

        <div
          className={`relative w-full h-full transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03] motion-reduce:transform-none ${
            isOutOfStock ? "opacity-75" : ""
          }`}
        >
          <ProductImage
            matCode={product.matCode}
            databaseImageUrl={product.mainImageUrl}
            alt={product.nameAr}
            fill
            sizes="(max-width: 640px) 100vw, 144px"
            className="object-contain p-2.5"
            fallbackIcon={<Package className="w-8 h-8 text-[#5C4033]/30" />}
          />
        </div>
      </Link>

      {/* Center: Category, SKU, Name, Description, Availability */}
      <div className="flex-1 min-w-0 space-y-1.5 text-right">
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          {product.category && (
            <Link
              href={`/category/${product.category.codePrefix}`}
              className="inline-flex items-center rounded-full bg-[#FAF6F2] border border-[#E7E0D8] px-2.5 py-0.5 font-bold text-[#5C4033] hover:border-[#B87333] hover:text-[#B87333] transition-colors"
            >
              {product.category.nameAr}
            </Link>
          )}
          {skuDisplay && (
            <span
              dir="ltr"
              className="font-mono text-[#5C4033]/60 bg-[#F3EFEA] px-2 py-0.5 rounded-full"
            >
              SKU: {skuDisplay}
            </span>
          )}
        </div>

        <Link
          href={`/product/${product.matCode}`}
          className="block text-base font-bold text-[#5C4033] hover:text-[#B87333] line-clamp-2 leading-snug transition-colors"
        >
          {product.nameAr}
        </Link>

        {product.description && product.description.trim() && (
          <p className="text-xs text-[#5C4033]/65 line-clamp-2 leading-relaxed">
            {product.description.trim()}
          </p>
        )}

        <div className="pt-0.5 flex items-center gap-2 text-xs font-semibold">
          {isOutOfStock ? (
            <>
              <span className="w-2 h-2 rounded-full bg-[#5C4033]" />
              <span className="text-[#5C4033]/75">نفدت الكمية حالياً</span>
            </>
          ) : isLowStock ? (
            <>
              <span className="w-2 h-2 rounded-full bg-[#B87333]" />
              <span className="text-[#B87333]">
                متبقّي {product.stockQuantity} قطع فقط
              </span>
            </>
          ) : (
            <>
              <span className="w-2 h-2 rounded-full bg-[#2E7D32]" />
              <span className="text-[#2E7D32]">متوفر في المخزون</span>
            </>
          )}
        </div>
      </div>

      {/* Left (RTL): Price + Action Buttons */}
      <div className="sm:w-44 shrink-0 flex sm:flex-col items-center sm:items-end justify-between gap-2.5 sm:border-r sm:border-[#E7E0D8]/70 sm:pr-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#E7E0D8]/60">
        <div className="flex flex-wrap items-baseline sm:justify-end gap-2 tabular-nums">
          <span
            dir="ltr"
            className={`text-lg font-extrabold leading-none ${
              hasDiscount ? "text-[#B87333]" : "text-[#5C4033]"
            }`}
          >
            {CURRENCY_SYMBOL}
            {product.price.toFixed(2)}
          </span>
          {hasDiscount && (
            <span
              dir="ltr"
              className="text-xs font-semibold text-[#5C4033]/45 line-through leading-none"
            >
              {CURRENCY_SYMBOL}
              {Number(product.compareAtPrice).toFixed(2)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 sm:w-full">
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleAddToCart}
            className={`flex-1 rounded-full px-4 py-2 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors duration-150 ${
              isOutOfStock
                ? "bg-[#F3EFEA] text-[#5C4033]/50 cursor-not-allowed"
                : "bg-[#5C4033] text-white hover:bg-[#B87333] cursor-pointer"
            }`}
          >
            {!isOutOfStock && <ShoppingBag className="w-3.5 h-3.5" />}
            <span>{isOutOfStock ? "نفدت الكمية" : "أضف إلى السلة"}</span>
          </button>

          <button
            type="button"
            onClick={handleQuickView}
            aria-label="معاينة سريعة"
            title="معاينة سريعة"
            className="w-9 h-9 rounded-full bg-[#FAF6F2] text-[#5C4033] border border-[#E7E0D8] hover:bg-[#5C4033] hover:text-white hover:border-[#5C4033] inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>
      </div>
    </article>
  );
}
