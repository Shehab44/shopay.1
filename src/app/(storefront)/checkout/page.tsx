/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import { CURRENCY_SYMBOL } from "@/lib/constants";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { useCartStore } from "@/lib/store/cartStore";
import { useStoreSettings } from "@/components/providers/StoreSettingsProvider";
import ProductImage from "@/components/ui/ProductImage";
import { CheckCircle, AlertTriangle, Loader2, Truck, Lock, LogIn, UserPlus } from "lucide-react";
import { isStaffRole, normalizeRole } from "@/lib/roles";

export default function CheckoutPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [mounted, setMounted] = useState(false);
  const { items, getTotalPrice, clearCart } = useCartStore();
  const { defaultShippingFee, whatsappNumber, storeName } = useStoreSettings();

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [createdOrderId, setCreatedOrderId] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    city: "",
    address: "",
    notes: "",
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setMounted(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Redirect unauthenticated guests to /login?callbackUrl=/checkout
  useEffect(() => {
    if (!mounted) return;
    if (status === "unauthenticated") {
      router.replace("/login?callbackUrl=/checkout");
      return;
    }
    if (status === "authenticated" && items.length === 0 && !success) {
      router.push("/cart");
    }
  }, [mounted, status, items.length, router, success]);

  // Auto-fill customer name & phone from authenticated session
  useEffect(() => {
    if (status === "authenticated" && session?.user) {
      const sessionName = session.user.name || "";
      const sessionPhone = (session.user as any).phone || "";
      setFormData((prev) => ({
        ...prev,
        name: prev.name || sessionName,
        phone: prev.phone || sessionPhone,
      }));
    }
  }, [status, session]);

  const subtotal = getTotalPrice();
  const shippingFee = Math.max(0, Number(defaultShippingFee) || 0);
  const grandTotal = subtotal + shippingFee;

  const handleSubmit = async (e: React.FormEvent, viaWhatsapp: boolean = false) => {
    e.preventDefault();
    if (items.length === 0) return;

    setLoading(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/v1/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          items: items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            price: i.price,
          })),
          totalAmount: grandTotal,
        }),
      });

      const data = await res.json();

      if (res.status === 401) {
        router.replace("/login?callbackUrl=/checkout");
        return;
      }

      if (!res.ok) throw new Error(data.error || "حدث خطأ أثناء تسجيل الطلب");

      const finalShipping =
        typeof data.shippingFee === "number" ? data.shippingFee : shippingFee;
      const finalSubtotal =
        typeof data.subtotal === "number" ? data.subtotal : subtotal;
      const finalTotal =
        typeof data.total === "number" ? data.total : finalSubtotal + finalShipping;

      if (viaWhatsapp) {
        const cleanDigits = (whatsappNumber || "").replace(/[^\d]/g, "");
        const lines: string[] = [
          `*طلب جديد من ${storeName || "متجر النور"}*`,
          ...(data.orderId ? [`رقم الطلب: #${data.orderId}`] : []),
          `الاسم: ${formData.name}`,
          `الهاتف: ${formData.phone}`,
          `المدينة: ${formData.city}`,
          `العنوان: ${formData.address}`,
          ...(formData.notes.trim() ? [`ملاحظات: ${formData.notes.trim()}`] : []),
          "",
          "*المنتجات:*",
          ...items.map(
            (item) =>
              `- ${item.nameAr} (${item.matCode}) × ${item.quantity} = ${CURRENCY_SYMBOL}${(item.price * item.quantity).toFixed(2)}`
          ),
          "",
          `المجموع الفرعي: ${CURRENCY_SYMBOL}${finalSubtotal.toFixed(2)}`,
          `رسوم التوصيل: ${finalShipping === 0 ? "مجاني" : `${CURRENCY_SYMBOL}${finalShipping.toFixed(2)}`}`,
          `*الإجمالي النهائي: ${CURRENCY_SYMBOL}${finalTotal.toFixed(2)}*`,
        ];

        const encoded = encodeURIComponent(lines.join("\n"));
        const waUrl = cleanDigits
          ? `https://wa.me/${cleanDigits}?text=${encoded}`
          : `https://wa.me/?text=${encoded}`;
        window.open(waUrl, "_blank");
      }

      setCreatedOrderId(data.orderId ?? null);
      setSuccess(true);
      clearCart();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  if (!mounted || status === "loading") {
    return (
      <div className="container mx-auto px-4 py-32 flex flex-col items-center justify-center text-center">
        <Loader2 className="w-12 h-12 text-shopay-purple animate-spin mb-4" />
        <p className="text-lg font-bold text-shopay-black/70">جاري التحقق من الحساب...</p>
      </div>
    );
  }

  if (status === "unauthenticated" || !session?.user) {
    return (
      <div className="container mx-auto px-4 py-20 flex flex-col items-center justify-center text-center max-w-lg">
        <div className="w-20 h-20 rounded-full bg-amber-400/20 text-shopay-purple flex items-center justify-center mb-6">
          <Lock className="w-10 h-10" />
        </div>
        <h1 className="text-2xl md:text-3xl font-black text-shopay-black mb-3">
          سجّل دخولك لتثبيت الطلب
        </h1>
        <p className="text-shopay-black/65 mb-8 leading-relaxed">
          لضمان حماية طلباتك ومتابعة حالة التوصيل، يرجى تسجيل الدخول أو إنشاء حساب مجاني خلال ثوانٍ لتثبيت الطلب.
        </p>
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full">
          <Link
            href="/login?callbackUrl=/checkout"
            className="flex-1 w-full bg-shopay-purple hover:bg-shopay-black text-white px-6 py-3.5 rounded-xl font-bold transition-colors inline-flex items-center justify-center gap-2"
          >
            <LogIn className="w-5 h-5" />
            <span>تسجيل الدخول</span>
          </Link>
          <Link
            href="/register?callbackUrl=/checkout"
            className="flex-1 w-full bg-amber-400 hover:bg-amber-500 text-shopay-black px-6 py-3.5 rounded-xl font-black transition-colors inline-flex items-center justify-center gap-2"
          >
            <UserPlus className="w-5 h-5" />
            <span>إنشاء حساب مجاني</span>
          </Link>
        </div>
      </div>
    );
  }

  const currentRole = normalizeRole((session.user as any).role);
  if (isStaffRole(currentRole)) {
    return (
      <div className="container mx-auto px-4 py-20 flex flex-col items-center justify-center text-center max-w-lg">
        <div className="w-20 h-20 rounded-full bg-amber-400/20 text-shopay-purple flex items-center justify-center mb-6">
          <AlertTriangle className="w-10 h-10" />
        </div>
        <h1 className="text-2xl font-black text-shopay-black mb-3">
          أنت مسجّل الدخول بحساب إداري
        </h1>
        <p className="text-shopay-black/65 mb-8 leading-relaxed">
          للفصل الأمني بين بوابة الإدارة وبوابة الزبائن، لا يمكن تثبيت طلبات الشراء من حساب موظف. يرجى تسجيل الخروج ثم الدخول بحساب زبون.
        </p>
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/login?callbackUrl=/checkout" })}
          className="bg-shopay-purple hover:bg-shopay-black text-white px-8 py-3.5 rounded-xl font-bold transition-colors cursor-pointer"
        >
          تسجيل الخروج والدخول كزبون
        </button>
      </div>
    );
  }

  if (success) {
    return (
      <div className="container mx-auto px-4 py-24 flex flex-col items-center justify-center text-center">
        <CheckCircle className="w-24 h-24 text-shopay-purple mb-6" />
        <h1 className="text-3xl md:text-4xl font-black text-shopay-black mb-3">تم استلام طلبك بنجاح!</h1>
        {createdOrderId && (
          <div className="bg-amber-400/20 border border-amber-400 text-shopay-black font-black text-lg px-6 py-2 rounded-full mb-5">
            رقم طلبك: #{createdOrderId}
          </div>
        )}
        <p className="text-shopay-black/60 mb-8 max-w-md text-base leading-relaxed">
          شكراً لتسوقك من {storeName || "متجر النور (ALNOOR STORE)"}. سيقوم فريقنا بالتواصل معك قريباً لتأكيد الطلب وتحديد موعد التوصيل.
        </p>
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <Link
            href={createdOrderId ? `/track-order?orderId=${createdOrderId}` : "/track-order"}
            className="bg-shopay-purple hover:bg-shopay-black text-shopay-white px-8 py-3 rounded-full font-bold shadow-sm transition-colors inline-flex items-center gap-2"
          >
            <Truck className="w-5 h-5" />
            <span>تتبع طلبك الآن</span>
          </Link>
          <Link
            href="/account/orders"
            className="bg-shopay-gray-light hover:bg-shopay-black/10 text-shopay-black px-8 py-3 rounded-full font-bold transition-colors"
          >
            طلباتي
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-32 flex flex-col items-center justify-center text-center">
        <Loader2 className="w-12 h-12 text-shopay-purple animate-spin mb-4" />
        <p className="text-lg font-bold text-shopay-black/70">جاري التحويل للسلة...</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 md:py-12">
      <h1 className="text-3xl font-bold text-shopay-black mb-8">إتمام الشراء</h1>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Form */}
        <div className="flex-1">
          <form className="bg-shopay-white rounded-2xl border border-shopay-gray-light p-6 md:p-8 shadow-sm">
            <h2 className="text-xl font-bold text-shopay-black mb-6 border-b border-shopay-gray-light pb-4">بيانات التوصيل</h2>

            {errorMsg && (
              <div className="bg-red-50 text-red-700 p-4 rounded-xl flex items-center gap-2 mb-6">
                <AlertTriangle className="w-5 h-5" />
                <span className="text-sm font-semibold">{errorMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <label className="block text-shopay-black text-sm font-bold mb-2">الاسم الكامل <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-shopay-gray-light text-shopay-black px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-shopay-purple/50 border border-transparent focus:border-shopay-purple/30 transition-all"
                  placeholder="الاسم الثلاثي"
                />
              </div>
              <div>
                <label className="block text-shopay-black text-sm font-bold mb-2">رقم الهاتف <span className="text-red-500">*</span></label>
                <input
                  type="tel"
                  required
                  dir="ltr"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full bg-shopay-gray-light text-shopay-black px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-shopay-purple/50 border border-transparent focus:border-shopay-purple/30 transition-all text-left"
                  placeholder="+961 XX XXX XXX"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              <div className="md:col-span-1">
                <label className="block text-shopay-black text-sm font-bold mb-2">المدينة / المحافظة <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  required
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  className="w-full bg-shopay-gray-light text-shopay-black px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-shopay-purple/50 border border-transparent focus:border-shopay-purple/30 transition-all"
                  placeholder="مثال: البقاع / عنجر / بيروت"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-shopay-black text-sm font-bold mb-2">عنوان التوصيل بالتفصيل <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  required
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full bg-shopay-gray-light text-shopay-black px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-shopay-purple/50 border border-transparent focus:border-shopay-purple/30 transition-all"
                  placeholder="المنطقة، الشارع، البناية، الطابق..."
                />
              </div>
            </div>

            <div className="mb-8">
              <label className="block text-shopay-black text-sm font-bold mb-2">ملاحظات إضافية (اختياري)</label>
              <textarea
                rows={2}
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full bg-shopay-gray-light text-shopay-black px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-shopay-purple/50 border border-transparent focus:border-shopay-purple/30 transition-all"
                placeholder="أي تعليمات خاصة بالتوصيل؟"
              ></textarea>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 border-t border-shopay-gray-light pt-6">
              <button
                type="button"
                onClick={(e) => handleSubmit(e, false)}
                disabled={loading || !formData.name || !formData.phone || !formData.city || !formData.address}
                className="flex-1 bg-shopay-purple text-shopay-white h-14 rounded-xl font-bold hover:bg-shopay-black transition-colors disabled:opacity-50 cursor-pointer"
              >
                {loading ? "جاري الإرسال..." : "تأكيد الطلب"}
              </button>

              <button
                type="button"
                onClick={(e) => handleSubmit(e, true)}
                disabled={loading || !formData.name || !formData.phone || !formData.city || !formData.address}
                className="flex-1 bg-[#25D366] text-white h-14 rounded-xl font-bold hover:bg-[#128C7E] transition-colors disabled:opacity-50 cursor-pointer"
              >
                تأكيد عبر واتساب
              </button>
            </div>
          </form>
        </div>

        {/* Mini Summary */}
        <div className="w-full lg:w-80 shrink-0">
          <div className="bg-shopay-gray-light rounded-2xl p-6 sticky top-24">
            <h3 className="font-bold text-shopay-black mb-4">طلبك ({items.length} منتجات)</h3>

            <div className="space-y-4 mb-6 max-h-[40vh] overflow-y-auto pr-2">
              {items.map((item) => (
                <div key={item.productId} className="flex gap-3 items-start border-b border-shopay-black/5 pb-3 last:border-0">
                  <div className="w-12 h-12 bg-white rounded border border-shopay-black/10 shrink-0 overflow-hidden relative">
                    <ProductImage matCode={item.matCode} databaseImageUrl={item.mainImageUrl} alt={item.nameAr} fill className="object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-shopay-black truncate">{item.nameAr}</div>
                    <div className="text-xs text-shopay-black/60">قطعة x {item.quantity}</div>
                    <div className="text-shopay-purple font-bold text-sm">{CURRENCY_SYMBOL}{(item.price * item.quantity).toFixed(2)}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-shopay-black/10 pt-4 space-y-2 text-sm">
              <div className="flex items-center justify-between text-shopay-black/70">
                <span>المجموع الفرعي</span>
                <span className="font-semibold text-shopay-black">{CURRENCY_SYMBOL}{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between text-shopay-black/70">
                <span>رسوم التوصيل</span>
                <span className="font-bold text-shopay-purple">
                  {shippingFee === 0 ? "مجاني" : `${CURRENCY_SYMBOL}${shippingFee.toFixed(2)}`}
                </span>
              </div>
              <div className="border-t border-shopay-black/10 pt-3 flex items-center justify-between">
                <span className="font-bold text-shopay-black text-base">المجموع الكلي</span>
                <span className="font-bold text-shopay-purple text-xl">{CURRENCY_SYMBOL}{grandTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
