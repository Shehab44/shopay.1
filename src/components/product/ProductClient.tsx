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
  Truck,
  Tag,
  Sparkles,
  Sun,
  ZoomIn,
  ZoomOut,
  X,
  RotateCcw,
  Copy,
  Store,
  MapPin,
  Zap,
  Gift,
} from "lucide-react";
import { useCartStore } from "@/lib/store/cartStore";
import { toast } from "sonner";
import ProductImage from "@/components/ui/ProductImage";
import { CURRENCY_SYMBOL, buildWhatsAppInquiryUrl } from "@/lib/constants";
import { buildWhatsAppUrl } from "@/lib/social-links";
import { useStoreSettings } from "@/components/providers/StoreSettingsProvider";
import { WhatsAppIcon } from "@/components/layout/SocialIcons";
import ProductInfoTabs from "./ProductInfoTabs";
import StickyProductBar from "./StickyProductBar";
import ProductComparisonTable, {
  type ComparisonProductItem,
} from "./ProductComparisonTable";
import ProductTrustColumns from "./ProductTrustColumns";
import SocialGallerySection, {
  type SocialGalleryPost,
} from "./SocialGallerySection";

export interface ProductPageData {
  id: number;
  slug: string;
  matCode: string;
  sku: string;
  nameAr: string;
  subCategoryLabel: string | null;
  description: string | null;
  specificationsJson: string | null;
  usageInstructions: string | null;
  mainImageUrl: string | null;
  price: number;
  compareAtPrice: number | null;
  unit: string | null;
  stockQuantity: number;
  allowOutOfStockOrder: boolean;
  category: {
    id: number;
    codePrefix: string;
    nameAr: string;
    parent: {
      id: number;
      codePrefix: string;
      nameAr: string;
    } | null;
  } | null;
  images: Array<{
    id: string;
    url: string;
    type: string;
    sortOrder: number;
    displayOrder: number;
    createdAt: string;
  }>;
}

type GalleryImageType = "STUDIO_WHITE" | "LIFESTYLE";

interface GalleryImageItem {
  url: string;
  type: GalleryImageType;
  sortOrder: number;
  isMain: boolean;
}

