"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import { buildWhatsAppUrl } from "@/lib/social-links";
import { useCartStore } from "@/lib/store/cartStore";
import { useStoreSettings } from "@/components/providers/StoreSettingsProvider";
import ProductImage from "@/components/ui/ProductImage";
import { WhatsAppIcon } from "@/components/layout/SocialIcons";
import {
  CheckCircle,
  AlertTriangle,
  Loader2,
  Truck,
  Lock,
  LogIn,
  UserPlus,
  ChevronLeft,
} from "lucide-react";
import { isStaffRole, normalizeRole } from "@/lib/roles";

const emptySubscribe = () => () => {};

interface SessionUserExtended {
  name?: string | null;
  phone?: string | null;
  role?: string | null;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const { items, getTotalPrice, clearCart } = useCartStore();
  const { defaultShippingFee, whatsappNumber } = useStoreSettings();

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [createdOrderId, setCreatedOrderId] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  const sessionUser = session?.user as SessionUserExtended | undefined;
  const sessionName = sessionUser?.name || "";
  const sessionPhone = sessionUser?.phone || "";

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    city: "",
    address: "",
    notes: "",
  });

  const resolvedName = formData.name || sessionName;
  const resolvedPhone = formData.phone || sessionPhone;

  // Redirect unauthenticated guests to /login?callbackUrl=/checkout
  useEffect(() => {
    if (!isClient) return;
    if (status === "unauthenticated") {
      router.replace("/login?callbackUrl=/checkout");
      return;
    }
    if (status === "authenticated" && items.length === 0 && !success) {
      router.push("/cart");
    }
  }, [isClient, status, items.length, router, success]);

  const subtotal = getTotalPrice();
  const shippingFee = Math.max(0, Number(defaultShippingFee) || 0);
  const grandTotal = subtotal + shippingFee;

  const canSubmit =
    !loading &&
    Boolean(resolvedName.trim()) &&
    Boolean(resolvedPhone.trim()) &&
    Boolean(formData.city.trim()) &&
    Boolean(formData.address.trim());

  const handleSubmit = async (
    e: React.FormEvent,
    viaWhatsapp: boolean = false
  ) => {
    e.preventDefault();
    if (items.length === 0 || !canSubmit) return;

    setLoading(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/v1/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: resolvedName.trim(),
          phone: resolvedPhone.trim(),
          city: formData.city.trim(),
          address: formData.address.trim(),
          notes: formData.notes.trim(),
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
        typeof data.total === "number"
          ? data.total
          : finalSubtotal + finalShipping;

      if (viaWhatsapp) {
        const lines: string[] = [
          `*طلب جديد من ALNOOR STORE*`,
          ...(data.orderId ? [`رقم الطلب: #${data.orderId}`] : []),
          `الاسم: ${resolvedName.trim()}`,
          `الهاتف: ${resolvedPhone.trim()}`,
          `المدينة: ${formData.city.trim()}`,
          `العنوان: ${formData.address.trim()}`,
          ...(formData.notes.trim()
            ? [`ملاحظات: ${formData.notes.trim()}`]
            : []),
          "",
          "*المنتجات:*",
          ...items.map(
            (item) =>
              `- ${item.nameAr} (${item.matCode}) × ${item.quantity} = ${CURRENCY_SYMBOL}${(item.price * item.quantity).toFixed(2)}`
          ),
          "",
          `المجموع الفرعي: ${CURRENCY_SYMBOL}${finalSubtotal.toFixed(2)}`,
          `رسوم التوصيل: ${
            finalShipping === 0
              ? "مجاني"
              : `${CURRENCY_SYMBOL}${finalShipping.toFixed(2)}`
          }`,
          `*الإجمالي النهائي: ${CURRENCY_SYMBOL}${finalTotal.toFixed(2)}*`,
        ];

        const waUrl = buildWhatsAppUrl(whatsappNumber, lines.join("\n"));
        window.open(waUrl, "_blank", "noopener,noreferrer");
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

  if (!isClient || status === "loading") {
    return (
      <div className="container mx-auto px-4 py-28 flex flex-col items-center justify-center text-center">
        <Loader2 className="w-10 h-10 text-[#5C4033] animate-spin mb-3" />
        <p className="text-sm font-bold text-[#57534E]">
          جاري التحقق من الحساب...
        </p>
      </div>
    );
  }

  if (status === "unauthenticated" || !sessionUser) {
    return (
      <div className="container mx-auto px-4 py-16 sm:py-20">
        <div className="max-w-lg mx-auto rounded-2xl bg-white border border-stone-200/80 p-7 sm:p-9 text-center flex flex-col items-center shadow-[0_2px_12px_rgba(28,25,23,0.03)]">
          <div className="w-16 h-16 rounded-2xl bg-[#FAF6F2] border border-stone-200/80 text-[#B87333] flex items-center justify-center mb-5">
            <Lock className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#1C1917] mb-3">
            سجّل دخولك لتثبيت الطلب
          </h1>
          <p className="text-sm text-[#57534E] mb-7 leading-relaxed">
            لضمان حماية طلباتك ومتابعة حالة التوصيل، يرجى تسجيل الدخول أو إنشاء حساب مجاني خلال ثوانٍ لتثبيت الطلب.
          </p>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full">
            <Link
              href="/login?callbackUrl=/checkout"
              className="alnoor-btn-primary flex-1 h-12 px-5 text-sm"
            >
              <LogIn className="w-4 h-4" />
              <span>تسجيل الدخول</span>
            </Link>
            <Link
              href="/register?callbackUrl=/checkout"
              className="alnoor-btn-secondary flex-1 h-12 px-5 text-sm"
            >
              <UserPlus className="w-4 h-4 text-[#B87333]" />
              <span>إنشاء حساب مجاني</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const currentRole = normalizeRole(sessionUser.role);
  if (isStaffRole(currentRole)) {
    return (
      <div className="container mx-auto px-4 py-16 sm:py-20">
        <div className="max-w-lg mx-auto rounded-2xl bg-white border border-stone-200/80 p-7 sm:p-9 text-center flex flex-col items-center shadow-[0_2px_12px_rgba(28,25,23,0.03)]">
          <div className="w-16 h-16 rounded-2xl bg-[#FAF6F2] border border-stone-200/80 text-[#B87333] flex items-center justify-center mb-5">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#1C1917] mb-3">
            أنت مسجّل الدخول بحساب إداري
          </h1>
          <p className="text-sm text-[#57534E] mb-7 leading-relaxed">
            للفصل الأمني بين بوابة الإدارة وبوابة الزبائن، لا يمكن تثبيت طلبات الشراء من حساب موظف. يرجى تسجيل الخروج ثم الدخول بحساب زبون.
          </p>
          <button
            type="button"
            onClick={() =>
              signOut({ callbackUrl: "/login?callbackUrl=/checkout" })
            }
            className="alnoor-btn-primary px-7 h-12 text-sm"
          >
            تسجيل الخروج والدخول كزبون
          </button>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="container mx-auto px-4 py-16 sm:py-24">
        <div className="max-w-lg mx-auto rounded-2xl bg-white border border-stone-200/80 p-7 sm:p-10 text-center flex flex-col items-center shadow-[0_2px_12px_rgba(28,25,23,0.03)]">
          <div className="w-20 h-20 rounded-2xl bg-[#FAF6F2] border border-stone-200/80 flex items-center justify-center mb-5">
            <CheckCircle className="w-10 h-10 text-[#5C4033]" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1C1917] mb-3">
            تم استلام طلبك بنجاح
          </h1>
          {createdOrderId && (
            <div className="bg-[#FAF6F2] border border-[#B87333]/40 text-[#5C4033] font-extrabold text-base px-5 py-1.5 rounded-full mb-4 tabular-nums">
              رقم طلبك: #{createdOrderId}
            </div>
          )}
          <p className="text-sm text-[#57534E] mb-7 max-w-md leading-relaxed">
            شكراً لتسوقك من{" "}
            <span dir="ltr" className="font-bold text-[#1C1917]">
              ALNOOR STORE
            </span>
            . سيتواصل فريقنا معك قريباً لتأكيد الطلب وتحديد موعد التوصيل.
          </p>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full">
            <Link
              href={
                createdOrderId
                  ? `/track-order?orderId=${createdOrderId}`
                  : "/track-order"
              }
              className="alnoor-btn-primary flex-1 h-12 px-6 text-sm"
            >
              <Truck className="w-4 h-4" />
              <span>تتبع طلبك الآن</span>
            </Link>
            <Link
              href="/account/orders"
              className="alnoor-btn-secondary flex-1 h-12 px-6 text-sm"
            >
              طلباتي
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-28 flex flex-col items-center justify-center text-center">
        <Loader2 className="w-10 h-10 text-[#5C4033] animate-spin mb-3" />
        <p className="text-sm font-bold text-[#57534E]">
          جاري التحويل للسلة...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-[75vh] py-6 sm:py-8 md:py-10 w-full overflow-x-clip">
      <div className="container mx-auto px-4">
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
          <Link
            href="/cart"
            className="hover:text-[#5C4033] font-semibold transition-colors"
          >
            السلة
          </Link>
          <ChevronLeft className="w-3.5 h-3.5 text-stone-300" />
          <span className="text-[#1C1917] font-bold">إتمام الشراء</span>
        </nav>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1C1917] mb-6 sm:mb-8">
          إتمام الشراء
        </h1>

        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
          {/* Delivery Form Card */}
          <div className="flex-1 min-w-0 w-full">
            <form
              onSubmit={(e) => handleSubmit(e, false)}
              className="rounded-2xl bg-white border border-stone-200/80 p-5 sm:p-7 md:p-8 shadow-[0_2px_12px_rgba(28,25,23,0.03)]"
            >
              <h2 className="text-lg sm:text-xl font-extrabold text-[#1C1917] mb-6 border-b border-stone-100 pb-4">
                بيانات التوصيل
              </h2>

              {errorMsg && (
                <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl flex items-center gap-2.5 mb-6">
                  <AlertTriangle className="w-5 h-5 shrink-0" />
                  <span className="text-xs sm:text-sm font-semibold">
                    {errorMsg}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 mb-5">
                <div>
                  <label className="block text-[#1C1917] text-xs sm:text-sm font-bold mb-2">
                    الاسم الكامل <span className="text-[#B87333]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={resolvedName}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="alnoor-input"
                    placeholder="الاسم الثلاثي"
                  />
                </div>
                <div>
                  <label className="block text-[#1C1917] text-xs sm:text-sm font-bold mb-2">
                    رقم الهاتف <span className="text-[#B87333]">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    dir="ltr"
                    value={resolvedPhone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                    className="alnoor-input text-left"
                    placeholder="+961 XX XXX XXX"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5 mb-5">
                <div className="sm:col-span-1">
                  <label className="block text-[#1C1917] text-xs sm:text-sm font-bold mb-2">
                    المدينة / المحافظة <span className="text-[#B87333]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.city}
                    onChange={(e) =>
                      setFormData({ ...formData, city: e.target.value })
                    }
                    className="alnoor-input"
                    placeholder="البقاع / عنجر / بيروت"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[#1C1917] text-xs sm:text-sm font-bold mb-2">
                    عنوان التوصيل بالتفصيل{" "}
                    <span className="text-[#B87333]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.address}
                    onChange={(e) =>
                      setFormData({ ...formData, address: e.target.value })
                    }
                    className="alnoor-input"
                    placeholder="المنطقة، الشارع، البناية، الطابق..."
                  />
                </div>
              </div>

              <div className="mb-7">
                <label className="block text-[#1C1917] text-xs sm:text-sm font-bold mb-2">
                  ملاحظات إضافية (اختياري)
                </label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={(e) =>
                    setFormData({ ...formData, notes: e.target.value })
                  }
                  className="alnoor-input resize-none"
                  placeholder="أي تعليمات خاصة بالتوصيل؟"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-3 border-t border-stone-100 pt-6">
                <button
                  type="submit"
                  disabled={!canSubmit}
                  className="alnoor-btn-primary flex-1 h-12 sm:h-13 px-6 text-sm"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{loading ? "جاري الإرسال..." : "تأكيد الطلب"}</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => handleSubmit(e, true)}
                  disabled={!canSubmit}
                  className="alnoor-btn-secondary flex-1 h-12 sm:h-13 px-6 text-sm"
                >
                  <WhatsAppIcon className="w-4 h-4 text-[#B87333]" />
                  <span>تأكيد عبر واتساب</span>
                </button>
              </div>
            </form>
          </div>

          {/* Warm Order Summary Sidebar (#FAF6F2) */}
          <div className="w-full lg:w-96 shrink-0">
            <div className="rounded-2xl bg-[#FAF6F2] border border-stone-200/80 p-5 sm:p-6 sticky top-28">
              <h3 className="font-extrabold text-[#1C1917] text-base sm:text-lg mb-4 pb-3 border-b border-stone-200/80">
                ملخص الطلب ({items.length})
              </h3>

              <div className="space-y-3.5 mb-5 max-h-[38vh] overflow-y-auto pl-1">
                {items.map((item) => (
                  <div
                    key={item.productId}
                    className="flex gap-3 items-center border-b border-stone-200/60 pb-3 last:border-0 last:pb-0"
                  >
                    <div className="w-14 h-14 aspect-square bg-[#F7F3EF] rounded-xl border border-stone-200/80 shrink-0 overflow-hidden relative">
                      <ProductImage
                        matCode={item.matCode}
                        databaseImageUrl={item.mainImageUrl}
                        alt={item.nameAr}
                        fill
                        className="object-contain p-1"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-[#1C1917] line-clamp-1">
                        {item.nameAr}
                      </div>
                      <div className="text-[11px] text-[#57534E] mt-0.5 tabular-nums">
                        الكمية: {item.quantity} × {item.price.toFixed(2)}{" "}
                        {CURRENCY_SYMBOL}
                      </div>
                    </div>
                    <div className="text-[#5C4033] font-extrabold text-sm shrink-0 tabular-nums">
                      {(item.price * item.quantity).toFixed(2)}{" "}
                      {CURRENCY_SYMBOL}
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-stone-200/80 pt-4 space-y-2.5 text-sm">
                <div className="flex items-center justify-between text-[#57534E]">
                  <span>المجموع الفرعي</span>
                  <span className="font-bold text-[#1C1917] tabular-nums">
                    {subtotal.toFixed(2)} {CURRENCY_SYMBOL}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#57534E]">
                  <span>رسوم التوصيل</span>
                  <span className="font-bold text-[#5C4033] tabular-nums">
                    {shippingFee === 0
                      ? "مجاني"
                      : `${shippingFee.toFixed(2)} ${CURRENCY_SYMBOL}`}
                  </span>
                </div>
                <div className="border-t border-stone-200/80 pt-3 flex items-center justify-between">
                  <span className="font-extrabold text-[#1C1917] text-base">
                    المجموع الكلي
                  </span>
                  <span className="font-extrabold text-[#5C4033] text-xl tabular-nums">
                    {grandTotal.toFixed(2)} {CURRENCY_SYMBOL}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
