"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import ProductImage from "@/components/ui/ProductImage";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import { useCartStore } from "@/lib/store/cartStore";
import { useStoreSettings } from "@/components/providers/StoreSettingsProvider";
import {
  Trash2,
  ArrowLeft,
  ShoppingBag,
  ChevronLeft,
  Minus,
  Plus,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

const emptySubscribe = () => () => {};

export default function CartPage() {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const { items, removeItem, updateQuantity, getTotalPrice } = useCartStore();
  const { defaultShippingFee } = useStoreSettings();

  if (!isClient) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-[#57534E]">
        <Loader2 className="w-8 h-8 animate-spin text-[#5C4033]" />
        <span className="text-sm font-semibold">جاري تحميل السلة...</span>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-16 sm:py-24">
        <div className="max-w-lg mx-auto rounded-2xl bg-white border border-stone-200/80 p-8 sm:p-10 text-center flex flex-col items-center shadow-[0_2px_12px_rgba(28,25,23,0.03)]">
          <div className="w-20 h-20 rounded-2xl bg-[#FAF6F2] border border-stone-200/80 flex items-center justify-center mb-5">
            <ShoppingBag className="w-9 h-9 text-[#B87333]" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1C1917] mb-3">
            سلة مشترياتك فارغة
          </h1>
          <p className="text-sm text-[#57534E] mb-7 max-w-md leading-relaxed">
            لم تقم بإضافة أي منتجات إلى سلتك حتى الآن. استكشف أقسام المتجر واختر ما يناسب احتياجاتك.
          </p>
          <Link
            href="/category/all"
            className="alnoor-btn-primary px-8 py-3 text-sm"
          >
            <span>تصفح المنتجات</span>
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  const subtotal = getTotalPrice();
  const shippingFee = Math.max(0, Number(defaultShippingFee) || 0);
  const grandTotal = subtotal + shippingFee;

  return (
    <div className="min-h-[75vh] py-6 sm:py-8 md:py-10 w-full overflow-x-clip">
      <div className="container mx-auto px-4">
        {/* Breadcrumb */}
        <nav
          aria-label="مسار التنقل"
          className="text-xs sm:text-sm text-[#57534E] mb-4 flex items-center gap-1.5"
        >
          <Link
            href="/"
            className="hover:text-[#5C4033] font-semibold transition-colors"
          >
            الرئيسية
          </Link>
          <ChevronLeft className="w-3.5 h-3.5 text-stone-300" />
          <span className="text-[#1C1917] font-bold">سلة المشتريات</span>
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-2 mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
            سلة المشتريات
          </h1>
          <span className="px-3.5 py-1 rounded-full bg-[#FAF6F2] border border-stone-200/80 text-xs font-bold text-[#5C4033] tabular-nums">
            {items.length} {items.length === 1 ? "صنف" : "أصناف"}
          </span>
        </div>

        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
          {/* Cart Items Card */}
          <div className="flex-1 min-w-0 w-full">
            <div className="rounded-2xl bg-white border border-stone-200/80 shadow-[0_2px_12px_rgba(28,25,23,0.03)] overflow-hidden">
              <div className="px-5 py-4 border-b border-stone-100 bg-[#FAF6F2]/60 flex items-center justify-between">
                <span className="font-extrabold text-[#1C1917] text-sm sm:text-base">
                  المنتجات المختارة ({items.length})
                </span>
                <Link
                  href="/category/all"
                  className="text-xs font-bold text-[#B87333] hover:underline"
                >
                  متابعة التسوق
                </Link>
              </div>

              <div className="divide-y divide-stone-100">
                {items.map((item) => (
                  <div
                    key={item.productId}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-4"
                  >
                    <div className="flex items-start gap-3.5 flex-1 min-w-0">
                      <Link
                        href={`/product/${item.matCode}`}
                        className="relative w-20 h-20 sm:w-24 sm:h-24 aspect-square bg-[#F7F3EF] rounded-xl overflow-hidden shrink-0 border border-stone-200/60"
                      >
                        <ProductImage
                          matCode={item.matCode}
                          databaseImageUrl={item.mainImageUrl}
                          alt={item.nameAr}
                          fill
                          className="object-contain p-1.5"
                        />
                      </Link>

                      <div className="flex-1 min-w-0">
                        <div className="text-[11px] font-mono text-stone-400 mb-1">
                          رمز المادة: {item.matCode}
                        </div>
                        <Link
                          href={`/product/${item.matCode}`}
                          className="font-bold text-[#1C1917] text-sm sm:text-base hover:text-[#5C4033] transition-colors line-clamp-2 leading-snug"
                        >
                          {item.nameAr}
                        </Link>
                        <div className="text-[#5C4033] font-extrabold text-sm mt-1.5 tabular-nums">
                          {item.price.toFixed(2)} {CURRENCY_SYMBOL}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-5 pt-2 sm:pt-0 border-t sm:border-t-0 border-stone-100">
                      {/* Quantity Selector */}
                      <div className="inline-flex items-center rounded-xl bg-[#F7F3EF] border border-stone-200/80 h-10 w-28 overflow-hidden shrink-0">
                        <button
                          type="button"
                          aria-label="تقليل الكمية"
                          onClick={() =>
                            updateQuantity(
                              item.productId,
                              Math.max(1, item.quantity - 1)
                            )
                          }
                          className="w-9 h-full flex items-center justify-center text-[#5C4033] hover:bg-white transition-colors cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <div className="flex-1 text-center font-extrabold text-sm text-[#1C1917] tabular-nums">
                          {item.quantity}
                        </div>
                        <button
                          type="button"
                          aria-label="زيادة الكمية"
                          onClick={() => {
                            const res = updateQuantity(
                              item.productId,
                              item.quantity + 1
                            );
                            if (!res.ok && res.error) toast.error(res.error);
                          }}
                          className="w-9 h-full flex items-center justify-center text-[#5C4033] hover:bg-white transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="font-extrabold text-[#1C1917] text-base sm:text-lg min-w-[72px] text-left tabular-nums">
                        {(item.price * item.quantity).toFixed(2)}{" "}
                        {CURRENCY_SYMBOL}
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.productId)}
                        aria-label={`حذف ${item.nameAr}`}
                        title="حذف من السلة"
                        className="w-9 h-9 flex items-center justify-center text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Warm Order Summary Card (#FAF6F2) */}
          <div className="w-full lg:w-96 shrink-0">
            <div className="rounded-2xl bg-[#FAF6F2] border border-stone-200/80 p-5 sm:p-6 lg:p-7 sticky top-28">
              <h2 className="text-lg sm:text-xl font-extrabold text-[#1C1917] mb-5 pb-3 border-b border-stone-200/80">
                ملخص الطلب
              </h2>

              <div className="space-y-3.5 mb-5 text-sm">
                <div className="flex items-center justify-between text-[#57534E]">
                  <span>المجموع الفرعي</span>
                  <span className="font-bold text-[#1C1917] tabular-nums">
                    {subtotal.toFixed(2)} {CURRENCY_SYMBOL}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#57534E]">
                  <span>رسوم التوصيل</span>
                  <span className="text-[#5C4033] font-bold tabular-nums">
                    {shippingFee === 0
                      ? "مجاني"
                      : `${shippingFee.toFixed(2)} ${CURRENCY_SYMBOL}`}
                  </span>
                </div>
              </div>

              <div className="border-t border-stone-200/80 pt-4 mb-6">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-[#1C1917] text-base">
                    الإجمالي
                  </span>
                  <span className="font-extrabold text-[#5C4033] text-2xl tabular-nums">
                    {grandTotal.toFixed(2)} {CURRENCY_SYMBOL}
                  </span>
                </div>
              </div>

              <Link
                href="/checkout"
                className="alnoor-btn-primary w-full h-12 px-6 text-sm"
              >
                <span>متابعة عملية الشراء</span>
                <ArrowLeft className="w-4 h-4" />
              </Link>

              <div className="mt-4 flex items-center justify-center gap-2 text-xs text-[#57534E]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#B87333]" />
                <span>أسعار الجملة والمفرق المباشرة • الدفع عند الاستلام</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
