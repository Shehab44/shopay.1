/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { Suspense, useState } from "react";
import { signIn, getSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck, Mail, Lock, Loader2, AlertTriangle, Eye, EyeOff } from "lucide-react";
import { getDefaultAdminRoute, isStaffRole, normalizeRole } from "@/lib/roles";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawCallback = searchParams.get("callbackUrl") || "";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("يرجى إدخال بريد إلكتروني إداري صحيح.");
      return;
    }

    setLoading(true);
    try {
      const res = await signIn("credentials", {
        loginType: "staff",
        email: trimmedEmail,
        password,
        redirect: false,
      });

      if (res?.error) {
        setError(res.error);
        setLoading(false);
        return;
      }

      const session = await getSession();
      const role = normalizeRole((session?.user as any)?.role);

      if (!isStaffRole(role)) {
        setError("هذا الحساب لا يملك صلاحية الدخول إلى لوحة الإدارة.");
        setLoading(false);
        return;
      }

      const safeCallback =
        rawCallback.startsWith("/admin") && rawCallback !== "/admin/login"
          ? rawCallback
          : getDefaultAdminRoute(role);

      router.push(safeCallback);
      router.refresh();
    } catch {
      setError("حدث خطأ أثناء محاولة تسجيل الدخول. يرجى المحاولة مجدداً.");
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center bg-shopay-black px-4 py-12"
      dir="rtl"
    >
      <div className="w-full max-w-md bg-shopay-white rounded-3xl shadow-2xl border border-shopay-purple/20 overflow-hidden">
        {/* Brand Top Bar */}
        <div className="bg-shopay-purple px-8 py-7 text-center text-white relative">
          <div className="w-16 h-16 rounded-2xl bg-amber-400 text-shopay-black flex items-center justify-center mx-auto mb-4 shadow-md">
            <ShieldCheck className="w-9 h-9" />
          </div>
          <h1 className="text-2xl font-black tracking-wide">بوابة الإدارة — SHOPAY</h1>
          <p className="text-white/80 text-xs font-semibold mt-1.5">
            الدخول محصور بالإدارة والموظفين عبر البريد الإلكتروني الرسمي فقط
          </p>
        </div>

        <div className="p-8">
          {error && (
            <div className="mb-6 p-3.5 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl font-bold flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} autoComplete="off" className="space-y-5">
            <div>
              <label className="block text-sm font-bold text-shopay-black mb-1.5">
                البريد الإلكتروني
              </label>
              <div className="relative">
                <Mail className="w-5 h-5 text-shopay-black/40 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  dir="ltr"
                  autoComplete="off"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full pr-11 pl-4 py-3 rounded-xl border border-shopay-gray-light bg-shopay-gray-light/50 text-shopay-black text-left focus:outline-none focus:ring-2 focus:ring-shopay-purple/50 focus:bg-white transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-shopay-black mb-1.5">
                كلمة المرور
              </label>
              <div className="relative">
                <Lock className="w-5 h-5 text-shopay-black/40 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••"
                  className="w-full pr-11 pl-11 py-3 rounded-xl border border-shopay-gray-light bg-shopay-gray-light/50 text-shopay-black focus:outline-none focus:ring-2 focus:ring-shopay-purple/50 focus:bg-white transition-all"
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
              className="w-full py-3.5 rounded-xl font-black text-white bg-shopay-purple hover:bg-shopay-black transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 shadow-sm"
            >
              {loading && <Loader2 className="w-5 h-5 animate-spin" />}
              <span>{loading ? "جاري التحقق..." : "تسجيل الدخول للوحة الإدارة"}</span>
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-shopay-gray-light text-center text-xs text-shopay-black/50">
            هذه البوابة محمية بنظام حظر تلقائي بعد 5 محاولات دخول فاشلة لمدة 15 دقيقة.
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-shopay-black text-white">
          <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
        </div>
      }
    >
      <AdminLoginForm />
    </Suspense>
  );
}
