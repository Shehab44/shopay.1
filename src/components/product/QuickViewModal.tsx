"use client";

import { useState, useEffect, useMemo, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Minus,
  Package,
  Plus,
  ShoppingBag,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import ProductImage from "@/components/ui/ProductImage";
import { useCartStore } from "@/lib/store/cartStore";
import { useStoreSettings } from "@/components/providers/StoreSettingsProvider";
import { CURRENCY_SYMBOL, buildWhatsAppInquiryUrl } from "@/lib/constants";
import { parseProductSpecifications } from "@/lib/home-sections";

export interface QuickViewGalleryImage {
  id: string;
  url: string;
  type: string;
  sortOrder: number;
  displayOrder: number;
}

export interface QuickViewProductData {
  id: number;
  slug: string;
  matCode: string;
  nameAr: string;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  stockQuantity: number;
  allowOutOfStockOrder: boolean;
  description: string | null;
  specificationsJson: string | null;
  usageInstructions: string | null;
  mainImageUrl: string | null;
  images: QuickViewGalleryImage[];
  category: {
    id: number;
    nameAr: string;
    slug: string;
    codePrefix: string;
  } | null;
}

type QuickViewTabId = "description" | "specs" | "usage";

interface QuickViewModalProps {
  isOpen: boolean;
  isLoading: boolean;
  error: string | null;
  product: QuickViewProductData | null;
  onClose: () => void;
  onRetry?: () => void;
}

const emptySubscribe = () => () => {};

export default function QuickViewModal({
  isOpen,
  isLoading,
  error,
  product,
  onClose,
  onRetry,
}: QuickViewModalProps) {
  const router = useRouter();
  const addItem = useCartStore((state) => state.addItem);
  const { whatsappNumber } = useStoreSettings();

  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [entered, setEntered] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<QuickViewTabId>("description");
  const [quantity, setQuantity] = useState(1);

  // Reset per-product interactive state when a new product loads
  const productKey = product?.id ?? null;
  const [prevProductKey, setPrevProductKey] = useState<number | null>(productKey);
  if (productKey !== prevProductKey) {
    setPrevProductKey(productKey);
    setActiveImageIndex(0);
    setActiveTab("description");
    setQuantity(1);
  }

  // Trigger GPU Scale-Fade entry animation
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const rafId = requestAnimationFrame(() => {
      setEntered(true);
    });
    return () => {
      cancelAnimationFrame(rafId);
      setEntered(false);
    };
  }, [isOpen]);

  // Body scroll lock & Escape close
  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  const galleryUrls = useMemo(() => {
    if (!product) return [];
    const seen = new Set<string>();
    const list: string[] = [];

    const main = (product.mainImageUrl || "").trim();
    if (main) {
      seen.add(main);
      list.push(main);
    }

    for (const img of product.images || []) {
      const clean = (img.url || "").trim();
      if (clean && !seen.has(clean)) {
        seen.add(clean);
        list.push(clean);
      }
    }

    return list;
  }, [product]);

  const parsedSpecs = useMemo(() => {
    if (!product) return [];
    const custom = parseProductSpecifications(product.specificationsJson);
    if (custom.length > 0) return custom;

    const fallback: Array<{ label: string; value: string }> = [];
    if (product.category?.nameAr) {
      fallback.push({ label: "القسم", value: product.category.nameAr });
    }
    fallback.push({ label: "رمز الصنف (SKU)", value: product.sku });
    fallback.push({
      label: "حالة التوفر",
      value:
        product.stockQuantity > 0 || product.allowOutOfStockOrder
          ? "متوفر للطلب الفوري"
          : "نفدت الكمية حالياً",
    });
    return fallback;
  }, [product]);

  if (!isClient || !isOpen) return null;

  const isOutOfStock = Boolean(
    product && product.stockQuantity <= 0 && !product.allowOutOfStockOrder
  );
  const isLowStock = Boolean(
    product &&
      !product.allowOutOfStockOrder &&
      product.stockQuantity >= 1 &&
      product.stockQuantity <= 5
  );
  const maxOrderQty =
    product && !product.allowOutOfStockOrder && product.stockQuantity > 0
      ? product.stockQuantity
      : 99;

  const hasDiscount = Boolean(
    product &&
      product.compareAtPrice !== null &&
      product.compareAtPrice > product.price
  );
  const discountPct =
    product && hasDiscount && product.compareAtPrice
      ? Math.round(
          ((product.compareAtPrice - product.price) / product.compareAtPrice) *
            100
        )
      : 0;

  const safeImageIndex =
    galleryUrls.length > 0 ? Math.min(activeImageIndex, galleryUrls.length - 1) : 0;
  const currentImageUrl = galleryUrls[safeImageIndex] ?? null;

  const handlePrevImage = () => {
    if (galleryUrls.length <= 1) return;
    setActiveImageIndex((prev) =>
      prev <= 0 ? galleryUrls.length - 1 : prev - 1
    );
  };

  const handleNextImage = () => {
    if (galleryUrls.length <= 1) return;
    setActiveImageIndex((prev) =>
      prev >= galleryUrls.length - 1 ? 0 : prev + 1
    );
  };

  const commitAddToCart = (redirectToCheckout: boolean) => {
    if (!product || isOutOfStock) return;
    const res = addItem({
      productId: product.id,
      nameAr: product.nameAr,
      matCode: product.matCode,
      price: product.price,
      mainImageUrl: product.mainImageUrl || galleryUrls[0] || "",
      quantity,
      stockQuantity: product.stockQuantity,
      allowOutOfStockOrder: Boolean(product.allowOutOfStockOrder),
    });

    if (!res.ok) {
      toast.error(res.error || "تعذّر إضافة الصنف إلى السلة");
      return;
    }

    if (redirectToCheckout) {
      onClose();
      router.push("/checkout");
      return;
    }

    toast.success(
      quantity > 1
        ? `تمت إضافة ${quantity} قطع إلى السلة`
        : "تمت إضافة الصنف إلى السلة"
    );
  };

  const whatsappUrl = product
    ? buildWhatsAppInquiryUrl(product.nameAr, product.matCode, whatsappNumber)
    : "#";

  const modalNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={product ? `معاينة سريعة: ${product.nameAr}` : "معاينة سريعة للصنف"}
      dir="rtl"
      onClick={onClose}
      className={`fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-4 bg-[#5C4033]/45 backdrop-blur-[2px] transition-opacity duration-[240ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
        entered ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative max-w-4xl w-[94vw] max-h-[90vh] bg-white rounded-2xl shadow-2xl border border-[#E7E0D8]/80 overflow-hidden transition-[transform,opacity] duration-[240ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
          entered ? "scale-100 opacity-100" : "scale-[0.96] opacity-0"
        }`}
      >
        {/* Top-Left Circular Close Button (RTL) */}
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق المعاينة السريعة"
          className="absolute top-3.5 left-3.5 z-20 w-9 h-9 rounded-full bg-white/95 hover:bg-[#5C4033] text-[#5C4033] hover:text-white border border-[#E7E0D8] shadow-sm inline-flex items-center justify-center transition-colors duration-150 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {isLoading ? (
          /* Clean 2-Column Skeleton */
          <div className="grid grid-cols-1 md:grid-cols-12 animate-pulse">
            <div className="md:col-span-6 p-5 bg-[#FAF6F2]/60 border-b md:border-b-0 md:border-l border-[#E7E0D8]">
              <div className="flex flex-col-reverse md:flex-row gap-3">
                <div className="flex md:flex-col gap-2">
                  {[0, 1, 2].map((idx) => (
                    <div
                      key={idx}
                      className="w-14 h-14 md:w-16 md:h-16 rounded-xl bg-[#F3EFEA]"
                    />
                  ))}
                </div>
                <div className="flex-1 aspect-square rounded-xl bg-[#F3EFEA]" />
              </div>
            </div>
            <div className="md:col-span-6 p-6 space-y-4">
              <div className="h-5 w-28 rounded-full bg-[#F3EFEA]" />
              <div className="h-7 w-4/5 rounded-lg bg-[#F3EFEA]" />
              <div className="h-8 w-32 rounded-lg bg-[#F3EFEA]" />
              <div className="h-4 w-full rounded bg-[#F3EFEA]" />
              <div className="h-10 w-full rounded-full bg-[#F3EFEA]" />
              <div className="h-24 w-full rounded-xl bg-[#FAF6F2]" />
              <div className="flex gap-2.5 pt-2">
                <div className="h-11 w-28 rounded-full bg-[#F3EFEA]" />
                <div className="h-11 flex-1 rounded-full bg-[#F3EFEA]" />
              </div>
            </div>
          </div>
        ) : error || !product ? (
          /* Clean Error Fallback */
          <div className="p-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#FAF6F2] border border-[#E7E0D8] mx-auto flex items-center justify-center text-[#5C4033]/50">
              <Package className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-[#5C4033]">
              {error || "تعذّر العثور على بيانات هذا الصنف"}
            </p>
            <div className="flex items-center justify-center gap-2.5 pt-1">
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="px-5 py-2 rounded-full bg-[#5C4033] hover:bg-[#4A3328] text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  إعادة المحاولة
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-full border border-[#E7E0D8] bg-white hover:bg-[#FAF6F2] text-[#5C4033] text-xs font-bold transition-colors cursor-pointer"
              >
                إغلاق
              </button>
            </div>
          </div>
        ) : (
          /* Loaded Product Split Layout */
          <div className="grid grid-cols-1 md:grid-cols-12 max-h-[90vh]">
            {/* Right Column (md:col-span-6): Image Gallery */}
            <div className="md:col-span-6 p-4 sm:p-5 bg-[#FAF6F2]/50 border-b md:border-b-0 md:border-l border-[#E7E0D8] flex items-center">
              <div className="w-full flex flex-col-reverse md:flex-row gap-3">
                {/* Vertical Thumbnails on md+ / Horizontal on Mobile */}
                {galleryUrls.length > 1 && (
                  <div className="flex md:flex-col gap-2 overflow-x-auto md:overflow-y-auto md:w-16 md:max-h-[400px] shrink-0 no-scrollbar py-0.5">
                    {galleryUrls.map((url, idx) => {
                      const isActive = idx === safeImageIndex;
                      return (
                        <button
                          key={`${url}-${idx}`}
                          type="button"
                          onClick={() => setActiveImageIndex(idx)}
                          aria-label={`عرض الصورة ${idx + 1}`}
                          className={`relative w-14 h-14 md:w-16 md:h-16 rounded-xl bg-white overflow-hidden shrink-0 border transition-all duration-150 cursor-pointer ${
                            isActive
                              ? "ring-2 ring-[#B87333] border-transparent"
                              : "border-[#E7E0D8] opacity-75 hover:opacity-100"
                          }`}
                        >
                          <ProductImage
                            matCode={product.matCode}
                            databaseImageUrl={url}
                            alt={`${product.nameAr} — صورة ${idx + 1}`}
                            fill
                            sizes="64px"
                            className="object-contain p-1"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Main Square Frame */}
                <div className="relative flex-1 aspect-square rounded-xl bg-[#FAF6F2] border border-[#E7E0D8]/70 overflow-hidden flex items-center justify-center">
                  <ProductImage
                    matCode={product.matCode}
                    databaseImageUrl={currentImageUrl}
                    alt={product.nameAr}
                    fill
                    sizes="(max-width: 768px) 90vw, 440px"
                    className="object-contain p-4"
                    fallbackIcon={
                      <Package className="w-12 h-12 text-[#5C4033]/30" />
                    }
                  />

                  {/* Top-Right Status Pill */}
                  {isOutOfStock ? (
                    <span className="absolute top-3 right-3 z-10 bg-[#5C4033] text-white text-[11px] font-bold px-2.5 py-1 rounded-full">
                      نفدت الكمية
                    </span>
                  ) : hasDiscount && discountPct > 0 ? (
                    <span
                      dir="ltr"
                      className="absolute top-3 right-3 z-10 bg-[#B87333] text-white text-[11px] font-bold px-2.5 py-1 rounded-full"
                    >
                      -{discountPct}%
                    </span>
                  ) : null}

                  {/* Gallery Prev / Next Circular Arrows */}
                  {galleryUrls.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={handlePrevImage}
                        aria-label="الصورة السابقة"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/95 hover:bg-[#5C4033] text-[#5C4033] hover:text-white border border-[#E7E0D8] shadow-sm inline-flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={handleNextImage}
                        aria-label="الصورة التالية"
                        className="absolute left-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/95 hover:bg-[#5C4033] text-[#5C4033] hover:text-white border border-[#E7E0D8] shadow-sm inline-flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Left Column (md:col-span-6): Details & Actions */}
            <div className="md:col-span-6 p-5 sm:p-6 overflow-y-auto max-h-[52vh] md:max-h-[88vh] flex flex-col gap-3.5 text-right">
              {/* 1. Category Badge + Title */}
              <div className="space-y-1.5 pl-8">
                {product.category && (
                  <Link
                    href={`/category/${product.category.slug}`}
                    onClick={onClose}
                    className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F3EFEA] hover:bg-[#E7E0D8] text-[#5C4033] text-[11px] font-bold transition-colors"
                  >
                    {product.category.nameAr}
                  </Link>
                )}
                <h2 className="text-lg sm:text-xl font-bold text-[#5C4033] leading-snug">
                  {product.nameAr}
                </h2>
              </div>

              {/* 2. Price Row */}
              <div className="flex flex-wrap items-center gap-2.5 tabular-nums">
                <span
                  dir="ltr"
                  className={`text-2xl font-extrabold leading-none ${
                    hasDiscount ? "text-[#B87333]" : "text-[#5C4033]"
                  }`}
                >
                  {CURRENCY_SYMBOL}
                  {product.price.toFixed(2)}
                </span>

                {hasDiscount && product.compareAtPrice !== null && (
                  <>
                    <span
                      dir="ltr"
                      className="text-sm font-semibold text-[#5C4033]/45 line-through leading-none"
                    >
                      {CURRENCY_SYMBOL}
                      {product.compareAtPrice.toFixed(2)}
                    </span>
                    {discountPct > 0 && (
                      <span
                        dir="ltr"
                        className="bg-[#B87333] text-white text-[11px] font-bold px-2 py-0.5 rounded-full"
                      >
                        -{discountPct}%
                      </span>
                    )}
                  </>
                )}
              </div>

              {/* 3. Three Trust Badges */}
              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs text-[#5C4033]/80 font-medium">
                <span className="inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5 text-[#B87333]" />
                  <span>جودة مضمونة</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5 text-[#B87333]" />
                  <span>توصيل سريع في لبنان</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5 text-[#B87333]" />
                  <span>الدفع عند الاستلام</span>
                </span>
              </div>

              {/* 4. Live Stock Indicator */}
              <div className="flex items-center gap-2 text-xs font-bold">
                {isOutOfStock ? (
                  <>
                    <span className="w-2.5 h-2.5 rounded-full bg-[#5C4033] shrink-0" />
                    <span className="text-[#5C4033]">نفدت الكمية حالياً</span>
                  </>
                ) : isLowStock ? (
                  <>
                    <span className="w-2.5 h-2.5 rounded-full bg-[#B87333] shrink-0" />
                    <span className="text-[#B87333]">
                      متبقّي {product.stockQuantity} قطع فقط
                    </span>
                  </>
                ) : (
                  <>
                    <span className="w-2.5 h-2.5 rounded-full bg-[#2E7D32] shrink-0" />
                    <span className="text-[#2E7D32]">متوفر في المخزون</span>
                  </>
                )}
              </div>

              {/* 5. Three Pill Tabs */}
              <div className="space-y-3">
                <div
                  role="tablist"
                  aria-label="تفاصيل الصنف"
                  className="grid grid-cols-3 bg-[#F3EFEA] p-1 rounded-full gap-1"
                >
                  {(
                    [
                      { id: "description", label: "الوصف" },
                      { id: "specs", label: "المواصفات" },
                      { id: "usage", label: "طريقة الاستخدام" },
                    ] as const
                  ).map((tab) => {
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        role="tab"
                        type="button"
                        aria-selected={isActive}
                        onClick={() => setActiveTab(tab.id)}
                        className={`py-1.5 px-2.5 rounded-full text-xs font-bold transition-colors duration-150 cursor-pointer ${
                          isActive
                            ? "bg-[#5C4033] text-white shadow-xs"
                            : "text-[#5C4033]/80 hover:text-[#5C4033]"
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                {/* Tab Panel */}
                <div className="min-h-[88px] text-xs sm:text-[13px] text-[#5C4033]/85 leading-relaxed">
                  {activeTab === "description" && (
                    <p className="whitespace-pre-line">
                      {product.description?.trim() ||
                        `${product.nameAr} — منتج مختار بعناية من تشكيلة متجر النور بجودة عملية وسعر مناسب للاستخدام اليومي.`}
                    </p>
                  )}

                  {activeTab === "specs" && (
                    <div className="grid grid-cols-2 gap-2">
                      {parsedSpecs.map((spec, idx) => (
                        <div
                          key={`${spec.label}-${idx}`}
                          className="bg-[#FAF6F2] border border-[#E7E0D8]/70 rounded-xl p-2.5"
                        >
                          <div className="text-[11px] text-[#5C4033]/65 font-semibold">
                            {spec.label}
                          </div>
                          <div className="text-xs font-bold text-[#5C4033] mt-0.5 break-words">
                            {spec.value}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeTab === "usage" && (
                    <div className="space-y-2">
                      {product.usageInstructions?.trim() ? (
                        <p className="whitespace-pre-line">
                          {product.usageInstructions.trim()}
                        </p>
                      ) : (
                        <p>
                          يُحفظ في مكان جاف ونظيف ويُستخدم وفق الغرض المخصص له لضمان أفضل عمر افتراضي. لأي استفسار إضافي حول الاستخدام أو المقاسات، يسعدنا تواصلك مباشرة عبر{" "}
                          <a
                            href={whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-bold text-[#B87333] hover:underline"
                          >
                            واتساب متجر النور
                          </a>
                          .
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* 6. Quantity Stepper & Action Buttons */}
              <div className="pt-2 space-y-2.5 mt-auto">
                {isOutOfStock ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full h-11 rounded-full bg-[#FAF6F2] hover:bg-[#5C4033] text-[#5C4033] hover:text-white border border-[#E7E0D8] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-[#B87333]" />
                    <span>نفدت الكمية — استفسر عبر واتساب</span>
                  </a>
                ) : (
                  <>
                    <div className="flex items-center gap-2.5">
                      {/* Pill Stepper */}
                      <div className="h-11 rounded-full bg-[#F3EFEA] px-1.5 inline-flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setQuantity((q) => Math.max(1, q - 1))
                          }
                          disabled={quantity <= 1}
                          aria-label="تقليل الكمية"
                          className="w-8 h-8 rounded-full hover:bg-white text-[#5C4033] disabled:opacity-40 inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-7 text-center text-sm font-extrabold text-[#5C4033] tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setQuantity((q) => Math.min(maxOrderQty, q + 1))
                          }
                          disabled={quantity >= maxOrderQty}
                          aria-label="زيادة الكمية"
                          className="w-8 h-8 rounded-full hover:bg-white text-[#5C4033] disabled:opacity-40 inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Add to Cart */}
                      <button
                        type="button"
                        onClick={() => commitAddToCart(false)}
                        className="flex-1 h-11 rounded-full bg-[#5C4033] hover:bg-[#4A3328] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <ShoppingBag className="w-4 h-4" />
                        <span>أضف إلى السلة</span>
                      </button>
                    </div>

                    {/* Buy Now */}
                    <button
                      type="button"
                      onClick={() => commitAddToCart(true)}
                      className="w-full h-11 rounded-full bg-[#B87333] hover:bg-[#9A5F28] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Zap className="w-4 h-4" />
                      <span>اشترِ الآن</span>
                    </button>
                  </>
                )}
              </div>

              {/* 7. Full Details Link */}
              <div className="pt-2 border-t border-[#E7E0D8]/80 text-center">
                <Link
                  href={`/product/${product.slug}`}
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5C4033] hover:text-[#B87333] transition-colors"
                >
                  <span>عرض التفاصيل الكاملة للصنف</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(modalNode, document.body);
}