export default function ProductClient({
  product,
  similarProducts = [],
  socialPosts = [],
}: {
  product: ProductPageData;
  similarProducts?: ComparisonProductItem[];
  socialPosts?: SocialGalleryPost[];
}) {
  const router = useRouter();
  const addItem = useCartStore((state) => state.addItem);
  const { whatsappNumber, storeAddress, defaultShippingFee } =
    useStoreSettings();

  const [quantity, setQuantity] = useState(1);
  const [showOfferBanner, setShowOfferBanner] = useState(true);
  const ctaRef = useRef<HTMLDivElement>(null);

  // Deduplicated sorted gallery images
  const galleryImages = useMemo<GalleryImageItem[]>(() => {
    const mainUrl = (product.mainImageUrl || "").trim();
    const seen = new Set<string>();
    const items: GalleryImageItem[] = [];

    if (product.images && product.images.length > 0) {
      const sorted = [...product.images].sort((a, b) => {
        const displayDiff = (a.displayOrder ?? 0) - (b.displayOrder ?? 0);
        if (displayDiff !== 0) return displayDiff;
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

  // Fullscreen Lightbox state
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
  const isLowStock =
    !product.allowOutOfStockOrder &&
    product.stockQuantity >= 1 &&
    product.stockQuantity <= 10;
  const lowStockPercent = isLowStock
    ? Math.max(12, Math.min(100, product.stockQuantity * 10))
    : 100;

  const maxOrderable = product.allowOutOfStockOrder
    ? undefined
    : product.stockQuantity;

  const hasDiscount =
    product.compareAtPrice !== null &&
    product.compareAtPrice !== undefined &&
    product.compareAtPrice > product.price;
  const discountPercent =
    hasDiscount && product.compareAtPrice
      ? Math.round(
          ((product.compareAtPrice - product.price) / product.compareAtPrice) *
            100
        )
      : 0;
  const discountSaved =
    hasDiscount && product.compareAtPrice
      ? Math.max(0, product.compareAtPrice - product.price)
      : 0;

  const whatsappInquiryUrl = buildWhatsAppInquiryUrl(
    product.nameAr,
    product.matCode,
    whatsappNumber
  );

  const whatsappOrderUrl = buildWhatsAppUrl(
    whatsappNumber,
    `مرحباً، أرغب بطلب الصنف التالي من ALNOOR STORE:\nالصنف: ${product.nameAr}\nرمز الصنف: ${product.sku}\nالكمية: ${quantity}\nالسعر: ${CURRENCY_SYMBOL}${(product.price * quantity).toFixed(2)}`
  );

  const handleAddToCart = (): boolean => {
    if (isOutOfStock) return false;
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
      toast.error(res.error || "تعذّر إضافة الصنف إلى السلة");
      return false;
    }
    toast.success(
      quantity > 1
        ? `تمت إضافة ${quantity} قطع إلى السلة بنجاح`
        : "تمت إضافة الصنف إلى السلة بنجاح"
    );
    return true;
  };

  const handleBuyNow = () => {
    if (handleAddToCart()) {
      router.push("/checkout");
    }
  };

  const handleDecreaseQty = () => {
    setQuantity((prev) => Math.max(1, prev - 1));
  };

  const handleIncreaseQty = () => {
    if (maxOrderable !== undefined && quantity >= maxOrderable) {
      toast.error(`الحد الأقصى المتاح في المخزون هو ${maxOrderable} قطعة`);
      return;
    }
    setQuantity((prev) => prev + 1);
  };

  const handleCopySku = async () => {
    try {
      await navigator.clipboard.writeText(product.sku);
      toast.success("تم نسخ رمز الصنف");
    } catch {
      toast.error("تعذّر نسخ رمز الصنف");
    }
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
        toast.success("تم نسخ رابط الصنف");
      }
    } catch {
      // Ignore user cancellation
    }
  };

  const currentComparisonItem: ComparisonProductItem = {
    id: product.id,
    slug: product.slug,
    matCode: product.matCode,
    sku: product.sku,
    nameAr: product.nameAr,
    price: product.price,
    compareAtPrice: product.compareAtPrice,
    stockQuantity: product.stockQuantity,
    allowOutOfStockOrder: product.allowOutOfStockOrder,
    mainImageUrl: product.mainImageUrl || activeImageUrl,
    specificationsJson: product.specificationsJson,
    category: product.category
      ? {
          nameAr: product.category.nameAr,
          slug: product.category.codePrefix,
        }
      : null,
  };

  return (
    <div className="min-h-screen py-6 sm:py-8 md:py-10 pb-24 w-full overflow-x-clip bg-white">
      <div className="max-w-7xl mx-auto px-4">
        {/* Hierarchical Breadcrumbs */}
        <nav
          aria-label="مسار التنقل"
          className="text-xs text-[#5C4033]/65 mb-5 sm:mb-6 flex items-center gap-1.5 overflow-hidden"
        >
          <Link
            href="/"
            className="hover:text-[#5C4033] font-semibold transition-colors shrink-0"
          >
            الرئيسية
          </Link>

          {product.category?.parent && (
            <>
              <ChevronLeft className="w-3.5 h-3.5 text-[#5C4033]/35 shrink-0" />
              <Link
                href={`/category/${product.category.parent.codePrefix}`}
                className="hover:text-[#5C4033] font-semibold transition-colors shrink-0"
              >
                {product.category.parent.nameAr}
              </Link>
            </>
          )}

          <ChevronLeft className="w-3.5 h-3.5 text-[#5C4033]/35 shrink-0" />
          <Link
            href={`/category/${product.category?.codePrefix || "all"}`}
            className="hover:text-[#5C4033] font-semibold transition-colors shrink-0 max-w-[140px] sm:max-w-none truncate"
          >
            {product.category?.nameAr || "جميع الأصناف"}
          </Link>

          <ChevronLeft className="w-3.5 h-3.5 text-[#5C4033]/35 shrink-0" />
          <span className="text-[#5C4033] font-bold truncate min-w-0">
            {product.nameAr}
          </span>
        </nav>

        {/* Main 2-Column Product Showcase */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          {/* Right Column: 1:1 Square Product Gallery with Desktop Zoom & Fullscreen Lightbox */}
          <div className="lg:col-span-6 space-y-3.5 lg:sticky lg:top-20">
            <div
              onPointerMove={handleDesktopZoomMove}
              onPointerLeave={() => setIsHoverZooming(false)}
              onClick={openLightbox}
              role={activeImageUrl ? "button" : undefined}
              tabIndex={activeImageUrl ? 0 : undefined}
              aria-label={
                activeImageUrl ? "فتح الصورة بملء الشاشة والتكبير" : undefined
              }
              onKeyDown={(e) => {
                if (activeImageUrl && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  openLightbox();
                }
              }}
              className={`relative aspect-square w-full bg-[#FAF6F2] rounded-2xl border border-[#E7E0D8] overflow-hidden flex items-center justify-center ${
                activeImageUrl ? "cursor-zoom-in" : ""
              }`}
            >
              {isOutOfStock ? (
                <span className="absolute top-4 right-4 z-20 bg-[#5C4033] text-white text-xs font-bold px-3.5 py-1.5 rounded-full">
                  نفدت الكمية
                </span>
              ) : hasDiscount && discountPercent > 0 ? (
                <span
                  dir="ltr"
                  className="absolute top-4 right-4 z-20 bg-[#B87333] text-white text-xs font-extrabold px-3 py-1 rounded-full shadow-xs"
                >
                  -{discountPercent}%
                </span>
              ) : null}

              {hasMultipleImages && activeImage && (
                <span
                  className={`absolute top-4 left-4 z-20 inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full backdrop-blur-sm shadow-xs border pointer-events-none ${
                    activeImage.type === "LIFESTYLE"
                      ? "bg-[#5C4033]/90 text-[#FAF6F2] border-[#B87333]/40"
                      : "bg-white/90 text-[#5C4033] border-[#E7E0D8]"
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
                className="relative w-full h-full transition-transform duration-150 ease-out will-change-transform motion-reduce:transition-none"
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
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className={`object-contain ${
                    activeImage?.type === "LIFESTYLE"
                      ? "p-2 sm:p-4"
                      : "p-5 sm:p-8"
                  } ${isOutOfStock ? "opacity-75" : ""}`}
                />
              </div>

              {activeImageUrl && (
                <span className="pointer-events-none absolute bottom-3 right-3 z-20 inline-flex items-center gap-1 bg-white/90 backdrop-blur-xs text-[#5C4033] border border-[#E7E0D8] text-[11px] font-bold px-2.5 py-1 rounded-full shadow-2xs">
                  <ZoomIn className="w-3.5 h-3.5 text-[#B87333]" />
                  <span className="hidden sm:inline">تكبير</span>
                </span>
              )}

              {hasMultipleImages && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePrevImage();
                    }}
                    aria-label="الصورة السابقة"
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/90 hover:bg-[#5C4033] text-[#5C4033] hover:text-white border border-[#E7E0D8] shadow-xs flex items-center justify-center transition-colors cursor-pointer"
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
                    className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/90 hover:bg-[#5C4033] text-[#5C4033] hover:text-white border border-[#E7E0D8] shadow-xs flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  <span
                    dir="ltr"
                    className="pointer-events-none absolute bottom-3 left-3 z-20 bg-[#5C4033]/80 backdrop-blur-xs text-white text-[11px] font-semibold font-mono tabular-nums px-2.5 py-0.5 rounded-full"
                  >
                    {activeImageIndex + 1} / {galleryImages.length}
                  </span>
                </>
              )}
            </div>

            {/* Thumbnail Strip (Unified ProductImage — zero raw <img>) */}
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
                      className={`relative w-16 h-16 sm:w-20 sm:h-20 aspect-square shrink-0 rounded-xl bg-[#FAF6F2] overflow-hidden border-2 transition-all cursor-pointer ${
                        isActive
                          ? "border-[#B87333] shadow-xs"
                          : "border-[#E7E0D8] opacity-75 hover:opacity-100 hover:border-[#5C4033]/50"
                      }`}
                    >
                      <ProductImage
                        matCode={product.matCode}
                        databaseImageUrl={item.url}
                        alt={`${product.nameAr} - ${idx + 1}`}
                        fill
                        sizes="80px"
                        className="object-contain p-1.5"
                      />
                      <span
                        className={`absolute bottom-1 inset-x-1 z-10 text-[9px] font-bold text-center leading-tight py-0.5 rounded-md truncate ${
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

          {/* Left Column: Purchase Hub + Delivery/Pickup + 3-Tab Details */}
          <div className="lg:col-span-6 space-y-5">
            <div className="rounded-2xl bg-white border border-[#E7E0D8] p-5 sm:p-7 space-y-5">
              {/* Category Pill + Copyable SKU + Share */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/category/${product.category?.codePrefix || "all"}`}
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#B87333] bg-[#FAF6F2] border border-[#E7E0D8] px-3 py-1 rounded-full hover:border-[#B87333] transition-colors"
                  >
                    <Tag className="w-3 h-3" />
                    <span>{product.category?.nameAr || "جميع الأصناف"}</span>
                  </Link>

                  <button
                    type="button"
                    onClick={handleCopySku}
                    title="نسخ رمز الصنف"
                    className="inline-flex items-center gap-1.5 bg-[#F3EFEA] hover:bg-[#E7E0D8] text-[#5C4033] text-xs font-bold px-2.5 py-1 rounded-full transition-colors cursor-pointer"
                  >
                    <span dir="ltr" className="font-mono tabular-nums">
                      SKU: {product.sku}
                    </span>
                    <Copy className="w-3 h-3 text-[#B87333]" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleShare}
                  aria-label="مشاركة الصنف"
                  title="مشاركة الصنف"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5C4033]/75 hover:text-[#5C4033] px-2.5 py-1.5 rounded-full hover:bg-[#FAF6F2] transition-colors cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span className="hidden sm:inline">مشاركة</span>
                </button>
              </div>

              {/* Product Title */}
              <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-[#5C4033] leading-snug">
                {product.nameAr}
              </h1>

              {/* Price Row */}
              <div className="flex flex-wrap items-baseline gap-3 tabular-nums">
                <span
                  dir="ltr"
                  className={`text-3xl sm:text-4xl font-extrabold leading-none ${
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
                      className="text-base sm:text-lg font-semibold text-[#5C4033]/45 line-through"
                    >
                      {CURRENCY_SYMBOL}
                      {product.compareAtPrice.toFixed(2)}
                    </span>
                    {discountPercent > 0 && (
                      <span
                        dir="ltr"
                        className="text-xs font-extrabold text-white bg-[#B87333] px-2.5 py-1 rounded-full"
                      >
                        -{discountPercent}%
                      </span>
                    )}
                  </>
                )}
              </div>

              {/* Stock Progress Bar / Availability Indicator */}
              <div className="space-y-2">
                {isOutOfStock ? (
                  <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#5C4033] text-white text-xs font-bold">
                    نفدت الكمية حالياً
                  </span>
                ) : isLowStock ? (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold text-[#B87333]">
                      <span>
                        متبقّي {product.stockQuantity} قطع فقط — اطلب قبل النفاد
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#F3EFEA] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#B87333] transition-transform duration-300 origin-right"
                        style={{
                          transform: `scaleX(${lowStockPercent / 100})`,
                        }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#2E7D32]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#2E7D32] shrink-0" />
                    <span>متوفر في المخزون وجاهز للتوصيل</span>
                  </div>
                )}
              </div>

              {/* Dismissible Promotional Offer Card */}
              {showOfferBanner && (
                <div className="rounded-xl bg-[#FAF6F2] border border-[#E7E0D8] p-3.5 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 text-xs text-[#5C4033] leading-relaxed">
                    <span className="w-7 h-7 rounded-full bg-white border border-[#E7E0D8] text-[#B87333] inline-flex items-center justify-center shrink-0 mt-0.5">
                      <Gift className="w-3.5 h-3.5" />
                    </span>
                    <div>
                      {hasDiscount && discountSaved > 0 ? (
                        <p className="font-bold">
                          وفّر{" "}
                          <span dir="ltr" className="text-[#B87333]">
                            {CURRENCY_SYMBOL}
                            {discountSaved.toFixed(2)}
                          </span>{" "}
                          على هذا الصنف مع توصيل سريع والدفع عند الاستلام في كافة المناطق اللبنانية.
                        </p>
                      ) : (
                        <p className="font-bold">
                          توصيل سريع لكافة المناطق اللبنانية مع خيار الدفع النقدي عند الاستلام أو الاستلام المباشر من معرض عنجر.
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowOfferBanner(false)}
                    aria-label="إخفاء بطاقة العرض"
                    className="p-1 rounded-full text-[#5C4033]/55 hover:text-[#5C4033] hover:bg-white transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Observed Primary CTA Zone (triggers StickyProductBar when scrolled past) */}
              <div ref={ctaRef} className="space-y-3 pt-1">
                {isOutOfStock ? (
                  <>
                    <div className="p-4 rounded-xl bg-[#FAF6F2] border border-[#E7E0D8] text-xs sm:text-sm text-[#5C4033]/80 leading-relaxed">
                      هذا الصنف غير متوفر للطلب المباشر حالياً. يمكنك التواصل معنا عبر واتساب للاستفسار عن موعد توفره أو البدائل المشابهة.
                    </div>

                    <a
                      href={whatsappInquiryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full h-12 rounded-full bg-[#5C4033] hover:bg-[#4A3328] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <WhatsAppIcon className="w-5 h-5 text-[#E5B887]" />
                      <span>استفسر عن التوفر عبر واتساب</span>
                    </a>
                  </>
                ) : (
                  <>
                    {/* Quantity + Add to Cart */}
                    <div className="flex items-center gap-3">
                      <div className="h-12 rounded-full bg-[#F3EFEA] px-2 inline-flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={handleDecreaseQty}
                          disabled={quantity <= 1}
                          aria-label="تقليل الكمية"
                          className="w-8 h-8 rounded-full hover:bg-white text-[#5C4033] disabled:opacity-40 inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-8 text-center text-sm font-extrabold text-[#5C4033] tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={handleIncreaseQty}
                          aria-label="زيادة الكمية"
                          className="w-8 h-8 rounded-full hover:bg-white text-[#5C4033] inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={handleAddToCart}
                        className="flex-1 h-12 rounded-full bg-[#5C4033] hover:bg-[#4A3328] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
                      >
                        <ShoppingBag className="w-4 h-4" />
                        <span>أضف إلى السلة</span>
                      </button>
                    </div>

                    {/* Buy Now + Order via WhatsApp */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={handleBuyNow}
                        className="w-full h-11 rounded-full bg-[#B87333] hover:bg-[#9A5F28] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Zap className="w-4 h-4" />
                        <span>اشترِ الآن</span>
                      </button>

                      <a
                        href={whatsappOrderUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full h-11 rounded-full bg-white hover:bg-[#FAF6F2] text-[#5C4033] border border-[#E7E0D8] hover:border-[#5C4033] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
                      >
                        <WhatsAppIcon className="w-4 h-4 text-[#B87333]" />
                        <span>اطلب عبر واتساب</span>
                      </a>
                    </div>
                  </>
                )}
              </div>

              {/* Anjar Showroom Pickup & Delivery Info Card */}
              <div className="rounded-xl border border-[#E7E0D8] bg-white p-4 space-y-2.5 text-xs text-[#5C4033]">
                <div className="flex items-start gap-2.5">
                  <Truck className="w-4 h-4 text-[#B87333] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">
                      التوصيل إلى كافة المناطق اللبنانية (رسوم التوصيل الافتراضية:{" "}
                      <span dir="ltr" className="text-[#B87333]">
                        {CURRENCY_SYMBOL}
                        {defaultShippingFee}
                      </span>
                      )
                    </p>
                    <p className="text-[#5C4033]/70 mt-0.5">
                      تجهيز سريع وإمكانية الدفع النقدي عند الاستلام.
                    </p>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-[#E7E0D8]/80 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Store className="w-4 h-4 text-[#B87333] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="font-bold">
                        الاستلام المباشر من معرض متجر النور في عنجر (مجاناً)
                      </p>
                      <p className="text-[#5C4033]/70 mt-0.5 inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span>{storeAddress}</span>
                      </p>
                    </div>
                  </div>

                  <Link
                    href="/contact"
                    className="text-[11px] font-bold text-[#B87333] hover:underline shrink-0 mt-0.5"
                  >
                    الموقع ←
                  </Link>
                </div>
              </div>
            </div>

            {/* 3-Tab Product Info Module */}
            <ProductInfoTabs
              nameAr={product.nameAr}
              sku={product.sku}
              categoryName={product.category?.nameAr ?? null}
              subCategoryLabel={product.subCategoryLabel}
              unit={product.unit}
              isOutOfStock={isOutOfStock}
              stockQuantity={product.stockQuantity}
              description={product.description}
              specificationsJson={product.specificationsJson}
              usageInstructions={product.usageInstructions}
              whatsappInquiryUrl={whatsappInquiryUrl}
            />
          </div>
        </div>
      </div>

      {/* 3. Visual Product Comparison Table */}
      <ProductComparisonTable
        currentProduct={currentComparisonItem}
        similarProducts={similarProducts}
        onAddCurrentToCart={handleAddToCart}
      />

      {/* 4. 3 Trust & Policy Columns */}
      <ProductTrustColumns />

      {/* 5. Social Media Gallery */}
      <SocialGallerySection socialPosts={socialPosts} />

      {/* 2. Intersection-Triggered Sticky Bottom CTA Bar */}
      <StickyProductBar
        targetRef={ctaRef}
        matCode={product.matCode}
        nameAr={product.nameAr}
        price={product.price}
        imageUrl={activeImageUrl || product.mainImageUrl}
        quantity={quantity}
        isOutOfStock={isOutOfStock}
        onDecreaseQty={handleDecreaseQty}
        onIncreaseQty={handleIncreaseQty}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuyNow}
      />

      {/* Fullscreen Lightbox with Pinch-to-Zoom, Pan, Swipe, Prev/Next & Escape (Unified ProductImage) */}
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
                  setLightboxScale((s) =>
                    Math.min(3.5, Number((s + 0.5).toFixed(2)))
                  )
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

          {/* Interactive Stage */}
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
            <div
              className="relative w-[88vw] max-w-2xl h-[74vh] rounded-xl bg-white/95 shadow-2xl overflow-hidden transition-transform duration-150 ease-out"
              style={{
                transform: `translate3d(${lightboxOffset.x}px, ${lightboxOffset.y}px, 0) scale(${lightboxScale})`,
              }}
            >
              <ProductImage
                matCode={product.matCode}
                databaseImageUrl={activeImageUrl}
                alt={product.nameAr}
                fill
                sizes="90vw"
                draggable={false}
                className="object-contain p-4"
              />
            </div>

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
                    className={`relative w-14 h-14 rounded-lg bg-white/95 overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                      isActive
                        ? "border-[#B87333] scale-105"
                        : "border-transparent opacity-60 hover:opacity-100"
                    }`}
                  >
                    <ProductImage
                      matCode={product.matCode}
                      databaseImageUrl={item.url}
                      alt={`${product.nameAr} - ${idx + 1}`}
                      fill
                      sizes="56px"
                      className="object-contain p-1"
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
