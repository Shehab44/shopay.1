"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Check, Eye, ShoppingBag } from "lucide-react";
import ProductImage from "../ui/ProductImage";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import { useCartStore } from "@/lib/store/cartStore";
import { useQuickView } from "@/components/providers/QuickViewProvider";
import { toast } from "sonner";
import type { Product } from "@prisma/client";

type ProductCardGalleryImage = {
  url: string;
  type?: string | null;
  sortOrder?: number | null;
};

type ProductCardProps = {
  product: Pick<
    Product,
    | "id"
    | "nameAr"
    | "matCode"
    | "price"
    | "mainImageUrl"
    | "stockQuantity"
    | "allowOutOfStockOrder"
  > & {
    compareAtPrice?: number | null;
    images?: ProductCardGalleryImage[];
  };
  compareMode?: boolean;
  isCompared?: boolean;
  onToggleCompare?: () => void;
};

export default function ProductCard({
  product,
  compareMode = false,
  isCompared = false,
  onToggleCompare,
}: ProductCardProps) {
  const addItem = useCartStore((state) => state.addItem);
  const { openQuickView } = useQuickView();
  const [shouldLoadSecondary, setShouldLoadSecondary] = useState(false);
  const [isHoverSwapActive, setIsHoverSwapActive] = useState(false);

  const isOutOfStock =
    product.stockQuantity <= 0 && !product.allowOutOfStockOrder;

  // Pick secondary image for Hover Swap (prefer LIFESTYLE, else 2nd sorted gallery photo)
  const secondaryImageUrl = useMemo(() => {
    const mainUrl = (product.mainImageUrl || "").trim();
    const gallery = product.images;
    if (!gallery || gallery.length === 0) return null;

    const distinct = gallery
      .filter((img) => {
        const clean = (img.url || "").trim();
        return clean.length > 0 && clean !== mainUrl;
      })
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

    if (distinct.length === 0) return null;
    const lifestyle = distinct.find((img) => img.type === "LIFESTYLE");
    return (lifestyle ?? distinct[0]).url.trim();
  }, [product.mainImageUrl, product.images]);

  const hasSecondary = Boolean(secondaryImageUrl);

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

  const handlePointerEnter = (e: React.PointerEvent) => {
    if (!hasSecondary) return;
    const supportsHover =
      e.pointerType === "mouse" ||
      (typeof window !== "undefined" &&
        window.matchMedia("(hover: hover) and (pointer: fine)").matches);
    if (!supportsHover) return;
    if (!shouldLoadSecondary) {
      setShouldLoadSecondary(true);
    }
    setIsHoverSwapActive(true);
  };

  const handlePointerLeave = () => {
    if (isHoverSwapActive) {
      setIsHoverSwapActive(false);
    }
  };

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
    <Link
      href={`/product/${product.matCode}`}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      className={`group relative flex flex-col h-full rounded-2xl bg-white transition-[border-color,box-shadow,background-color] duration-200 focus:outline-none ${
        compareMode && isCompared
          ? "ring-2 ring-[#B87333] ring-offset-2 ring-offset-white"
          : ""
      }`}
    >
      {/* 1:1 Square Media Container */}
      <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-[#FAF6F2] border border-[#E7E0D8]/60 mb-3 flex items-center justify-center shrink-0">
        {/* Top-Right Status Badge (RTL) */}
        {isOutOfStock ? (
          <span className="absolute top-2.5 right-2.5 z-10 bg-[#5C4033] text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-xs">
            نفدت الكمية
          </span>
        ) : hasDiscount && discountPct > 0 ? (
          <span
            dir="ltr"
            className="absolute top-2.5 right-2.5 z-10 bg-[#B87333] text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-xs"
          >
            -{discountPct}%
          </span>
        ) : null}

        {/* Compare Selection Pill (visible when Compare Mode is enabled) */}
        {compareMode && onToggleCompare && (
          <button
            type="button"
            onClick={handleToggleCompare}
            aria-pressed={isCompared}
            aria-label={isCompared ? "إزالة من المقارنة" : "إضافة للمقارنة"}
            className={`absolute top-2.5 left-13 z-20 inline-flex items-center gap-1 rounded-full px-2.5 h-9 text-[11px] font-bold shadow-sm border transition-colors cursor-pointer ${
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

        {/* Top-Left Circular Quick View Trigger (RTL) */}
        <button
          type="button"
          onClick={handleQuickView}
          aria-label="معاينة سريعة"
          title="معاينة سريعة"
          className="absolute top-2.5 left-2.5 z-10 w-9 h-9 rounded-full bg-white/95 text-[#5C4033] shadow-sm border border-[#E7E0D8]/80 hover:bg-[#5C4033] hover:text-white inline-flex items-center justify-center cursor-pointer opacity-90 lg:opacity-0 lg:scale-90 lg:group-hover:opacity-100 lg:group-hover:scale-100 lg:group-focus-within:opacity-100 lg:group-focus-within:scale-100 transition-[transform,opacity,background-color,color] duration-[180ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
        >
          <Eye className="w-4 h-4" />
        </button>

        {/* Primary Product Image */}
        <div
          className={`relative w-full h-full transition-[transform,opacity] duration-[200ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
            isHoverSwapActive && shouldLoadSecondary
              ? "opacity-0 scale-100"
              : "opacity-100 group-hover:scale-[1.03]"
          } ${isOutOfStock ? "opacity-75" : ""}`}
        >
          <ProductImage
            matCode={product.matCode}
            databaseImageUrl={product.mainImageUrl}
            alt={product.nameAr}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-contain p-3"
          />
        </div>

        {/* Secondary Image — Lazy-Mounted Hover Swap (200ms Crossfade) */}
        {hasSecondary && shouldLoadSecondary && (
          <div
            aria-hidden="true"
            className={`absolute inset-0 w-full h-full transition-opacity duration-[200ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none pointer-events-none ${
              isHoverSwapActive ? "opacity-100" : "opacity-0"
            } ${isOutOfStock ? "opacity-75" : ""}`}
          >
            <ProductImage
              matCode={product.matCode}
              databaseImageUrl={secondaryImageUrl}
              alt={`${product.nameAr} — صورة إضافية`}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-contain p-3"
            />
          </div>
        )}

        {/* Desktop Slide-Up Action Tray (GPU translateY(12px)->0 + opacity in 200ms) */}
        <div className="hidden lg:block absolute inset-x-2.5 bottom-2.5 z-10 translate-y-3 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 transition-[transform,opacity] duration-[200ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none">
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleAddToCart}
            className={`w-full h-10 rounded-full text-xs font-bold shadow-md flex items-center justify-center gap-1.5 transition-colors duration-150 ${
              isOutOfStock
                ? "bg-[#F3EFEA]/95 text-[#5C4033]/55 cursor-not-allowed"
                : "bg-white/95 text-[#5C4033] hover:bg-[#5C4033] hover:text-white cursor-pointer"
            }`}
          >
            {!isOutOfStock && <ShoppingBag className="w-3.5 h-3.5" />}
            <span>{isOutOfStock ? "نفدت الكمية" : "أضف إلى السلة"}</span>
          </button>
        </div>
      </div>

      {/* Product Details Below Image */}
      <div className="flex flex-col flex-1 text-right px-0.5">
        <h3 className="text-sm font-semibold text-[#5C4033] group-hover:text-[#B87333] line-clamp-2 leading-snug min-h-[2.5rem] transition-colors duration-150">
          {product.nameAr}
        </h3>

        <div className="mt-1.5 flex flex-wrap items-baseline gap-2 tabular-nums">
          <span
            dir="ltr"
            className={`text-sm sm:text-base font-extrabold leading-none ${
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

        {/* Touch / Mobile Direct Add-to-Cart Pill (no hover dependency on < lg) */}
        <div className="lg:hidden mt-2.5 pt-0.5">
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleAddToCart}
            className={`w-full h-9 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-colors duration-150 ${
              isOutOfStock
                ? "bg-[#F3EFEA] text-[#5C4033]/50 cursor-not-allowed"
                : "bg-[#FAF6F2] text-[#5C4033] border border-[#E7E0D8] active:bg-[#5C4033] active:text-white cursor-pointer"
            }`}
          >
            {!isOutOfStock && <ShoppingBag className="w-3.5 h-3.5" />}
            <span>{isOutOfStock ? "نفدت الكمية" : "أضف إلى السلة"}</span>
          </button>
        </div>
      </div>
    </Link>
  );
}
