"use client";

import { useState } from "react";
import { Loader2, Send } from "lucide-react";
import { toast } from "sonner";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function FooterSubscribeForm() {
  const [contact, setContact] = useState("");
  const [website, setWebsite] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = contact.trim();

    if (!trimmed) {
      setError("يرجى إدخال البريد الإلكتروني أو رقم الواتساب.");
      return;
    }

    const isEmail = trimmed.includes("@");
    const channel: "EMAIL" | "WHATSAPP" = isEmail ? "EMAIL" : "WHATSAPP";

    if (channel === "EMAIL") {
      if (!EMAIL_REGEX.test(trimmed.toLowerCase()) || trimmed.length > 180) {
        setError("يرجى إدخال بريد إلكتروني صحيح.");
        return;
      }
    } else {
      const digits = trimmed.replace(/\D/g, "");
      if (digits.length < 7 || digits.length > 15) {
        setError("يرجى إدخال رقم واتساب صحيح (من 7 إلى 15 رقماً).");
        return;
      }
    }

    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/v1/subscribers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contact: trimmed,
          channel,
          source: "FOOTER",
          website,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        const msg =
          typeof data?.error === "string"
            ? data.error
            : "تعذّر تسجيل الاشتراك، يرجى المحاولة لاحقاً.";
        setError(msg);
        toast.error(msg);
        return;
      }

      toast.success(
        typeof data?.message === "string"
          ? data.message
          : "تم تسجيل اشتراكك بنجاح! سيصلك جديد العروض قريباً."
      );
      setContact("");
      setWebsite("");
    } catch {
      const msg = "تعذّر الاتصال بالخادم، يرجى المحاولة لاحقاً.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-2">
      <p className="text-xs font-extrabold text-[#5C4033] mb-2.5">
        اشترك ليصلك جديد العروض والتشكيلات
      </p>

      <form noValidate onSubmit={handleSubmit} className="space-y-2">
        {/* Hidden Anti-Spam Honeypot */}
        <input
          type="text"
          name="website"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="hidden"
        />

        <div className="flex items-center gap-2">
          <input
            type="text"
            name="contact"
            maxLength={180}
            value={contact}
            onChange={(e) => {
              setContact(e.target.value);
              if (error) setError(null);
            }}
            placeholder="البريد الإلكتروني أو رقم الواتساب"
            aria-label="البريد الإلكتروني أو رقم الواتساب"
            className={`flex-1 min-w-0 h-11 rounded-full bg-[#F3EFEA] px-4 text-xs sm:text-sm text-[#5C4033] placeholder:text-[#5C4033]/50 border transition-colors focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5C4033]/20 ${
              error ? "border-[#B87333]" : "border-transparent"
            }`}
          />

          <button
            type="submit"
            disabled={submitting}
            className="h-11 px-5 rounded-full bg-[#5C4033] hover:bg-[#B87333] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>اشترك</span>
                <Send className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>

        {error && (
          <p role="alert" className="text-[11px] font-semibold text-[#B87333] pr-2">
            {error}
          </p>
        )}
      </form>
    </div>
  );
}
