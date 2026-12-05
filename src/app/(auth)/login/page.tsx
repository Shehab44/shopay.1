"use client";

import { Suspense, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { LogIn, ShoppingBag, CheckCircle2, Loader2, Eye, EyeOff } from "lucide-react";

function CustomerLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawCallback = searchParams.get("callbackUrl") || "/";
  const registered = searchParams.get("registered") === "true";

  // Allow safe internal storefront redirects only (never /admin)
  const safeCallback =
    rawCallback.startsWith("/") &&
    !rawCallback.startsWith("//") &&
    !rawCallback.startsWith("/admin")
      ? rawCallback
      : "/";

  const isFromCheckout = safeCallback.startsWith("/checkout");

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const res = await signIn("credentials", {
      loginType: "customer",
      phone: phone.trim(),
      password,
      redirect: false,
    });

    setLoading(false);

    if (res?.error) {
      setError(res.error);
    } else {
      router.push(safeCallback);
      router.refresh();
    }
  };

  const registerHref =
    safeCallback !== "/"
      ? `/register?callbackUrl=${encodeURIComponent(safeCallback)}`
      : "/register";

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-shopay-gray-light/30 px-4 py-10" dir="rtl">
      <div className="bg-shopay-white p-8 rounded-2xl shadow-sm border border-shopay-gray-light w-full max-w-md">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-shopay-purple/10 rounded-full flex items-center justify-center mx-auto mb-4 text-shopay-purple">
            <LogIn className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-shopay-black">تسجيل دخول الزبائن</h1>
          <p className="text-shopay-black/60 text-sm mt-1.5">
            أهلاً بك مجدداً في متجر شركة النور — SHOPAY
          </p>
        </div>

        {isFromCheckout && (
          <div className="mb-5 p-4 bg-amber-400/20 border border-amber-400 rounded-xl text-shopay-black text-sm flex items-start gap-3">
            <ShoppingBag className="w-5 h-5 text-shopay-purple shrink-0 mt-0.5" />
            <div>
              <div className="font-black mb-0.5">لتثبيت طلبك وإتمام الشراء</div>
              <p className="text-xs text-shopay-black/80 leading-relaxed">
                يرجى تسجيل الدخول برقم هاتفك، أو{" "}
                <Link href={registerHref} className="font-black text-shopay-purple underline">
                  إنشاء حساب مجاني
                </Link>{" "}
                خلال ثوانٍ لتتمكن من تثبيت الطلب ومتابعته.
              </p>
            </div>
          </div>
        )}

        {registered && (
          <div className="mb-5 p-3.5 bg-shopay-purple/10 border border-shopay-purple/30 text-shopay-purple text-sm rounded-xl font-bold flex items-center justify-center gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>تم إنشاء حسابك بنجاح! يمكنك الآن تسجيل الدخول.</span>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 bg-red-100 text-red-700 text-sm rounded-xl font-semibold text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-shopay-black mb-1.5">
              رقم الهاتف اللبناني
            </label>
            <input
              type="tel"
              dir="ltr"
              autoComplete="off"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full p-3 rounded-xl border border-shopay-gray-light focus:outline-none focus:ring-2 focus:ring-shopay-purple/50 bg-shopay-gray-light/50 text-left"
              placeholder="+961 70 123 456 أو 03 123 456"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-shopay-black mb-1.5">
              كلمة المرور
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full p-3 pl-11 rounded-xl border border-shopay-gray-light focus:outline-none focus:ring-2 focus:ring-shopay-purple/50 bg-shopay-gray-light/50"
                placeholder="••••••••"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                title={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-shopay-black/50 hover:text-shopay-purple transition-colors cursor-pointer p-1"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl font-bold text-white transition-colors mt-2 bg-shopay-purple hover:bg-shopay-black disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="w-5 h-5 animate-spin" />}
            <span>{loading ? "جاري الدخول..." : "دخول"}</span>
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-shopay-black/70 border-t pt-6 border-shopay-gray-light">
          ليس لديك حساب بعد؟{" "}
          <Link href={registerHref} className="font-black text-shopay-purple hover:underline">
            أنشئ حساباً مجانياً الآن
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[80vh] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-shopay-purple" />
        </div>
      }
    >
      <CustomerLoginForm />
    </Suspense>
  );
}
