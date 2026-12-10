"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Plus, MessageCircle } from "lucide-react";
import ProductImage from "../ui/ProductImage";
import { CURRENCY_SYMBOL, buildWhatsAppInquiryUrl } from "@/lib/constants";
import { useStoreSettings } from "@/components/providers/StoreSettingsProvider";
import { useCartStore } from "@/lib/store/cartStore";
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
};

export default function ProductCard({ product }: ProductCardProps) {
  const addItem = useCartStore((state) => state.addItem);
  const { whatsappNumber } = useStoreSettings();
  const [shouldLoadSecondary, setShouldLoadSecondary] = useState(false);
  const [isHoverSwapActive, setIsHoverSwapActive] = useState(false);

  const isOutOfStock =
    product.stockQuantity <= 0 && !product.allowOutOfStockOrder;
  const whatsappUrl = buildWhatsAppInquiryUrl(
    product.nameAr,
    product.matCode,
    whatsappNumber
  );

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
    // Lazy-load secondary image ONLY on devices supporting true hover (hover: hover)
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

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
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
      toast.error(res.error || "تعذر إضافة المنتج للسلة");
      return;
    }
    toast.success("تم إضافة المنتج للسلة");
  };

  const handleWhatsAppInquiry = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <Link
      href={`/product/${product.matCode}`}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      className="group rounded-2xl bg-white border border-stone-200/80 hover:border-[#B87333]/70 hover:shadow-[0_8px_24px_rgba(28,25,23,0.06)] p-3 sm:p-3.5 transition-all duration-200 relative h-full flex flex-col"
    >
      {/* Top Status Badges */}
      {isOutOfStock ? (
        <span className="absolute top-4 right-4 z-20 bg-[#1C1917] text-white text-[10.5px] font-bold px-2.5 py-1 rounded-full border border-[#B87333]/50">
          نفد من المخزون
        </span>
      ) : hasDiscount && discountPct > 0 ? (
        <span
          dir="ltr"
          className="absolute top-4 right-4 z-20 bg-[#B87333] text-white text-[10.5px] font-extrabold px-2.5 py-0.5 rounded-full shadow-xs"
        >
          -{discountPct}%
        </span>
      ) : null}

      {/* Fixed 1:1 Square Product Image Container with Lazy Hover Swap */}
      <div className="relative aspect-square w-full bg-[#F7F3EF] rounded-xl overflow-hidden border border-stone-200/50 mb-3 flex items-center justify-center shrink-0">
        {/* Primary Image */}
        <div
          className={`relative w-full h-full transition-all duration-300 ${
            isHoverSwapActive && shouldLoadSecondary
              ? "opacity-0 scale-100"
              : "opacity-100 group-hover:scale-[1.04]"
          } ${isOutOfStock ? "opacity-75" : ""}`}
        >
          <ProductImage
            matCode={product.matCode}
            databaseImageUrl={product.mainImageUrl}
            alt={product.nameAr}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-contain p-2.5"
          />
        </div>

        {/* Secondary Image — mounted lazily ONLY after first desktop hover */}
        {hasSecondary && shouldLoadSecondary && (
          <div
            aria-hidden="true"
            className={`absolute inset-0 w-full h-full transition-opacity duration-300 ease-out pointer-events-none ${
              isHoverSwapActive ? "opacity-100" : "opacity-0"
            } ${isOutOfStock ? "opacity-75" : ""}`}
          >
            <ProductImage
              matCode={product.matCode}
              databaseImageUrl={secondaryImageUrl}
              alt={`${product.nameAr} — معاينة إضافية`}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-contain p-2.5"
            />
          </div>
        )}

        {/* Lightweight passive multi-photo dot indicator (mobile-safe, zero scroll conflict) */}
        {hasSecondary && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 left-2 z-10 flex items-center gap-1 rounded-full bg-white/85 backdrop-blur-xs border border-stone-200/70 px-1.5 py-1 shadow-2xs"
          >
            <span
              className={`h-1.5 rounded-full transition-all duration-200 ${
                isHoverSwapActive ? "w-1.5 bg-stone-300" : "w-3 bg-[#5C4033]"
              }`}
            />
            <span
              className={`h-1.5 rounded-full transition-all duration-200 ${
                isHoverSwapActive ? "w-3 bg-[#B87333]" : "w-1.5 bg-stone-300"
              }`}
            />
          </div>
        )}
      </div>

      {/* Product Title & Price Block (Consistent heights across row) */}
      <div className="flex flex-col flex-1 text-right">
        <h3 className="font-bold text-[#1C1917] text-[13px] sm:text-sm leading-snug mb-2 line-clamp-2 min-h-[2.6em] transition-colors group-hover:text-[#5C4033]">
          {product.nameAr}
        </h3>

        <div className="mt-auto pt-2 border-t border-stone-100 flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-1.5 tabular-nums min-w-0">
            <span className="font-extrabold text-[#5C4033] text-base sm:text-lg leading-none">
              {product.price.toFixed(2)}
              <span className="text-xs font-bold text-[#57534E] mr-0.5">
                {CURRENCY_SYMBOL}
              </span>
            </span>
            {hasDiscount && (
              <span className="text-[11px] sm:text-xs font-semibold text-stone-400 line-through leading-none">
                {Number(product.compareAtPrice).toFixed(2)}
                {CURRENCY_SYMBOL}
              </span>
            )}
          </div>

          {!isOutOfStock && (
            <button
              type="button"
              onClick={handleAddToCart}
              aria-label="أضف إلى السلة"
              title="أضف إلى السلة"
              className="w-8 h-8 sm:w-9 sm:h-9 bg-[#5C4033] hover:bg-[#4a3328] text-white rounded-xl flex items-center justify-center active:scale-95 transition-all shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Out-of-stock WhatsApp Inquiry Button */}
        {isOutOfStock && (
          <button
            type="button"
            onClick={handleWhatsAppInquiry}
            className="mt-2.5 w-full py-2 px-2.5 rounded-xl bg-[#FAF6F2] hover:bg-[#5C4033] text-[#5C4033] hover:text-white border border-stone-200 hover:border-[#5C4033] text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 transition-colors z-10 cursor-pointer"
          >
            <MessageCircle className="w-3.5 h-3.5 shrink-0 text-[#B87333]" />
            <span className="truncate">استفسر عبر واتساب</span>
          </button>
        )}
      </div>
    </Link>
  );
}
