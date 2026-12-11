"use client";

import { useState, useEffect, type RefObject } from "react";
import { Minus, Package, Plus, ShoppingBag, Zap } from "lucide-react";
import ProductImage from "@/components/ui/ProductImage";
import { CURRENCY_SYMBOL } from "@/lib/constants";

interface StickyProductBarProps {
  targetRef: RefObject<HTMLDivElement | null>;
  matCode: string;
  nameAr: string;
  price: number;
  imageUrl: string | null;
  quantity: number;
  isOutOfStock: boolean;
  onDecreaseQty: () => void;
  onIncreaseQty: () => void;
  onAddToCart: () => void;
  onBuyNow: () => void;
}

export default function StickyProductBar({
  targetRef,
  matCode,
  nameAr,
  price,
  imageUrl,
  quantity,
  isOutOfStock,
  onDecreaseQty,
  onIncreaseQty,
  onAddToCart,
  onBuyNow,
}: StickyProductBarProps) {
  const [isVisible, setIsVisible] = useState(false);

  // Intersection-Triggered Sticky CTA Bar (Hydration-safe: starts hidden, observes on client)
  useEffect(() => {
    const target = targetRef.current;
    if (!target || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setIsVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { threshold: 0 }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [targetRef]);

  return (
    <div
      aria-hidden={!isVisible}
      className={`fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-md border-t border-[#E7E0D8] shadow-[0_-8px_24px_rgba(92,64,51,0.10)] transition-[transform,opacity] duration-[250ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
        isVisible
          ? "translate-y-0 opacity-100 pointer-events-auto"
          : "translate-y-full opacity-0 pointer-events-none"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
        {/* Right: Thumbnail + Title + USD Price */}
        <div className="min-w-0 flex items-center gap-3">
          <div className="relative w-12 h-12 rounded-xl bg-[#FAF6F2] border border-[#E7E0D8]/70 overflow-hidden shrink-0">
            <ProductImage
              matCode={matCode}
              databaseImageUrl={imageUrl}
              alt={nameAr}
              fill
              sizes="48px"
              className="object-contain p-1"
              fallbackIcon={
                <Package className="w-5 h-5 text-[#5C4033]/35" />
              }
            />
          </div>
          <div className="min-w-0 text-right">
            <p className="text-sm font-bold text-[#5C4033] truncate max-w-[200px] sm:max-w-xs">
              {nameAr}
            </p>
            <p
              dir="ltr"
              className="text-sm font-extrabold text-[#B87333] tabular-nums inline-block"
            >
              {CURRENCY_SYMBOL}
              {price.toFixed(2)}
            </p>
          </div>
        </div>

        {/* Left: Synced Stepper + Add to Cart + Buy Now */}
        <div className="flex items-center gap-2.5 shrink-0">
          {isOutOfStock ? (
            <span className="h-10 px-5 rounded-full bg-[#F3EFEA] text-[#5C4033]/65 text-xs font-bold inline-flex items-center justify-center">
              نفدت الكمية حالياً
            </span>
          ) : (
            <>
              <div className="hidden sm:flex items-center rounded-full bg-[#F3EFEA] h-10 px-1.5 gap-1">
                <button
                  type="button"
                  tabIndex={isVisible ? 0 : -1}
                  disabled={quantity <= 1}
                  onClick={onDecreaseQty}
                  aria-label="تقليل الكمية"
                  className="w-7 h-7 rounded-full hover:bg-white text-[#5C4033] disabled:opacity-40 inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-6 text-center text-xs font-extrabold text-[#5C4033] tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  tabIndex={isVisible ? 0 : -1}
                  onClick={onIncreaseQty}
                  aria-label="زيادة الكمية"
                  className="w-7 h-7 rounded-full hover:bg-white text-[#5C4033] inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                tabIndex={isVisible ? 0 : -1}
                onClick={onAddToCart}
                className="rounded-full bg-[#5C4033] hover:bg-[#4A3328] text-white h-10 px-5 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>أضف إلى السلة</span>
              </button>

              <button
                type="button"
                tabIndex={isVisible ? 0 : -1}
                onClick={onBuyNow}
                className="hidden md:inline-flex items-center justify-center gap-1.5 rounded-full bg-[#B87333] hover:bg-[#9A5F28] text-white h-10 px-5 text-xs font-bold transition-colors duration-150 cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>اشترِ الآن</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
