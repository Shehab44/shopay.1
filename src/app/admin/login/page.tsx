/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { Suspense, useState } from "react";
import { signIn, getSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Mail, Lock, Loader2, AlertTriangle, Eye, EyeOff } from "lucide-react";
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
      setError("حدث خطأ أثناء محاولة تسجيل الدخول.");
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 py-10 font-sans"
      dir="rtl"
    >
      <div className="w-full max-w-sm bg-white rounded-lg border border-[#EAE4DC] overflow-hidden">
        <div className="px-6 py-5 border-b border-[#EAE4DC] bg-[#FAF7F2]">
          <div className="flex items-center gap-2.5 mb-1">
            <span className="w-7 h-7 rounded-md bg-[var(--brand-primary)] text-white font-extrabold text-sm flex items-center justify-center">
              ن
            </span>
            <div>
              <div className="text-sm font-extrabold text-[#1C1917] leading-none">
                شركة النور
              </div>
              <div className="text-[10px] font-bold text-[#B87333] tracking-[0.18em] mt-0.5" dir="ltr">
                AL-NOOR ADMIN
              </div>
            </div>
          </div>
          <p className="text-xs text-[#57534E] mt-2">
            الدخول محصور بالإدارة والموظفين عبر البريد الإلكتروني الرسمي فقط.
          </p>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-md font-semibold flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                البريد الإلكتروني
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#57534E] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  dir="ltr"
                  autoComplete="off"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@alnoor-lb.com"
                  className="w-full pr-9 pl-3 py-2 rounded-md border border-[#EAE4DC] bg-white text-[#1C1917] text-sm text-left focus:outline-none focus:border-[var(--brand-primary)]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                كلمة المرور
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#57534E] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••"
                  className="w-full pr-9 pl-9 py-2 rounded-md border border-[#EAE4DC] bg-white text-[#1C1917] text-sm focus:outline-none focus:border-[var(--brand-primary)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                  title={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#57534E] hover:text-[var(--brand-primary)] cursor-pointer p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-md font-semibold text-sm text-white bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{loading ? "جاري التحقق..." : "تسجيل الدخول"}</span>
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-[#EAE4DC] text-center text-[11px] text-[#57534E]">
            حظر تلقائي لمدة 15 دقيقة بعد 5 محاولات دخول فاشلة.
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
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[var(--brand-primary)]" />
        </div>
      }
    >
      <AdminLoginForm />
    </Suspense>
  );
}
