"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { PackageSearch, Loader2, AlertCircle, CheckCircle2, Clock, XCircle, Truck } from "lucide-react";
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
        desc: "تم تجهيز وتسليم طلبك بنجاح. شكراً لتسوقك من شركة النور!",
        badgeClass: "bg-shopay-purple text-shopay-white",
        icon: <CheckCircle2 className="w-6 h-6 text-shopay-purple" />,
      };
    case "cancelled":
      return {
        label: "ملغي",
        desc: "تم إلغاء هذا الطلب. للاستفسار يرجى التواصل مع خدمة العملاء.",
        badgeClass: "bg-shopay-black text-amber-400",
        icon: <XCircle className="w-6 h-6 text-shopay-black" />,
      };
    default:
      return {
        label: "قيد المراجعة والتجهيز",
        desc: "تم استلام طلبك بنجاح ويجري تجهيزه وتسليمه لشركة التوصيل.",
        badgeClass: "bg-amber-400 text-shopay-black",
        icon: <Clock className="w-6 h-6 text-amber-500" />,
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
    <div className="bg-shopay-gray-light/40 min-h-[75vh] py-12 md:py-16">
      <div className="container mx-auto px-4 max-w-3xl">
        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-shopay-purple/10 text-shopay-purple rounded-2xl flex items-center justify-center mx-auto mb-4">
            <PackageSearch className="w-8 h-8" />
          </div>
          <h1 className="text-3xl md:text-4xl font-black text-shopay-black mb-3">
            تتبع <span className="text-shopay-purple">طلبك</span>
          </h1>
          <p className="text-shopay-black/60 max-w-lg mx-auto text-sm md:text-base">
            أدخل رقم الطلب ورقم الهاتف الذي استخدمته عند إتمام الشراء لمعرفة حالة طلبك فوراً دون الحاجة لتسجيل الدخول.
          </p>
        </div>

        {/* Lookup Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-shopay-white rounded-3xl border border-shopay-gray-light shadow-sm p-6 md:p-8 mb-8"
        >
          {error && (
            <div className="mb-6 p-4 rounded-xl bg-shopay-black text-amber-400 text-sm font-semibold flex items-center gap-2">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
            <div>
              <label className="block text-sm font-bold text-shopay-black mb-2">
                رقم الطلب
              </label>
              <input
                type="text"
                required
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                placeholder="مثال: 1024"
                dir="ltr"
                className="w-full bg-shopay-gray-light text-shopay-black px-4 py-3 rounded-xl text-left focus:outline-none focus:ring-2 focus:ring-shopay-purple/50"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-shopay-black mb-2">
                رقم الهاتف اللبناني
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+961 81 XXX XXX أو 81XXXXXX"
                dir="ltr"
                className="w-full bg-shopay-gray-light text-shopay-black px-4 py-3 rounded-xl text-left focus:outline-none focus:ring-2 focus:ring-shopay-purple/50"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-shopay-purple hover:bg-shopay-black text-shopay-white h-12 rounded-xl font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>جاري البحث عن الطلب...</span>
              </>
            ) : (
              <>
                <Truck className="w-5 h-5" />
                <span>عرض حالة الطلب</span>
              </>
            )}
          </button>
        </form>

        {/* Order Result Card */}
        {order && statusInfo && (
          <div className="bg-shopay-white rounded-3xl border border-shopay-gray-light shadow-sm overflow-hidden">
            <div className="p-6 border-b border-shopay-gray-light flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-shopay-gray-light/30">
              <div>
                <div className="text-xs text-shopay-black/50 mb-1">مرحباً {order.customerFirstName}</div>
                <h2 className="text-2xl font-black text-shopay-black">طلب رقم #{order.id}</h2>
                <div className="text-xs text-shopay-black/60 mt-1">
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
              <span className={`px-4 py-2 rounded-full text-sm font-extrabold inline-flex items-center gap-2 self-start sm:self-center ${statusInfo.badgeClass}`}>
                {statusInfo.label}
              </span>
            </div>

            <div className="p-6 space-y-6">
              <div className="flex items-start gap-3 p-4 rounded-2xl bg-shopay-gray-light/50 border border-shopay-gray-light">
                {statusInfo.icon}
                <div>
                  <div className="font-bold text-shopay-black text-sm">{statusInfo.label}</div>
                  <p className="text-xs text-shopay-black/70 mt-1">{statusInfo.desc}</p>
                  {order.city && (
                    <p className="text-xs text-shopay-black/60 mt-2">
                      وجهة التوصيل (المدينة): <strong className="text-shopay-black">{order.city}</strong>
                    </p>
                  )}
                </div>
              </div>

              {/* Order Items */}
              <div>
                <h3 className="font-bold text-shopay-black mb-3 text-sm">
                  تفاصيل الأصناف ({order.items.length})
                </h3>
                <div className="divide-y divide-shopay-gray-light border border-shopay-gray-light rounded-2xl overflow-hidden">
                  {order.items.map((item) => (
                    <div key={item.id} className="p-4 flex items-center justify-between gap-4 bg-shopay-white">
                      <div className="min-w-0">
                        <div className="font-bold text-shopay-black text-sm truncate">
                          {item.nameAr}
                        </div>
                        <div className="text-xs text-shopay-black/50 mt-0.5">
                          الكمية: {item.quantity} × {CURRENCY_SYMBOL}{item.unitPriceAtOrder.toFixed(2)}
                        </div>
                      </div>
                      <div className="font-black text-shopay-purple text-sm shrink-0">
                        {CURRENCY_SYMBOL}{(item.unitPriceAtOrder * item.quantity).toFixed(2)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Totals */}
              <div className="border-t border-shopay-gray-light pt-4 space-y-2 text-sm">
                <div className="flex items-center justify-between text-shopay-black/70">
                  <span>طريقة الدفع</span>
                  <span className="font-bold text-shopay-black">
                    {order.paymentMethod === "cod" ? "الدفع عند الاستلام (COD)" : order.paymentMethod}
                  </span>
                </div>
                <div className="flex items-center justify-between text-lg font-black text-shopay-black pt-2">
                  <span>الإجمالي</span>
                  <span className="text-shopay-purple">
                    {CURRENCY_SYMBOL}{order.total.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="pt-2 text-center">
                <Link href="/contact" className="text-xs font-bold text-shopay-purple hover:underline">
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
          <Loader2 className="w-8 h-8 text-shopay-purple animate-spin" />
        </div>
      }
    >
      <TrackOrderContent />
    </Suspense>
  );
}
