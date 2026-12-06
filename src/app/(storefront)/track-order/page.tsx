"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  PackageSearch,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Clock,
  XCircle,
  Truck,
  ChevronLeft,
  Package,
} from "lucide-react";
import { CURRENCY_SYMBOL } from "@/lib/constants";

interface TrackedOrder {
  id: number;
  status: string;
  paymentMethod: string;
  subtotal: number;
  shippingFee: number;
  total: number;
  createdAt: string;
  customerFirstName: string;
  city: string | null;
  items: {
    id: number;
    quantity: number;
    unitPriceAtOrder: number;
    nameAr: string;
    matCode: string;
    mainImageUrl: string | null;
  }[];
}

function getStatusDisplay(status: string) {
  switch (status) {
    case "completed":
      return {
        label: "تم التسليم / مكتمل",
        desc: "تم تجهيز وتسليم طلبك بنجاح. شكراً لتسوقك من ALNOOR STORE.",
        badgeClass: "bg-[#5C4033] text-white",
        icon: <CheckCircle2 className="w-5 h-5 text-[#5C4033] shrink-0" />,
      };
    case "cancelled":
      return {
        label: "ملغي",
        desc: "تم إلغاء هذا الطلب. للاستفسار يرجى التواصل مع خدمة العملاء.",
        badgeClass: "bg-[#1C1917] text-white",
        icon: <XCircle className="w-5 h-5 text-[#1C1917] shrink-0" />,
      };
    default:
      return {
        label: "قيد المراجعة والتجهيز",
        desc: "تم استلام طلبك بنجاح ويجري تجهيزه وتسليمه لشركة التوصيل.",
        badgeClass: "bg-[#B87333] text-white",
        icon: <Clock className="w-5 h-5 text-[#B87333] shrink-0" />,
      };
  }
}

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const initialOrderId = searchParams.get("orderId") || "";

  const [orderId, setOrderId] = useState(initialOrderId);
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState<TrackedOrder | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setOrder(null);
    setLoading(true);

    try {
      const res = await fetch("/api/v1/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, phone }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "تعذر العثور على الطلب");
      }

      setOrder(data.order);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "حدث خطأ غير متوقع");
    } finally {
      setLoading(false);
    }
  };

  const statusInfo = order ? getStatusDisplay(order.status) : null;

  return (
    <div className="min-h-[75vh] py-8 sm:py-12 md:py-14 w-full overflow-x-clip">
      <div className="container mx-auto px-4 max-w-3xl">
        <nav
          aria-label="مسار التنقل"
          className="text-xs sm:text-sm text-[#57534E] mb-6 flex items-center gap-1.5"
        >
          <Link
            href="/"
            className="hover:text-[#5C4033] font-semibold transition-colors"
          >
            الرئيسية
          </Link>
          <ChevronLeft className="w-3.5 h-3.5 text-stone-300" />
          <span className="text-[#1C1917] font-bold">تتبع الطلب</span>
        </nav>

        <div className="text-center mb-8 sm:mb-10">
          <div className="w-16 h-16 bg-[#FAF6F2] border border-stone-200/80 text-[#B87333] rounded-2xl flex items-center justify-center mx-auto mb-4">
            <PackageSearch className="w-8 h-8" />
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[#1C1917] mb-2.5">
            تتبع <span className="text-[#5C4033]">طلبك</span>
          </h1>
          <p className="text-[#57534E] max-w-lg mx-auto text-xs sm:text-sm md:text-base leading-relaxed">
            أدخل رقم الطلب ورقم الهاتف المستخدم عند الشراء للاطلاع على حالة التجهيز والتوصيل فوراً.
          </p>
        </div>

        {/* Lookup Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white border border-stone-200/80 shadow-[0_2px_12px_rgba(28,25,23,0.03)] p-5 sm:p-7 md:p-8 mb-8"
        >
          {error && (
            <div className="mb-5 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-semibold flex items-center gap-2">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 mb-6">
            <div>
              <label className="block text-xs sm:text-sm font-bold text-[#1C1917] mb-2">
                رقم الطلب
              </label>
              <input
                type="text"
                required
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                placeholder="مثال: 1024"
                dir="ltr"
                className="alnoor-input text-left"
              />
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-bold text-[#1C1917] mb-2">
                رقم الهاتف اللبناني
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+961 78 XXX XXX"
                dir="ltr"
                className="alnoor-input text-left"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="alnoor-btn-primary w-full h-12 px-6 text-sm"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>جاري البحث عن الطلب...</span>
              </>
            ) : (
              <>
                <Truck className="w-4 h-4" />
                <span>عرض حالة الطلب</span>
              </>
            )}
          </button>
        </form>

        {/* Order Result Card */}
        {order && statusInfo && (
          <div className="rounded-2xl bg-white border border-stone-200/80 shadow-[0_2px_12px_rgba(28,25,23,0.03)] overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-stone-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#FAF6F2]">
              <div>
                <div className="text-xs text-[#57534E] mb-1">
                  مرحباً {order.customerFirstName}
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#1C1917] tabular-nums">
                  طلب رقم #{order.id}
                </h2>
                <div className="text-xs text-[#57534E] mt-1">
                  تاريخ الطلب:{" "}
                  {new Date(order.createdAt).toLocaleDateString("ar-LB", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              </div>
              <span
                className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-2 self-start sm:self-center ${statusInfo.badgeClass}`}
              >
                {statusInfo.label}
              </span>
            </div>

            <div className="p-5 sm:p-6 space-y-6">
              <div className="flex items-start gap-3 p-4 rounded-xl bg-[#FAF6F2] border border-stone-200/80">
                {statusInfo.icon}
                <div>
                  <div className="font-bold text-[#1C1917] text-sm">
                    {statusInfo.label}
                  </div>
                  <p className="text-xs text-[#57534E] mt-1 leading-relaxed">
                    {statusInfo.desc}
                  </p>
                  {order.city && (
                    <p className="text-xs text-[#57534E] mt-2">
                      وجهة التوصيل:{" "}
                      <strong className="text-[#1C1917]">{order.city}</strong>
                    </p>
                  )}
                </div>
              </div>

              {/* Order Items */}
              <div>
                <h3 className="font-extrabold text-[#1C1917] mb-3 text-sm">
                  تفاصيل الأصناف ({order.items.length})
                </h3>
                <div className="divide-y divide-stone-100 border border-stone-200/80 rounded-xl overflow-hidden">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 sm:p-4 flex items-center justify-between gap-3 bg-white"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 aspect-square rounded-lg bg-[#F7F3EF] border border-stone-200/60 shrink-0 overflow-hidden flex items-center justify-center p-1">
                          {item.mainImageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.mainImageUrl}
                              alt={item.nameAr}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <Package className="w-5 h-5 text-stone-300" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-[#1C1917] text-xs sm:text-sm truncate">
                            {item.nameAr}
                          </div>
                          <div className="text-[11px] sm:text-xs text-[#57534E] mt-0.5 tabular-nums">
                            الكمية: {item.quantity} ×{" "}
                            {item.unitPriceAtOrder.toFixed(2)} {CURRENCY_SYMBOL}
                          </div>
                        </div>
                      </div>
                      <div className="font-extrabold text-[#5C4033] text-sm shrink-0 tabular-nums">
                        {(item.unitPriceAtOrder * item.quantity).toFixed(2)}{" "}
                        {CURRENCY_SYMBOL}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Warm Totals Box (#FAF6F2) */}
              <div className="rounded-xl bg-[#FAF6F2] border border-stone-200/80 p-4 space-y-2 text-sm">
                <div className="flex items-center justify-between text-[#57534E]">
                  <span>طريقة الدفع</span>
                  <span className="font-bold text-[#1C1917]">
                    {order.paymentMethod === "cod"
                      ? "الدفع عند الاستلام (COD)"
                      : order.paymentMethod}
                  </span>
                </div>
                <div className="flex items-center justify-between text-base sm:text-lg font-extrabold text-[#1C1917] pt-2 border-t border-stone-200/80">
                  <span>الإجمالي</span>
                  <span className="text-[#5C4033] tabular-nums">
                    {order.total.toFixed(2)} {CURRENCY_SYMBOL}
                  </span>
                </div>
              </div>

              <div className="pt-1 text-center">
                <Link
                  href="/contact"
                  className="text-xs font-bold text-[#B87333] hover:underline"
                >
                  هل لديك استفسار حول هذا الطلب؟ تواصل مع خدمة العملاء
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-[#5C4033] animate-spin" />
        </div>
      }
    >
      <TrackOrderContent />
    </Suspense>
  );
}
