"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Mail,
  KeyRound,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

export default function ForgotPasswordPage() {
  const router = useRouter();

  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [infoMsg, setInfoMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const requestOtp = async (isResend: boolean) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg("يرجى إدخال بريد إلكتروني صحيح.");
      return;
    }

    setErrorMsg("");
    if (isResend) {
      setResending(true);
    } else {
      setLoading(true);
    }

    try {
      const res = await fetch("/api/auth/forgot-password/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
      });

      const data: {
        success?: boolean;
        message?: string;
        error?: string;
        cooldownSeconds?: number;
        retryAfterSeconds?: number;
      } = await res.json();

      if (!res.ok) {
        if (typeof data.retryAfterSeconds === "number" && data.retryAfterSeconds > 0) {
          setCooldown(data.retryAfterSeconds);
        }
        throw new Error(data.error || "تعذّر إرسال رمز التحقق");
      }

      setEmail(cleanEmail);
      setInfoMsg(
        data.message ||
          "إذا كان البريد الإلكتروني مسجّلاً لدينا، فقد أرسلنا رمز تحقق مكوّناً من 6 أرقام إلى بريدك الإلكتروني."
      );
      setCooldown(data.cooldownSeconds ?? 60);
      setStep(2);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "حدث خطأ غير متوقع");
    } finally {
      setLoading(false);
      setResending(false);
    }
  };

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await requestOtp(false);
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const cleanOtp = otp.replace(/\D/g, "").slice(0, 6);
    if (cleanOtp.length !== 6) {
      setErrorMsg("يرجى إدخال رمز التحقق المكوّن من 6 أرقام.");
      return;
    }

    if (newPassword.length < 6) {
      setErrorMsg("يجب أن تتكون كلمة المرور الجديدة من 6 أحرف على الأقل.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg("كلمة المرور الجديدة وتأكيدها غير متطابقتين.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp: cleanOtp,
          newPassword,
        }),
      });

      const data: { success?: boolean; error?: string } = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "تعذّر إعادة تعيين كلمة المرور");
      }

      router.push("/login?passwordReset=true");
      router.refresh();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "حدث خطأ غير متوقع");
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-[82vh] flex items-center justify-center px-4 py-10 sm:py-14"
      dir="rtl"
    >
      <div className="w-full max-w-md rounded-2xl bg-white border border-stone-200/80 shadow-[0_6px_28px_rgba(28,25,23,0.05)] overflow-hidden">
        {/* Header */}
        <div className="px-6 sm:px-8 pt-7 pb-6 bg-[#FAF6F2] border-b border-stone-200/80 text-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center mb-4"
            aria-label="ALNOOR STORE"
          >
            <BrandLogo size="md" theme="light" />
          </Link>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#1C1917]">
            استعادة كلمة المرور
          </h1>
          <p className="text-xs sm:text-sm text-[#57534E] mt-1">
            {step === 1
              ? "أدخل بريدك الإلكتروني المسجّل لاستلام رمز التحقق (OTP)"
              : "أدخل رمز التحقق المكوّن من 6 أرقام ثم عيّن كلمة مرور جديدة"}
          </p>

          {/* Step Indicator */}
          <div className="flex items-center justify-center gap-2 mt-4">
            <span
              className={`h-1.5 w-12 rounded-full transition-colors ${
                step === 1 ? "bg-[#5C4033]" : "bg-[#B87333]"
              }`}
            />
            <span
              className={`h-1.5 w-12 rounded-full transition-colors ${
                step === 2 ? "bg-[#5C4033]" : "bg-stone-200"
              }`}
            />
          </div>
        </div>

        <div className="p-6 sm:p-8">
          {infoMsg && (
            <div className="mb-5 p-3.5 bg-[#FAF6F2] border border-[#B87333]/40 text-[#5C4033] text-xs sm:text-sm rounded-xl font-semibold flex items-start gap-2 leading-relaxed">
              <CheckCircle2 className="w-5 h-5 shrink-0 text-[#B87333] mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="mb-5 p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm rounded-xl font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {step === 1 ? (
            <form onSubmit={handleRequestSubmit} noValidate autoComplete="on" className="space-y-4">
              <div>
                <label
                  htmlFor="forgot-email"
                  className="block text-xs sm:text-sm font-bold text-[#1C1917] mb-1.5"
                >
                  البريد الإلكتروني
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#57534E] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="forgot-email"
                    name="email"
                    type="email"
                    dir="ltr"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="alnoor-input pr-10 text-left"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="alnoor-btn-primary w-full h-12 text-sm"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{loading ? "جاري الإرسال..." : "إرسال رمز التحقق"}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleResetSubmit} noValidate autoComplete="on" className="space-y-4">
              <div className="flex items-center justify-between text-xs bg-[#FAF6F2] border border-stone-200/80 rounded-xl px-3.5 py-2.5">
                <span className="text-[#57534E] truncate" dir="ltr">
                  {email}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setStep(1);
                    setOtp("");
                    setErrorMsg("");
                  }}
                  className="font-bold text-[#5C4033] hover:text-[#B87333] cursor-pointer shrink-0 mr-2"
                >
                  تغيير البريد
                </button>
              </div>

              <div>
                <label
                  htmlFor="reset-otp"
                  className="block text-xs sm:text-sm font-bold text-[#1C1917] mb-1.5"
                >
                  رمز التحقق (6 أرقام)
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#B87333] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="reset-otp"
                    name="otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    dir="ltr"
                    maxLength={6}
                    required
                    value={otp}
                    onChange={(e) =>
                      setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="000000"
                    className="alnoor-input pr-10 text-center font-mono text-lg tracking-[0.45em] font-extrabold tabular-nums"
                  />
                </div>

                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className="text-[#57534E]">لم يصلك الرمز؟</span>
                  <button
                    type="button"
                    disabled={cooldown > 0 || resending}
                    onClick={() => requestOtp(true)}
                    className="inline-flex items-center gap-1 font-bold text-[#B87333] hover:text-[#5C4033] disabled:text-stone-400 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${resending ? "animate-spin" : ""}`}
                    />
                    <span>
                      {cooldown > 0
                        ? `إعادة الإرسال بعد ${cooldown} ثانية`
                        : "إعادة إرسال الرمز"}
                    </span>
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="reset-new-password"
                  className="block text-xs sm:text-sm font-bold text-[#1C1917] mb-1.5"
                >
                  كلمة المرور الجديدة
                </label>
                <div className="relative">
                  <input
                    id="reset-new-password"
                    name="new-password"
                    type={showNewPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="6 أحرف على الأقل"
                    className="alnoor-input pl-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-label={
                      showNewPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#57534E] hover:text-[#5C4033] cursor-pointer p-1"
                  >
                    {showNewPassword ? (
                      <EyeOff className="w-5 h-5" />
                    ) : (
                      <Eye className="w-5 h-5" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="reset-confirm-password"
                  className="block text-xs sm:text-sm font-bold text-[#1C1917] mb-1.5"
                >
                  تأكيد كلمة المرور الجديدة
                </label>
                <div className="relative">
                  <input
                    id="reset-confirm-password"
                    name="confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="أعد كتابة كلمة المرور"
                    className="alnoor-input pl-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword
                        ? "إخفاء كلمة المرور"
                        : "إظهار كلمة المرور"
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#57534E] hover:text-[#5C4033] cursor-pointer p-1"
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
                  {loading ? "جاري التحديث..." : "تعيين كلمة المرور الجديدة"}
                </span>
              </button>
            </form>
          )}

          <div className="mt-6 text-center border-t pt-5 border-stone-100">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#5C4033] hover:text-[#B87333] transition-colors"
            >
              <ArrowRight className="w-4 h-4" />
              <span>العودة إلى تسجيل الدخول</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
