"use client";

import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Minus,
  Plus,
  Share2,
  ChevronLeft,
  ChevronRight,
  ShoppingBag,
  CheckCircle2,
  AlertCircle,
  Truck,
  Tag,
  Sparkles,
  Sun,
  ZoomIn,
  ZoomOut,
  X,
  RotateCcw,
} from "lucide-react";
import { useCartStore } from "@/lib/store/cartStore";
import { toast } from "sonner";
import type { Prisma } from "@prisma/client";
import ProductImage from "@/components/ui/ProductImage";
import { CURRENCY_SYMBOL, buildWhatsAppInquiryUrl } from "@/lib/constants";
import { buildWhatsAppUrl } from "@/lib/social-links";
import { useStoreSettings } from "@/components/providers/StoreSettingsProvider";
import { WhatsAppIcon } from "@/components/layout/SocialIcons";

type ProductWithDetails = Prisma.ProductGetPayload<{
  include: {
    category: true;
    images: true;
  };
}>;

type GalleryImageType = "STUDIO_WHITE" | "LIFESTYLE";

interface GalleryImageItem {
  url: string;
  type: GalleryImageType;
  sortOrder: number;
  isMain: boolean;
}

export default function ProductClient({
  product,
}: {
  product: ProductWithDetails;
}) {
  const router = useRouter();
  const addItem = useCartStore((state) => state.addItem);
  const { whatsappNumber } = useStoreSettings();
  const [quantity, setQuantity] = useState(1);

  // Combine product.images (sorted by sortOrder) + mainImageUrl (deduplicated)
  const galleryImages = useMemo<GalleryImageItem[]>(() => {
    const mainUrl = (product.mainImageUrl || "").trim();
    const seen = new Set<string>();
    const items: GalleryImageItem[] = [];

    if (product.images && product.images.length > 0) {
      const sorted = [...product.images].sort((a, b) => {
        const orderDiff = (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
        if (orderDiff !== 0) return orderDiff;
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      });

      for (const img of sorted) {
        const clean = (img.url || "").trim();
        if (clean && !seen.has(clean)) {
          seen.add(clean);
          items.push({
            url: clean,
            type: img.type === "LIFESTYLE" ? "LIFESTYLE" : "STUDIO_WHITE",
            sortOrder: img.sortOrder ?? 0,
            isMain: clean === mainUrl,
          });
        }
      }
    }

    // Legacy fallback: include mainImageUrl if not already in ProductImage records
    if (mainUrl && !seen.has(mainUrl)) {
      items.unshift({
        url: mainUrl,
        type: "STUDIO_WHITE",
        sortOrder: -1,
        isMain: true,
      });
    }

    return items;
  }, [product.mainImageUrl, product.images]);

  const defaultImageIndex = useMemo(() => {
    const mainUrl = (product.mainImageUrl || "").trim();
    if (!mainUrl) return 0;
    const idx = galleryImages.findIndex((item) => item.url === mainUrl);
    return idx >= 0 ? idx : 0;
  }, [galleryImages, product.mainImageUrl]);

  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(
    null
  );
  const activeImageIndex =
    selectedImageIndex !== null && selectedImageIndex < galleryImages.length
      ? selectedImageIndex
      : defaultImageIndex;
  const activeImage = galleryImages[activeImageIndex] || null;
  const activeImageUrl = activeImage?.url || null;
  const hasMultipleImages = galleryImages.length > 1;

  // Desktop Hover Zoom / Pan state
  const [isHoverZooming, setIsHoverZooming] = useState(false);
  const [hoverZoomOrigin, setHoverZoomOrigin] = useState<{ x: number; y: number }>({
    x: 50,
    y: 50,
  });

  // Fullscreen Lightbox state (Pinch-to-Zoom, Pan, Swipe, Prev/Next, Escape)
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [lightboxScale, setLightboxScale] = useState(1);
  const [lightboxOffset, setLightboxOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const pinchStartDistanceRef = useRef<number | null>(null);
  const pinchStartScaleRef = useRef<number>(1);
  const panStartRef = useRef<{
    clientX: number;
    clientY: number;
    offsetX: number;
    offsetY: number;
  } | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  const resetLightboxTransform = useCallback(() => {
    setLightboxScale(1);
    setLightboxOffset({ x: 0, y: 0 });
  }, []);

  const handlePrevImage = useCallback(() => {
    if (!hasMultipleImages) return;
    resetLightboxTransform();
    setSelectedImageIndex(
      (activeImageIndex - 1 + galleryImages.length) % galleryImages.length
    );
  }, [hasMultipleImages, resetLightboxTransform, activeImageIndex, galleryImages.length]);

  const handleNextImage = useCallback(() => {
    if (!hasMultipleImages) return;
    resetLightboxTransform();
    setSelectedImageIndex((activeImageIndex + 1) % galleryImages.length);
  }, [hasMultipleImages, resetLightboxTransform, activeImageIndex, galleryImages.length]);

  const openLightbox = () => {
    if (!activeImageUrl) return;
    setIsHoverZooming(false);
    resetLightboxTransform();
    setIsLightboxOpen(true);
  };

  const closeLightbox = useCallback(() => {
    setIsLightboxOpen(false);
    resetLightboxTransform();
  }, [resetLightboxTransform]);

  useEffect(() => {
    if (!isLightboxOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeLightbox();
      } else if (e.key === "ArrowLeft") {
        handleNextImage();
      } else if (e.key === "ArrowRight") {
        handlePrevImage();
      } else if (e.key === "+" || e.key === "=") {
        setLightboxScale((s) => Math.min(3.5, Number((s + 0.5).toFixed(2))));
      } else if (e.key === "-") {
        setLightboxScale((s) => {
          const next = Math.max(1, Number((s - 0.5).toFixed(2)));
          if (next === 1) setLightboxOffset({ x: 0, y: 0 });
          return next;
        });
      } else if (e.key === "0") {
        resetLightboxTransform();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isLightboxOpen, closeLightbox, handleNextImage, handlePrevImage, resetLightboxTransform]);

  const handleDesktopZoomMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || !activeImageUrl) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
    setHoverZoomOrigin({ x, y });
    if (!isHoverZooming) setIsHoverZooming(true);
  };

  const handleLightboxTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartDistanceRef.current = Math.hypot(dx, dy);
      pinchStartScaleRef.current = lightboxScale;
      swipeStartRef.current = null;
      panStartRef.current = null;
    } else if (e.touches.length === 1) {
      const t = e.touches[0];
      if (lightboxScale > 1) {
        panStartRef.current = {
          clientX: t.clientX,
          clientY: t.clientY,
          offsetX: lightboxOffset.x,
          offsetY: lightboxOffset.y,
        };
        swipeStartRef.current = null;
      } else {
        swipeStartRef.current = { x: t.clientX, y: t.clientY };
        panStartRef.current = null;
      }
    }
  };

  const handleLightboxTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStartDistanceRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const nextScale = Math.min(
        3.5,
        Math.max(1, pinchStartScaleRef.current * (dist / pinchStartDistanceRef.current))
      );
      setLightboxScale(Number(nextScale.toFixed(2)));
      if (nextScale <= 1.02) {
        setLightboxOffset({ x: 0, y: 0 });
      }
    } else if (e.touches.length === 1 && panStartRef.current && lightboxScale > 1) {
      const t = e.touches[0];
      const maxShift = (lightboxScale - 1) * 180;
      const nextX = Math.min(
        maxShift,
        Math.max(-maxShift, panStartRef.current.offsetX + (t.clientX - panStartRef.current.clientX))
      );
      const nextY = Math.min(
        maxShift,
        Math.max(-maxShift, panStartRef.current.offsetY + (t.clientY - panStartRef.current.clientY))
      );
      setLightboxOffset({ x: nextX, y: nextY });
    }
  };

  const handleLightboxTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length < 2) {
      pinchStartDistanceRef.current = null;
    }
    if (e.touches.length === 0) {
      panStartRef.current = null;
      if (swipeStartRef.current && lightboxScale <= 1.05 && hasMultipleImages) {
        const endTouch = e.changedTouches[0];
        if (endTouch) {
          const dx = endTouch.clientX - swipeStartRef.current.x;
          const dy = endTouch.clientY - swipeStartRef.current.y;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
            if (dx > 0) handlePrevImage();
            else handleNextImage();
          }
        }
      }
      swipeStartRef.current = null;
    }
  };

  const isOutOfStock =
    product.stockQuantity <= 0 && !product.allowOutOfStockOrder;
  const maxOrderable = product.allowOutOfStockOrder
    ? undefined
    : product.stockQuantity;

  const hasDiscount =
    product.compareAtPrice !== null &&
    product.compareAtPrice !== undefined &&
    product.compareAtPrice > product.price;
  const discountPercent = hasDiscount
    ? Math.round(
        ((Number(product.compareAtPrice) - product.price) /
          Number(product.compareAtPrice)) *
          100
      )
    : 0;

  const whatsappInquiryUrl = buildWhatsAppInquiryUrl(
    product.nameAr,
    product.matCode,
    whatsappNumber
  );

  const whatsappOrderUrl = buildWhatsAppUrl(
    whatsappNumber,
    `مرحباً، أرغب بطلب المنتج التالي من ALNOOR STORE:\nالمنتج: ${product.nameAr}\nرمز المادة: ${product.matCode}\nالكمية: ${quantity}\nالسعر: ${CURRENCY_SYMBOL}${(product.price * quantity).toFixed(2)}`
  );

  const handleAddToCart = (): boolean => {
    const res = addItem({
      productId: product.id,
      nameAr: product.nameAr,
      matCode: product.matCode,
      price: product.price,
      mainImageUrl: activeImageUrl || product.mainImageUrl || "",
      quantity,
      stockQuantity: product.stockQuantity,
      allowOutOfStockOrder: Boolean(product.allowOutOfStockOrder),
    });
    if (!res.ok) {
      toast.error(res.error || "تعذر إضافة المنتج إلى السلة");
      return false;
    }
    toast.success("تم إضافة المنتج إلى السلة بنجاح");
    return true;
  };

  const handleIncreaseQty = () => {
    if (maxOrderable !== undefined && quantity >= maxOrderable) {
      toast.error(`الحد الأقصى المتاح في المخزون هو ${maxOrderable} قطعة`);
      return;
    }
    setQuantity((prev) => prev + 1);
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: product.nameAr,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        toast.success("تم نسخ رابط المنتج");
      }
    } catch {
      // Ignore cancellation
    }
  };

  const specs = [
    {
      label: "حالة التوفر",
      value: isOutOfStock
        ? "غير متوفر حالياً"
        : product.stockQuantity > 0
        ? "متوفر في المخزون"
        : "متوفر للطلب",
      highlight: !isOutOfStock,
    },
    { label: "رمز المادة", value: product.matCode, mono: true },
    {
      label: "القسم",
      value: product.category?.nameAr || "قسم عام",
      href: `/category/${product.category?.codePrefix || "all"}`,
    },
    ...(product.subCategoryLabel
      ? [{ label: "التصنيف الفرعي", value: product.subCategoryLabel }]
      : []),
    ...(product.unit ? [{ label: "الوحدة", value: product.unit }] : []),
  ];

  return (
    <div className="min-h-screen py-6 sm:py-8 md:py-10 w-full overflow-x-clip">
      <div className="container mx-auto px-4 max-w-6xl">
        {/* Clean Breadcrumb */}
        <nav
          aria-label="مسار التنقل"
          className="text-xs sm:text-sm text-[#57534E] mb-5 sm:mb-6 flex flex-wrap items-center gap-1.5"
        >
          <Link
            href="/"
            className="hover:text-[#5C4033] font-semibold transition-colors"
          >
            الرئيسية
          </Link>
          <ChevronLeft className="w-3.5 h-3.5 text-stone-300 shrink-0" />
          <Link
            href={`/category/${product.category?.codePrefix || "all"}`}
            className="hover:text-[#5C4033] font-semibold transition-colors"
          >
            {product.category?.nameAr || "جميع المنتجات"}
          </Link>
          <ChevronLeft className="w-3.5 h-3.5 text-stone-300 shrink-0" />
          <span className="text-[#1C1917] font-bold line-clamp-1">
            {product.nameAr}
          </span>
        </nav>

        {/* Main 2-Column Product Showcase */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          {/* 1:1 Square Product Gallery (Right in RTL) */}
          <div className="lg:col-span-6 space-y-3.5">
            <div
              onPointerMove={handleDesktopZoomMove}
              onPointerLeave={() => setIsHoverZooming(false)}
              onClick={openLightbox}
              role={activeImageUrl ? "button" : undefined}
              tabIndex={activeImageUrl ? 0 : undefined}
              aria-label={activeImageUrl ? "فتح الصورة بملء الشاشة والتكبير" : undefined}
              onKeyDown={(e) => {
                if (activeImageUrl && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  openLightbox();
                }
              }}
              className={`relative aspect-square w-full bg-[#F7F3EF] rounded-2xl border border-stone-200/80 overflow-hidden flex items-center justify-center shadow-[0_4px_20px_rgba(28,25,23,0.04)] ${
                activeImageUrl ? "cursor-zoom-in" : ""
              }`}
            >
              {isOutOfStock ? (
                <span className="absolute top-4 right-4 z-20 bg-[#1C1917] text-white text-xs font-bold px-3.5 py-1.5 rounded-full border border-[#B87333]/50">
                  نفد من المخزون
                </span>
              ) : hasDiscount && discountPercent > 0 ? (
                <span
                  dir="ltr"
                  className="absolute top-4 right-4 z-20 bg-[#B87333] text-white text-xs font-extrabold px-3 py-1 rounded-full shadow-xs"
                >
                  -{discountPercent}%
                </span>
              ) : null}

              {/* Subtle Image Type Badge — shown ONLY when product has > 1 image */}
              {hasMultipleImages && activeImage && (
                <span
                  className={`absolute top-4 left-4 z-20 inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full backdrop-blur-sm shadow-xs border pointer-events-none ${
                    activeImage.type === "LIFESTYLE"
                      ? "bg-[#5C4033]/90 text-[#FAF6F2] border-[#B87333]/40"
                      : "bg-white/90 text-[#5C4033] border-stone-200/90"
                  }`}
                >
                  {activeImage.type === "LIFESTYLE" ? (
                    <>
                      <Sun className="w-3 h-3 text-[#E5B887]" />
                      <span>في الاستخدام</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3 h-3 text-[#B87333]" />
                      <span>صورة استوديو</span>
                    </>
                  )}
                </span>
              )}

              <div
                className="relative w-full h-full transition-transform duration-150 ease-out will-change-transform"
                style={
                  isHoverZooming && activeImageUrl
                    ? {
                        transformOrigin: `${hoverZoomOrigin.x}% ${hoverZoomOrigin.y}%`,
                        transform: "scale(1.85)",
                      }
                    : undefined
                }
              >
                <ProductImage
                  matCode={product.matCode}
                  databaseImageUrl={activeImageUrl}
                  alt={product.nameAr}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className={`object-contain ${
                    activeImage?.type === "LIFESTYLE" ? "p-2 sm:p-4" : "p-5 sm:p-8"
                  } ${isOutOfStock ? "opacity-75" : ""}`}
                />
              </div>

              {/* Subtle Click-to-Zoom Hint */}
              {activeImageUrl && (
                <span className="pointer-events-none absolute bottom-3 right-3 z-20 inline-flex items-center gap-1 bg-white/85 backdrop-blur-xs text-[#5C4033] border border-stone-200/80 text-[11px] font-bold px-2.5 py-1 rounded-full shadow-2xs">
                  <ZoomIn className="w-3.5 h-3.5 text-[#B87333]" />
                  <span className="hidden sm:inline">تكبير</span>
                </span>
              )}

              {/* Gallery Prev / Next Controls & Slide Counter */}
              {hasMultipleImages && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePrevImage();
                    }}
                    aria-label="الصورة السابقة"
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/85 hover:bg-white text-[#5C4033] border border-stone-200/80 shadow-xs flex items-center justify-center transition-all cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleNextImage();
                    }}
                    aria-label="الصورة التالية"
                    className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/85 hover:bg-white text-[#5C4033] border border-stone-200/80 shadow-xs flex items-center justify-center transition-all cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  <span
                    dir="ltr"
                    className="pointer-events-none absolute bottom-3 left-3 z-20 bg-[#1C1917]/70 backdrop-blur-xs text-white text-[11px] font-semibold font-mono tabular-nums px-2.5 py-0.5 rounded-full"
                  >
                    {activeImageIndex + 1} / {galleryImages.length}
                  </span>
                </>
              )}
            </div>

            {/* Thumbnail Switcher (Studio & Lifestyle Gallery Photos) */}
            {hasMultipleImages && (
              <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
                {galleryImages.map((item, idx) => {
                  const isActive = idx === activeImageIndex;
                  const typeLabel =
                    item.type === "LIFESTYLE" ? "في الاستخدام" : "استوديو";
                  return (
                    <button
                      key={`${item.url}-${idx}`}
                      type="button"
                      onClick={() => setSelectedImageIndex(idx)}
                      aria-label={`عرض الصورة ${idx + 1} — ${typeLabel}`}
                      title={typeLabel}
                      className={`relative w-16 h-16 sm:w-20 sm:h-20 aspect-square shrink-0 rounded-xl bg-[#F7F3EF] overflow-hidden border-2 transition-all cursor-pointer ${
                        isActive
                          ? "border-[#B87333] shadow-xs"
                          : "border-stone-200/80 opacity-75 hover:opacity-100 hover:border-[#5C4033]/50"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.url}
                        alt={`${product.nameAr} - ${idx + 1}`}
                        className="w-full h-full object-contain p-1.5"
                      />
                      <span
                        className={`absolute bottom-1 inset-x-1 text-[9px] font-bold text-center leading-tight py-0.5 rounded-md truncate ${
                          item.type === "LIFESTYLE"
                            ? "bg-[#5C4033]/85 text-[#FAF6F2]"
                            : "bg-white/90 text-[#5C4033]"
                        }`}
                      >
                        {typeLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Product Information, Pricing, CTAs & Specs (Left in RTL) */}
          <div className="lg:col-span-6 space-y-5">
            <div className="rounded-2xl bg-white border border-stone-200/80 p-5 sm:p-7 shadow-[0_2px_12px_rgba(28,25,23,0.03)] space-y-5">
              {/* Category & Share Row */}
              <div className="flex items-center justify-between gap-2">
                <Link
                  href={`/category/${product.category?.codePrefix || "all"}`}
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#B87333] bg-[#FAF6F2] border border-stone-200/80 px-3 py-1 rounded-full hover:border-[#B87333] transition-colors"
                >
                  <Tag className="w-3 h-3" />
                  <span>{product.category?.nameAr || "جميع المنتجات"}</span>
                </Link>

                <button
                  type="button"
                  onClick={handleShare}
                  aria-label="مشاركة المنتج"
                  title="مشاركة المنتج"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#57534E] hover:text-[#5C4033] px-2.5 py-1.5 rounded-full hover:bg-[#FAF6F2] transition-colors cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span className="hidden sm:inline">مشاركة</span>
                </button>
              </div>

              {/* Title & Code */}
              <div>
                <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-[#1C1917] leading-snug mb-2">
                  {product.nameAr}
                </h1>
                <div className="text-xs text-stone-400 font-mono tabular-nums">
                  رمز المادة: {product.matCode}
                </div>
              </div>

              {/* Prominent Price Block */}
              <div className="p-4 rounded-xl bg-[#FAF6F2] border border-stone-200/80 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-baseline gap-2.5 tabular-nums">
                  <span className="text-3xl sm:text-4xl font-extrabold text-[#5C4033] leading-none">
                    {product.price.toFixed(2)}
                    <span className="text-lg font-bold text-[#57534E] mr-1">
                      {CURRENCY_SYMBOL}
                    </span>
                  </span>

                  {hasDiscount && (
                    <>
                      <span className="text-base sm:text-lg font-semibold text-stone-400 line-through">
                        {Number(product.compareAtPrice).toFixed(2)}{" "}
                        {CURRENCY_SYMBOL}
                      </span>
                      {discountPercent > 0 && (
                        <span
                          dir="ltr"
                          className="text-xs font-extrabold text-white bg-[#B87333] px-2.5 py-0.5 rounded-full"
                        >
                          -{discountPercent}%
                        </span>
                      )}
                    </>
                  )}
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full ${
                    isOutOfStock
                      ? "bg-[#1C1917] text-white"
                      : "bg-white text-emerald-700 border border-emerald-200"
                  }`}
                >
                  {isOutOfStock ? (
                    <AlertCircle className="w-3.5 h-3.5 text-[#B87333]" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  <span>{isOutOfStock ? "نفد من المخزون" : "متوفر الآن"}</span>
                </span>
              </div>

              {/* Purchase / Inquiry Actions */}
              {isOutOfStock ? (
                <div className="space-y-3 pt-1">
                  <div className="p-4 rounded-xl bg-[#FAF6F2] border border-[#B87333]/30 text-xs sm:text-sm text-[#57534E] leading-relaxed">
                    هذا المنتج غير متوفر للطلب المباشر حالياً. يمكنك التواصل معنا عبر واتساب للاستفسار عن موعد توفره أو البدائل المشابهة.
                  </div>

                  <a
                    href={whatsappInquiryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="alnoor-btn-primary w-full h-12 px-5 text-sm"
                  >
                    <WhatsAppIcon className="w-5 h-5 text-[#E5B887]" />
                    <span>استفسر عن التوفر عبر واتساب</span>
                  </a>
                </div>
              ) : (
                <div className="space-y-3.5 pt-1">
                  {/* Quantity Selector */}
                  <div className="flex items-center gap-3">
                    <span className="text-xs sm:text-sm font-bold text-[#1C1917]">
                      الكمية:
                    </span>
                    <div className="inline-flex items-center rounded-xl bg-[#F7F3EF] border border-stone-200/80 h-11 w-32 overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        aria-label="تقليل الكمية"
                        className="w-10 h-full flex items-center justify-center text-[#5C4033] hover:bg-white transition-colors cursor-pointer"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <div className="flex-1 text-center font-extrabold text-sm text-[#1C1917] tabular-nums">
                        {quantity}
                      </div>
                      <button
                        type="button"
                        onClick={handleIncreaseQty}
                        aria-label="زيادة الكمية"
                        className="w-10 h-full flex items-center justify-center text-[#5C4033] hover:bg-white transition-colors cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Paired Primary CTAs: Add to Cart (#5C4033) + Order via WhatsApp */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={handleAddToCart}
                      className="alnoor-btn-primary w-full h-12 px-5 text-sm"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span>أضف إلى السلة</span>
                    </button>

                    <a
                      href={whatsappOrderUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="alnoor-btn-secondary w-full h-12 px-5 text-sm"
                    >
                      <WhatsAppIcon className="w-4 h-4 text-[#B87333]" />
                      <span>اطلب عبر واتساب</span>
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (handleAddToCart()) {
                        router.push("/checkout");
                      }
                    }}
                    className="w-full h-11 rounded-xl bg-[#FAF6F2] hover:bg-[#F7F3EF] text-[#5C4033] border border-stone-200/80 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
                  >
                    إتمام الشراء المباشر الآن
                  </button>
                </div>
              )}

              {/* Subtle Shipping Note */}
              <div className="pt-4 border-t border-stone-100 flex items-center gap-2 text-xs text-[#57534E]">
                <Truck className="w-4 h-4 text-[#B87333] shrink-0" />
                <span>توصيل سريع إلى كافة المناطق اللبنانية • أسعار منافسة وتشكيلة متجددة</span>
              </div>
            </div>

            {/* Clean Specifications & Availability Table */}
            <div className="rounded-2xl bg-[#FAF6F2] border border-stone-200/80 p-5 sm:p-6">
              <h2 className="text-sm sm:text-base font-extrabold text-[#1C1917] mb-3.5 pb-2.5 border-b border-stone-200/80">
                المواصفات وحالة التوفر
              </h2>
              <dl className="divide-y divide-stone-200/70 text-xs sm:text-sm">
                {specs.map((row) => (
                  <div
                    key={row.label}
                    className="py-2.5 flex items-center justify-between gap-4"
                  >
                    <dt className="text-[#57534E] font-semibold">{row.label}</dt>
                    <dd
                      className={`font-bold text-left ${
                        row.mono ? "font-mono tabular-nums text-[#1C1917]" : ""
                      } ${
                        row.highlight
                          ? "text-emerald-700"
                          : "text-[#1C1917]"
                      }`}
                    >
                      {row.href ? (
                        <Link
                          href={row.href}
                          className="text-[#5C4033] hover:text-[#B87333] hover:underline"
                        >
                          {row.value}
                        </Link>
                      ) : (
                        row.value
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Product Description Card */}
            <div className="rounded-2xl bg-white border border-stone-200/80 p-5 sm:p-6 shadow-[0_2px_12px_rgba(28,25,23,0.03)]">
              <h2 className="text-sm sm:text-base font-extrabold text-[#1C1917] mb-3 pb-2.5 border-b border-stone-100">
                وصف المنتج
              </h2>
              <div className="text-xs sm:text-sm text-[#57534E] leading-relaxed whitespace-pre-wrap">
                {product.description?.trim() ||
                  "منتج أصلي متوفر لدى ALNOOR STORE — للتفاصيل الإضافية أو الاستفسارات يمكنكم التواصل معنا مباشرة عبر واتساب."}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Lightbox with Pinch-to-Zoom, Pan, Swipe, Prev/Next & Escape */}
      {isLightboxOpen && activeImageUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`معاينة صور ${product.nameAr}`}
          className="fixed inset-0 z-[120] bg-[#1C1917]/95 backdrop-blur-sm flex flex-col select-none"
          onClick={closeLightbox}
        >
          {/* Top Toolbar */}
          <div
            className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/10 text-white shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-xs sm:text-sm font-bold truncate max-w-[200px] sm:max-w-md">
                {product.nameAr}
              </span>
              {hasMultipleImages && (
                <span
                  dir="ltr"
                  className="text-[11px] font-mono tabular-nums bg-white/10 border border-white/15 px-2.5 py-0.5 rounded-full shrink-0"
                >
                  {activeImageIndex + 1} / {galleryImages.length}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setLightboxScale((s) => {
                    const next = Math.max(1, Number((s - 0.5).toFixed(2)));
                    if (next === 1) setLightboxOffset({ x: 0, y: 0 });
                    return next;
                  })
                }
                disabled={lightboxScale <= 1}
                aria-label="تصغير"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-40 flex items-center justify-center transition-colors cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span
                dir="ltr"
                className="text-xs font-mono tabular-nums min-w-[44px] text-center"
              >
                {Math.round(lightboxScale * 100)}%
              </span>
              <button
                type="button"
                onClick={() =>
                  setLightboxScale((s) => Math.min(3.5, Number((s + 0.5).toFixed(2))))
                }
                disabled={lightboxScale >= 3.5}
                aria-label="تكبير"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-40 flex items-center justify-center transition-colors cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              {lightboxScale > 1 && (
                <button
                  type="button"
                  onClick={resetLightboxTransform}
                  aria-label="إعادة ضبط التكبير"
                  className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={closeLightbox}
                aria-label="إغلاق المعاينة"
                className="w-9 h-9 rounded-full bg-[#B87333] hover:bg-[#9A5F28] text-white flex items-center justify-center transition-colors mr-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Interactive Stage (Pinch-to-Zoom + Pan + Swipe) */}
          <div
            className="relative flex-1 flex items-center justify-center overflow-hidden touch-none px-4 py-6"
            onClick={(e) => e.stopPropagation()}
            onTouchStart={handleLightboxTouchStart}
            onTouchMove={handleLightboxTouchMove}
            onTouchEnd={handleLightboxTouchEnd}
            onDoubleClick={() => {
              if (lightboxScale > 1) resetLightboxTransform();
              else setLightboxScale(2);
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeImageUrl}
              alt={product.nameAr}
              draggable={false}
              className="max-h-[78vh] max-w-[92vw] object-contain rounded-xl bg-white/95 p-2 shadow-2xl transition-transform duration-150 ease-out"
              style={{
                transform: `translate3d(${lightboxOffset.x}px, ${lightboxOffset.y}px, 0) scale(${lightboxScale})`,
              }}
            />

            {hasMultipleImages && (
              <>
                <button
                  type="button"
                  onClick={handlePrevImage}
                  aria-label="الصورة السابقة"
                  className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/20 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
                </button>
                <button
                  type="button"
                  onClick={handleNextImage}
                  aria-label="الصورة التالية"
                  className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/20 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
                </button>
              </>
            )}
          </div>

          {/* Lightbox Bottom Thumbnails */}
          {hasMultipleImages && (
            <div
              className="flex items-center justify-center gap-2 px-4 py-3 border-t border-white/10 overflow-x-auto no-scrollbar shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              {galleryImages.map((item, idx) => {
                const isActive = idx === activeImageIndex;
                return (
                  <button
                    key={`lb-${item.url}-${idx}`}
                    type="button"
                    onClick={() => {
                      resetLightboxTransform();
                      setSelectedImageIndex(idx);
                    }}
                    aria-label={`عرض الصورة ${idx + 1}`}
                    className={`w-14 h-14 rounded-lg bg-white/95 overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                      isActive
                        ? "border-[#B87333] scale-105"
                        : "border-transparent opacity-60 hover:opacity-100"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.url}
                      alt={`${product.nameAr} - ${idx + 1}`}
                      className="w-full h-full object-contain p-1"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
