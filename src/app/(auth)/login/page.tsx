"use client";

import { Suspense, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ShoppingBag,
  CheckCircle2,
  Loader2,
  Eye,
  EyeOff,
  AlertCircle,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

function CustomerLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawCallback = searchParams.get("callbackUrl") || "/";
  const registered = searchParams.get("registered") === "true";
  const passwordReset = searchParams.get("passwordReset") === "true";
  const passwordChanged = searchParams.get("passwordChanged") === "true";

  // Allow safe internal storefront redirects only (never /admin)
  const safeCallback =
    rawCallback.startsWith("/") &&
    !rawCallback.startsWith("//") &&
    !rawCallback.startsWith("/admin")
      ? rawCallback
      : "/";

  const isFromCheckout = safeCallback.startsWith("/checkout");

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const cleanId = identifier.trim();
    if (!cleanId || !password) {
      setError("يرجى إدخال رقم الهاتف أو البريد الإلكتروني وكلمة المرور.");
      return;
    }

    setShowPassword(false);
    setLoading(true);

    const res = await signIn("credentials", {
      loginType: "customer",
      identifier: cleanId,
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
    <div
      className="min-h-[82vh] flex items-center justify-center px-4 py-10 sm:py-14"
      dir="rtl"
    >
      <div className="w-full max-w-md rounded-2xl bg-white border border-stone-200/80 shadow-[0_6px_28px_rgba(28,25,23,0.05)] overflow-hidden">
        {/* Brand Header */}
        <div className="px-6 sm:px-8 pt-7 pb-6 bg-[#FAF6F2] border-b border-stone-200/80 text-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center mb-4"
            aria-label="ALNOOR STORE"
          >
            <BrandLogo size="md" theme="light" />
          </Link>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#1C1917]">
            تسجيل دخول الزبائن
          </h1>
          <p className="text-xs sm:text-sm text-[#57534E] mt-1">
            ادخل برقم هاتفك اللبناني أو بريدك الإلكتروني لمتابعة طلباتك
          </p>
        </div>

        <div className="p-6 sm:p-8">
          {isFromCheckout && (
            <div className="mb-5 p-4 bg-[#FAF6F2] border border-[#B87333]/40 rounded-xl text-[#1C1917] text-sm flex items-start gap-3">
              <ShoppingBag className="w-5 h-5 text-[#B87333] shrink-0 mt-0.5" />
              <div>
                <div className="font-extrabold text-xs sm:text-sm mb-0.5">
                  لتثبيت طلبك وإتمام الشراء
                </div>
                <p className="text-xs text-[#57534E] leading-relaxed">
                  يرجى تسجيل الدخول، أو{" "}
                  <Link
                    href={registerHref}
                    className="font-extrabold text-[#5C4033] underline hover:text-[#B87333]"
                  >
                    إنشاء حساب مجاني
                  </Link>{" "}
                  خلال ثوانٍ مع بقاء سلتك محفوظة.
                </p>
              </div>
            </div>
          )}

          {registered && (
            <div className="mb-5 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm rounded-xl font-bold flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>تم إنشاء حسابك بنجاح! يمكنك الآن تسجيل الدخول.</span>
            </div>
          )}

          {passwordReset && (
            <div className="mb-5 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm rounded-xl font-bold flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>
                تم تعيين كلمة المرور الجديدة بنجاح. سجّل الدخول الآن بكلمتك الجديدة.
              </span>
            </div>
          )}

          {passwordChanged && (
            <div className="mb-5 p-3.5 bg-[#FAF6F2] border border-[#B87333]/40 text-[#5C4033] text-xs sm:text-sm rounded-xl font-bold flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0 text-[#B87333]" />
              <span>
                تم تحديث كلمة المرور وإغلاق الجلسات السابقة. يرجى تسجيل الدخول مجدداً.
              </span>
            </div>
          )}

          {error && (
            <div className="mb-5 p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm rounded-xl font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form
            method="post"
            onSubmit={handleSubmit}
            noValidate
            autoComplete="on"
            className="space-y-4"
          >
            <div>
              <label
                htmlFor="customer-identifier"
                className="block text-xs sm:text-sm font-bold text-[#1C1917] mb-1.5"
              >
                رقم الهاتف أو البريد الإلكتروني
              </label>
              <input
                id="customer-identifier"
                name="username"
                type="text"
                dir="ltr"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="alnoor-input text-left"
                placeholder="email@example.com أو 03 123 456"
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="customer-password"
                  className="block text-xs sm:text-sm font-bold text-[#1C1917]"
                >
                  كلمة المرور
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-bold text-[#B87333] hover:text-[#5C4033] hover:underline transition-colors"
                >
                  نسيت كلمة المرور؟
                </Link>
              </div>
              <div className="relative">
                <input
                  id="customer-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="alnoor-input pl-11"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"
                  }
                  title={
                    showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"
                  }
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#57534E] hover:text-[#5C4033] transition-colors cursor-pointer p-1"
                >
                  {showPassword ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="alnoor-btn-primary w-full h-12 text-sm mt-2"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{loading ? "جاري الدخول..." : "تسجيل الدخول"}</span>
            </button>
          </form>

          <div className="mt-6 text-center text-xs sm:text-sm text-[#57534E] border-t pt-5 border-stone-100">
            ليس لديك حساب بعد؟{" "}
            <Link
              href={registerHref}
              className="font-extrabold text-[#5C4033] hover:text-[#B87333] hover:underline transition-colors"
            >
              أنشئ حساباً مجانياً الآن
            </Link>
          </div>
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
          <Loader2 className="w-8 h-8 animate-spin text-[#5C4033]" />
        </div>
      }
    >
      <CustomerLoginForm />
    </Suspense>
  );
}
