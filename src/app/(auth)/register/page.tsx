"use client";

import { Suspense, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Loader2,
  ShoppingBag,
  Eye,
  EyeOff,
  AlertCircle,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

function CustomerRegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawCallback = searchParams.get("callbackUrl") || "/";

  const safeCallback =
    rawCallback.startsWith("/") &&
    !rawCallback.startsWith("//") &&
    !rawCallback.startsWith("/admin")
      ? rawCallback
      : "/";

  const isFromCheckout = safeCallback.startsWith("/checkout");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("يرجى إدخال بريد إلكتروني صحيح.");
      return;
    }

    if (password.length < 6) {
      setError("يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.");
      return;
    }

    if (password !== confirmPassword) {
      setError("كلمة المرور وتأكيد كلمة المرور غير متطابقتين.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: cleanEmail,
          phone: phone.trim(),
          password,
        }),
      });

      const data: { error?: string; email?: string; phone?: string } =
        await res.json();
      if (!res.ok) {
        throw new Error(data.error || "تعذّر إنشاء الحساب");
      }

      // Auto sign-in immediately as a customer and return to callbackUrl
      const signInRes = await signIn("credentials", {
        loginType: "customer",
        identifier: data.email || cleanEmail,
        password,
        redirect: false,
      });

      if (signInRes?.error) {
        const loginRedirect =
          safeCallback !== "/"
            ? `/login?registered=true&callbackUrl=${encodeURIComponent(safeCallback)}`
            : "/login?registered=true";
        router.push(loginRedirect);
        return;
      }

      router.push(safeCallback);
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "حدث خطأ غير متوقع");
      setLoading(false);
    }
  };

  const loginHref =
    safeCallback !== "/"
      ? `/login?callbackUrl=${encodeURIComponent(safeCallback)}`
      : "/login";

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
            إنشاء حساب جديد مجاناً
          </h1>
          <p className="text-xs sm:text-sm text-[#57534E] mt-1">
            لتثبيت الطلبات، حفظ عناوين التوصيل، واستلام تأكيدات الطلبات
          </p>
        </div>

        <div className="p-6 sm:p-8">
          {isFromCheckout && (
            <div className="mb-5 p-3.5 bg-[#FAF6F2] border border-[#B87333]/40 rounded-xl text-[#1C1917] text-xs font-bold flex items-center gap-2.5">
              <ShoppingBag className="w-5 h-5 text-[#B87333] shrink-0" />
              <span>
                بعد إنشاء الحساب ستعود مباشرة إلى صفحة إتمام الشراء مع بقاء سلتك محفوظة.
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
                htmlFor="reg-fullname"
                className="block text-xs sm:text-sm font-bold text-[#1C1917] mb-1.5"
              >
                الاسم الكامل <span className="text-[#B87333]">*</span>
              </label>
              <input
                id="reg-fullname"
                name="name"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="alnoor-input"
                placeholder="الاسم الثلاثي"
                required
                minLength={2}
              />
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="block text-xs sm:text-sm font-bold text-[#1C1917] mb-1.5"
              >
                البريد الإلكتروني <span className="text-[#B87333]">*</span>
              </label>
              <input
                id="reg-email"
                name="email"
                type="email"
                dir="ltr"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="alnoor-input text-left"
                placeholder="name@example.com"
                required
              />
              <p className="text-[11px] text-[#57534E] mt-1">
                يُستخدم لتأكيد طلباتك واستعادة كلمة المرور عبر رمز التحقق (OTP).
              </p>
            </div>

            <div>
              <label
                htmlFor="reg-phone"
                className="block text-xs sm:text-sm font-bold text-[#1C1917] mb-1.5"
              >
                رقم الهاتف اللبناني <span className="text-[#B87333]">*</span>
              </label>
              <input
                id="reg-phone"
                name="tel"
                type="tel"
                dir="ltr"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="alnoor-input text-left"
                placeholder="+961 70 123 456 أو 03 123 456"
                required
              />
              <p className="text-[11px] text-[#57534E] mt-1">
                يُستخدم لتأكيد التوصيل مع فريق متجر النور.
              </p>
            </div>

            <div>
              <label
                htmlFor="reg-password"
                className="block text-xs sm:text-sm font-bold text-[#1C1917] mb-1.5"
              >
                كلمة المرور <span className="text-[#B87333]">*</span>
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  name="new-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="alnoor-input pl-11"
                  placeholder="6 أحرف على الأقل"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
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

            <div>
              <label
                htmlFor="reg-confirm-password"
                className="block text-xs sm:text-sm font-bold text-[#1C1917] mb-1.5"
              >
                تأكيد كلمة المرور <span className="text-[#B87333]">*</span>
              </label>
              <div className="relative">
                <input
                  id="reg-confirm-password"
                  name="confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="alnoor-input pl-11"
                  placeholder="أعد كتابة كلمة المرور"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={
                    showConfirmPassword
                      ? "إخفاء كلمة المرور"
                      : "إظهار كلمة المرور"
                  }
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#57534E] hover:text-[#5C4033] transition-colors cursor-pointer p-1"
                >
                  {showConfirmPassword ? (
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
              <span>
                {loading ? "جاري إنشاء الحساب..." : "إنشاء الحساب والمتابعة"}
              </span>
            </button>
          </form>

          <div className="mt-6 text-center text-xs sm:text-sm text-[#57534E] border-t pt-5 border-stone-100">
            لديك حساب مسبقاً؟{" "}
            <Link
              href={loginHref}
              className="font-extrabold text-[#5C4033] hover:text-[#B87333] hover:underline transition-colors"
            >
              تسجيل الدخول
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[80vh] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#5C4033]" />
        </div>
      }
    >
      <CustomerRegisterForm />
    </Suspense>
  );
}
