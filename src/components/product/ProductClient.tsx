"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Minus,
  Plus,
  Share2,
  ChevronLeft,
  ShoppingBag,
  CheckCircle2,
  AlertCircle,
  Truck,
  Tag,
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

export default function ProductClient({
  product,
}: {
  product: ProductWithDetails;
}) {
  const router = useRouter();
  const addItem = useCartStore((state) => state.addItem);
  const { whatsappNumber } = useStoreSettings();
  const [quantity, setQuantity] = useState(1);

  // Combine main studio photo and additional real gallery images (deduplicated)
  const galleryImages = useMemo(() => {
    const urls: string[] = [];
    if (product.mainImageUrl && product.mainImageUrl.trim() !== "") {
      urls.push(product.mainImageUrl.trim());
    }
    if (product.images && product.images.length > 0) {
      for (const img of product.images) {
        const clean = (img.url || "").trim();
        if (clean && !urls.includes(clean)) {
          urls.push(clean);
        }
      }
    }
    return urls;
  }, [product.mainImageUrl, product.images]);

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const activeImageUrl = galleryImages[activeImageIndex] || null;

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
            <div className="relative aspect-square w-full bg-[#F7F3EF] rounded-2xl border border-stone-200/80 overflow-hidden flex items-center justify-center shadow-[0_4px_20px_rgba(28,25,23,0.04)]">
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

              <ProductImage
                matCode={product.matCode}
                databaseImageUrl={activeImageUrl}
                alt={product.nameAr}
                fill
                className={`object-contain p-5 sm:p-8 transition-transform duration-500 ${
                  isOutOfStock ? "opacity-75" : ""
                }`}
              />
            </div>

            {/* Thumbnail Switcher (Studio & Real/Gallery Photos) */}
            {galleryImages.length > 1 && (
              <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
                {galleryImages.map((imgUrl, idx) => {
                  const isActive = idx === activeImageIndex;
                  return (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => setActiveImageIndex(idx)}
                      aria-label={`عرض الصورة ${idx + 1}`}
                      className={`relative w-16 h-16 sm:w-20 sm:h-20 aspect-square shrink-0 rounded-xl bg-[#F7F3EF] overflow-hidden border-2 transition-all cursor-pointer ${
                        isActive
                          ? "border-[#B87333] shadow-xs"
                          : "border-stone-200/80 opacity-75 hover:opacity-100 hover:border-[#5C4033]/50"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imgUrl}
                        alt={`${product.nameAr} - ${idx + 1}`}
                        className="w-full h-full object-contain p-1.5"
                      />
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
                <span>توصيل سريع إلى كافة المناطق اللبنانية • مبيع جملة ومفرق</span>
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
                  "منتج أصلي متوفر لدى ALNOOR STORE — للتفاصيل الإضافية أو طلبات الجملة يمكنكم التواصل معنا مباشرة عبر واتساب."}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
