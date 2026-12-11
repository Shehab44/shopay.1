"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Bell, Loader2, Mail, MessageCircle, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import type { HomeBannerData, HomeSectionData } from "./types";

interface CountdownBannerSectionProps {
  section: HomeSectionData;
  banner: HomeBannerData | null;
}

interface CountdownDisplay {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  isExpired: boolean;
}

const INITIAL_COUNTDOWN: CountdownDisplay = {
  days: "--",
  hours: "--",
  minutes: "--",
  seconds: "--",
  isExpired: false,
};

const emptySubscribe = () => () => {};

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, "0");
}

export default function CountdownBannerSection({
  section,
  banner,
}: CountdownBannerSectionProps) {
  const [countdown, setCountdown] = useState<CountdownDisplay>(INITIAL_COUNTDOWN);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalEntered, setModalEntered] = useState(false);
  const [channel, setChannel] = useState<"EMAIL" | "WHATSAPP">("WHATSAPP");
  const [contact, setContact] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const targetIso = banner?.countdownEndsAt ?? null;

  // Hydration-safe countdown: strictly starts inside useEffect on the client
  useEffect(() => {
    const parsedTarget = targetIso ? new Date(targetIso).getTime() : NaN;
    const fallbackTarget = Date.now() + 7 * 24 * 60 * 60 * 1000;
    const targetMs = Number.isFinite(parsedTarget)
      ? parsedTarget
      : fallbackTarget;

    const tick = () => {
      const diff = targetMs - Date.now();
      if (diff <= 0) {
        setCountdown({
          days: "00",
          hours: "00",
          minutes: "00",
          seconds: "00",
          isExpired: true,
        });
        return;
      }

      const totalSeconds = Math.floor(diff / 1000);
      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      setCountdown({
        days: pad2(days),
        hours: pad2(hours),
        minutes: pad2(minutes),
        seconds: pad2(seconds),
        isExpired: false,
      });
    };

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [targetIso]);

  // Modal entry animation & scroll lock / Escape close
  useEffect(() => {
    if (!modalOpen) return;

    const rafId = requestAnimationFrame(() => setModalEntered(true));
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) {
        setModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      cancelAnimationFrame(rafId);
      setModalEntered(false);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [modalOpen, submitting]);

  const title =
    banner?.title?.trim() || section.titleAr?.trim() || "عروض محدودة الوقت";
  const subtitle =
    banner?.subtitle?.trim() ||
    section.subtitleAr?.trim() ||
    "اغتنم الفرصة قبل انتهاء العداد التنازلي وسجّل لتصلك التنبيهات أولاً بأول.";
  const ctaText =
    banner?.ctaText?.trim() ||
    section.config.ctaLabel?.trim() ||
    "نبهني عند الوصول";

  const handleSubmitNotify = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = contact.trim();
    if (!cleaned) {
      toast.error(
        channel === "EMAIL"
          ? "يرجى إدخال بريدك الإلكتروني أولاً"
          : "يرجى إدخال رقم الواتساب أولاً"
      );
      return;
    }

    if (channel === "EMAIL" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleaned)) {
      toast.error("يرجى إدخال بريد إلكتروني صحيح");
      return;
    }

    if (channel === "WHATSAPP") {
      const digits = cleaned.replace(/\D/g, "");
      if (digits.length < 7 || digits.length > 15) {
        toast.error("يرجى إدخال رقم واتساب صحيح (7 إلى 15 رقماً)");
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/subscribers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contact: cleaned,
          channel,
          source: "COUNTDOWN_NOTIFY",
        }),
      });
      const data: { success?: boolean; message?: string; error?: string } =
        await res.json().catch(() => ({}));

      if (!res.ok || !data.success) {
        throw new Error(data.error || "تعذّر تسجيل التنبيه حالياً");
      }

      toast.success(data.message || "تم تسجيلك بنجاح — سننبهك فور توفر العرض!");
      setContact("");
      setModalOpen(false);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "حدث خطأ غير متوقع، حاول مجدداً"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const modalNode =
    isClient && modalOpen
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="نبهني عند الوصول"
            dir="rtl"
            onClick={() => {
              if (!submitting) setModalOpen(false);
            }}
            className={`fixed inset-0 z-[80] flex items-center justify-center p-4 bg-[#5C4033]/45 backdrop-blur-[2px] transition-opacity duration-[240ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
              modalEntered ? "opacity-100" : "opacity-0"
            }`}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`relative w-full max-w-md bg-white rounded-2xl border border-[#E7E0D8] shadow-2xl overflow-hidden transition-[transform,opacity] duration-[240ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                modalEntered
                  ? "scale-100 opacity-100"
                  : "scale-[0.96] opacity-0"
              }`}
            >
              <div className="flex items-center justify-between px-5 py-4 bg-[#FAF6F2] border-b border-[#E7E0D8]">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-full bg-white border border-[#E7E0D8] text-[#B87333] inline-flex items-center justify-center">
                    <Bell className="w-4 h-4" />
                  </span>
                  <h3 className="text-sm sm:text-base font-extrabold text-[#5C4033]">
                    نبهني عند توفر العرض
                  </h3>
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setModalOpen(false)}
                  aria-label="إغلاق"
                  className="w-8 h-8 rounded-full hover:bg-white text-[#5C4033] inline-flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form
                onSubmit={handleSubmitNotify}
                noValidate
                className="p-5 space-y-4 text-right"
              >
                <p className="text-xs sm:text-sm text-[#5C4033]/80 leading-relaxed">
                  اختر وسيلة التواصل المفضلة وسنرسل لك إشعاراً فورياً عند انطلاق عروض متجر النور القادمة.
                </p>

                {/* Channel Pill Switch */}
                <div className="grid grid-cols-2 bg-[#F3EFEA] p-1 rounded-full gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setChannel("WHATSAPP");
                      setContact("");
                    }}
                    className={`py-2 px-3 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      channel === "WHATSAPP"
                        ? "bg-[#5C4033] text-white"
                        : "text-[#5C4033]/75 hover:text-[#5C4033]"
                    }`}
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>واتساب</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setChannel("EMAIL");
                      setContact("");
                    }}
                    className={`py-2 px-3 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      channel === "EMAIL"
                        ? "bg-[#5C4033] text-white"
                        : "text-[#5C4033]/75 hover:text-[#5C4033]"
                    }`}
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>بريد إلكتروني</span>
                  </button>
                </div>

                <div>
                  <label
                    htmlFor="countdown-notify-contact"
                    className="block text-xs font-bold text-[#5C4033] mb-1.5"
                  >
                    {channel === "WHATSAPP"
                      ? "رقم الواتساب"
                      : "البريد الإلكتروني"}
                  </label>
                  <input
                    id="countdown-notify-contact"
                    type={channel === "EMAIL" ? "email" : "tel"}
                    dir="ltr"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder={
                      channel === "WHATSAPP"
                        ? "+961 70 123 456"
                        : "name@example.com"
                    }
                    className="w-full h-11 rounded-full bg-[#F3EFEA] focus:bg-white border border-transparent focus:border-[#E7E0D8] focus:ring-2 focus:ring-[#5C4033]/20 px-4 text-sm text-left text-[#5C4033] focus:outline-none transition-all"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-11 rounded-full bg-[#5C4033] hover:bg-[#B87333] text-white text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Bell className="w-4 h-4" />
                  )}
                  <span>تأكيد التنبيه</span>
                </button>
              </form>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <section aria-label={title} className="w-full">
      <div className="max-w-7xl mx-auto px-4">
        <div
          className="rounded-2xl bg-[#FAF6F2] border border-[#E7E0D8] px-6 py-7 lg:px-10 relative overflow-hidden"
          style={{
            backgroundImage:
              "radial-gradient(circle at 12% 20%, rgba(184,115,51,0.08) 0%, transparent 45%), radial-gradient(circle at 88% 80%, rgba(92,64,51,0.06) 0%, transparent 45%)",
          }}
        >
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Right: Badge + Title + Subtitle */}
            <div className="lg:col-span-4 space-y-1.5 text-right">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#B87333] bg-white border border-[#E7E0D8] rounded-full px-3 py-0.5">
                <Sparkles className="w-3 h-3" />
                <span>عرض حصري لفترة محدودة</span>
              </span>
              <h2 className="text-xl lg:text-2xl font-extrabold text-[#5C4033] leading-snug">
                {title}
              </h2>
              {subtitle && (
                <p className="text-xs sm:text-sm text-[#5C4033]/75 leading-relaxed">
                  {subtitle}
                </p>
              )}
            </div>

            {/* Center: Live Digital Countdown (4 boxes) */}
            <div className="lg:col-span-5 flex items-center justify-center">
              {countdown.isExpired ? (
                <span className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#B87333] text-white text-sm font-extrabold shadow-sm">
                  <Sparkles className="w-4 h-4" />
                  <span>العرض متاح الآن</span>
                </span>
              ) : (
                <div
                  dir="ltr"
                  className="flex items-center justify-center gap-2 sm:gap-3"
                  aria-label="الوقت المتبقي"
                >
                  {(
                    [
                      { value: countdown.days, label: "أيام" },
                      { value: countdown.hours, label: "ساعات" },
                      { value: countdown.minutes, label: "دقائق" },
                      { value: countdown.seconds, label: "ثوانٍ" },
                    ] as const
                  ).map((box) => (
                    <div
                      key={box.label}
                      className="bg-white border border-[#E7E0D8] rounded-xl min-w-[64px] sm:min-w-[72px] py-2.5 px-2 text-center shadow-2xs"
                    >
                      <div className="tabular-nums text-2xl font-extrabold text-[#5C4033] leading-none">
                        {box.value}
                      </div>
                      <div className="text-[11px] font-semibold text-[#5C4033]/65 mt-1">
                        {box.label}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Left: Notify CTA Button */}
            <div className="lg:col-span-3 flex lg:justify-end">
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#5C4033] text-white hover:bg-[#B87333] px-6 py-3 text-sm font-bold shadow-sm transition-colors duration-150 cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                <span>{ctaText}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {modalNode}
    </section>
  );
}
