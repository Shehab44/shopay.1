"use client";

import { Suspense, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { UserPlus, Loader2, ShoppingBag, Eye, EyeOff } from "lucide-react";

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

    if (password.length < 6) {
      setError("يجب أن تتكون كلمة المرور من 6 أحرف على الأقل");
      return;
    }

    if (password !== confirmPassword) {
      setError("كلمة المرور وتأكيد كلمة المرور غير متطابقتين");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.trim(),
          password,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "تعذّر إنشاء الحساب");
      }

      // Auto sign-in immediately as a customer and return to callbackUrl (e.g. /checkout)
      const signInRes = await signIn("credentials", {
        loginType: "customer",
        phone: data.phone || phone.trim(),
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
    <div className="min-h-[80vh] flex items-center justify-center bg-shopay-gray-light/30 px-4 py-10" dir="rtl">
      <div className="bg-shopay-white p-8 rounded-2xl shadow-sm border border-shopay-gray-light w-full max-w-md">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-shopay-purple/10 rounded-full flex items-center justify-center mx-auto mb-4 text-shopay-purple">
            <UserPlus className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-shopay-black">إنشاء حساب جديد مجاناً</h1>
          <p className="text-shopay-black/60 text-sm mt-1.5">
            تسجيل فوري برقم هاتفك اللبناني لتثبيت الطلبات ومتابعتها بسهولة
          </p>
        </div>

        {isFromCheckout && (
          <div className="mb-5 p-3.5 bg-amber-400/20 border border-amber-400 rounded-xl text-shopay-black text-xs font-bold flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-shopay-purple shrink-0" />
            <span>بعد إنشاء الحساب ستعود مباشرة إلى صفحة إتمام الشراء مع بقاء سلتك محفوظة.</span>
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
              الاسم الكامل <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              autoComplete="off"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full p-3 rounded-xl border border-shopay-gray-light focus:outline-none focus:ring-2 focus:ring-shopay-purple/50 bg-shopay-gray-light/50"
              placeholder="الاسم الثلاثي"
              required
              minLength={2}
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-shopay-black mb-1.5">
              رقم الهاتف اللبناني <span className="text-red-500">*</span>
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
            <p className="text-xs text-shopay-black/50 mt-1">
              يُستخدم لتسجيل الدخول وتأكيد التوصيل مع فريق متجر النور.
            </p>
          </div>

          <div>
            <label className="block text-sm font-bold text-shopay-black mb-1.5">
              كلمة المرور <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full p-3 pl-11 rounded-xl border border-shopay-gray-light focus:outline-none focus:ring-2 focus:ring-shopay-purple/50 bg-shopay-gray-light/50"
                placeholder="6 أحرف على الأقل"
                required
                minLength={6}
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

          <div>
            <label className="block text-sm font-bold text-shopay-black mb-1.5">
              تأكيد كلمة المرور <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full p-3 pl-11 rounded-xl border border-shopay-gray-light focus:outline-none focus:ring-2 focus:ring-shopay-purple/50 bg-shopay-gray-light/50"
                placeholder="أعد كتابة كلمة المرور"
                required
                minLength={6}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={showConfirmPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                title={showConfirmPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-shopay-black/50 hover:text-shopay-purple transition-colors cursor-pointer p-1"
              >
                {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl font-bold text-white transition-colors mt-2 bg-shopay-purple hover:bg-shopay-black disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="w-5 h-5 animate-spin" />}
            <span>{loading ? "جاري إنشاء الحساب..." : "إنشاء الحساب والمتابعة"}</span>
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-shopay-black/70 border-t pt-6 border-shopay-gray-light">
          لديك حساب مسبقاً؟{" "}
          <Link href={loginHref} className="font-black text-shopay-purple hover:underline">
            تسجيل الدخول
          </Link>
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
          <Loader2 className="w-8 h-8 animate-spin text-shopay-purple" />
        </div>
      }
    >
      <CustomerRegisterForm />
    </Suspense>
  );
}
