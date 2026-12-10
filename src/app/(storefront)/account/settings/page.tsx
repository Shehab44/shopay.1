"use client";

import { useState, useEffect } from "react";
import { useSession, signOut } from "next-auth/react";
import {
  Loader2,
  CheckCircle2,
  AlertCircle,
  Lock,
  User,
  Eye,
  EyeOff,
} from "lucide-react";
import { useRouter } from "next/navigation";

interface ProfileUserPayload {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
}

export default function AccountSettingsPage() {
  const { update } = useSession();
  const router = useRouter();

  const [loadingProfile, setLoadingProfile] = useState(true);
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [initialName, setInitialName] = useState("");
  const [initialEmail, setInitialEmail] = useState("");

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState("");
  const [profileError, setProfileError] = useState("");

  // Change password section state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      try {
        const res = await fetch("/api/v1/account/settings", {
          cache: "no-store",
        });
        if (!active) return;

        if (res.status === 401) {
          router.replace("/login");
          return;
        }

        const data: { success?: boolean; user?: ProfileUserPayload } =
          await res.json();
        if (active && res.ok && data.user) {
          const loadedName = data.user.name || "";
          const loadedEmail = data.user.email || "";
          setPhone(data.user.phone || "");
          setName(loadedName);
          setEmail(loadedEmail);
          setInitialName(loadedName);
          setInitialEmail(loadedEmail);
        }
      } catch {
        if (active) {
          setProfileError("تعذّر تحميل بيانات الحساب.");
        }
      } finally {
        if (active) setLoadingProfile(false);
      }
    };

    void loadProfile();
    return () => {
      active = false;
    };
  }, [router]);

  const isProfileDirty =
    name.trim() !== initialName.trim() ||
    email.trim().toLowerCase() !== initialEmail.trim().toLowerCase();

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError("");
    setProfileSuccess("");

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName || cleanName.length < 2) {
      setProfileError("يرجى إدخال الاسم الكامل بشكل صحيح.");
      return;
    }

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setProfileError("يرجى إدخال بريد إلكتروني صحيح.");
      return;
    }

    setSavingProfile(true);
    try {
      const res = await fetch("/api/v1/account/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: cleanName, email: cleanEmail }),
      });

      const data: {
        success?: boolean;
        user?: ProfileUserPayload;
        error?: string;
      } = await res.json();

      if (res.status === 401) {
        router.replace("/login");
        return;
      }

      if (!res.ok || !data.user) {
        throw new Error(data.error || "حدث خطأ أثناء حفظ البيانات");
      }

      setName(data.user.name);
      setEmail(data.user.email || "");
      setInitialName(data.user.name);
      setInitialEmail(data.user.email || "");
      setProfileSuccess("تم حفظ تغييرات حسابك بنجاح.");
      await update({ name: data.user.name, email: data.user.email });
      router.refresh();
    } catch (err: unknown) {
      setProfileError(
        err instanceof Error ? err.message : "حدث خطأ أثناء الحفظ"
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");

    if (!currentPassword || !newPassword) {
      setPasswordError("يرجى إدخال كلمة المرور الحالية والجديدة.");
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError("يجب أن تتكون كلمة المرور الجديدة من 6 أحرف على الأقل.");
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setPasswordError("كلمة المرور الجديدة وتأكيدها غير متطابقتين.");
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch("/api/v1/account/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      const data: { success?: boolean; message?: string; error?: string } =
        await res.json();

      if (res.status === 401) {
        router.replace("/login");
        return;
      }

      if (!res.ok || !data.success) {
        throw new Error(data.error || "تعذّر تغيير كلمة المرور");
      }

      setPasswordSuccess(
        data.message ||
          "تم تغيير كلمة المرور بنجاح. جاري تحويلك لتسجيل الدخول مجدداً..."
      );
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");

      // Immediately terminate current client session as tokenVersion has been incremented
      await signOut({ callbackUrl: "/login?passwordChanged=true" });
    } catch (err: unknown) {
      setPasswordError(
        err instanceof Error ? err.message : "حدث خطأ أثناء تغيير كلمة المرور"
      );
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Profile Details Card */}
      <div className="rounded-2xl bg-white border border-stone-200/80 shadow-[0_2px_12px_rgba(28,25,23,0.03)] overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-stone-100 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#FAF6F2] border border-stone-200/80 flex items-center justify-center text-[#5C4033]">
            <User className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#1C1917]">
              إعدادات الحساب
            </h2>
            <p className="text-xs text-[#57534E]">
              حدّث اسمك وبريدك الإلكتروني لاستلام تأكيدات الطلبات واستعادة كلمة المرور.
            </p>
          </div>
        </div>

        <div className="p-5 sm:p-6 max-w-xl">
          {loadingProfile ? (
            <div className="py-10 flex items-center justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-[#5C4033]" />
            </div>
          ) : (
            <form onSubmit={handleProfileSubmit} noValidate className="space-y-5">
              <div>
                <label className="block text-xs sm:text-sm font-bold text-[#1C1917] mb-1.5">
                  رقم الهاتف (ثابت)
                </label>
                <input
                  type="text"
                  value={phone}
                  disabled
                  dir="ltr"
                  className="w-full px-4 py-3 bg-[#FAF6F2] text-[#57534E] rounded-xl cursor-not-allowed border border-stone-200/80 text-sm text-left font-mono"
                />
                <p className="text-[11px] text-[#57534E] mt-1">
                  رقم الهاتف مرتبط بهويتك الأساسية ولا يمكن تغييره.
                </p>
              </div>

              <div>
                <label
                  htmlFor="settings-name"
                  className="block text-xs sm:text-sm font-bold text-[#1C1917] mb-1.5"
                >
                  الاسم الكامل <span className="text-[#B87333]">*</span>
                </label>
                <input
                  id="settings-name"
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="أدخل اسمك الكامل"
                  className="alnoor-input"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-email"
                  className="block text-xs sm:text-sm font-bold text-[#1C1917] mb-1.5"
                >
                  البريد الإلكتروني <span className="text-[#B87333]">*</span>
                </label>
                <input
                  id="settings-email"
                  type="email"
                  dir="ltr"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="alnoor-input text-left"
                />
                <p className="text-[11px] text-[#57534E] mt-1">
                  يُستخدم لتأكيد الطلبات الرقمية واستعادة كلمة المرور عبر OTP.
                </p>
              </div>

              {profileError && (
                <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{profileError}</span>
                </div>
              )}

              {profileSuccess && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{profileSuccess}</span>
                </div>
              )}

              <div className="pt-3 border-t border-stone-100">
                <button
                  type="submit"
                  disabled={savingProfile || !isProfileDirty}
                  className="alnoor-btn-primary px-7 py-3 text-sm"
                >
                  {savingProfile && (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  )}
                  <span>حفظ التغييرات</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* 2. Change Password Card */}
      <div className="rounded-2xl bg-white border border-stone-200/80 shadow-[0_2px_12px_rgba(28,25,23,0.03)] overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-stone-100 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#FAF6F2] border border-stone-200/80 flex items-center justify-center text-[#B87333]">
            <Lock className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#1C1917]">
              تغيير كلمة المرور
            </h2>
            <p className="text-xs text-[#57534E]">
              لحماية حسابك، سيؤدي تغيير كلمة المرور إلى إغلاق جميع الجلسات المفتوحة على الأجهزة الأخرى فوراً.
            </p>
          </div>
        </div>

        <div className="p-5 sm:p-6 max-w-xl">
          <form onSubmit={handlePasswordSubmit} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="current-password"
                className="block text-xs sm:text-sm font-bold text-[#1C1917] mb-1.5"
              >
                كلمة المرور الحالية
              </label>
              <div className="relative">
                <input
                  id="current-password"
                  type={showCurrent ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="alnoor-input pl-11"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((v) => !v)}
                  aria-label="إظهار أو إخفاء كلمة المرور الحالية"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#57534E] hover:text-[#5C4033] cursor-pointer p-1"
                >
                  {showCurrent ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="new-password"
                className="block text-xs sm:text-sm font-bold text-[#1C1917] mb-1.5"
              >
                كلمة المرور الجديدة (6 أحرف على الأقل)
              </label>
              <div className="relative">
                <input
                  id="new-password"
                  type={showNew ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="alnoor-input pl-11"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  aria-label="إظهار أو إخفاء كلمة المرور الجديدة"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#57534E] hover:text-[#5C4033] cursor-pointer p-1"
                >
                  {showNew ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="confirm-new-password"
                className="block text-xs sm:text-sm font-bold text-[#1C1917] mb-1.5"
              >
                تأكيد كلمة المرور الجديدة
              </label>
              <div className="relative">
                <input
                  id="confirm-new-password"
                  type={showConfirm ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className="alnoor-input pl-11"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  aria-label="إظهار أو إخفاء تأكيد كلمة المرور"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#57534E] hover:text-[#5C4033] cursor-pointer p-1"
                >
                  {showConfirm ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {passwordError && (
              <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{passwordError}</span>
              </div>
            )}

            {passwordSuccess && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{passwordSuccess}</span>
              </div>
            )}

            <div className="pt-3 border-t border-stone-100">
              <button
                type="submit"
                disabled={savingPassword}
                className="alnoor-btn-primary px-7 py-3 text-sm"
              >
                {savingPassword && (
                  <Loader2 className="w-4 h-4 animate-spin" />
                )}
                <span>تحديث كلمة المرور</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
