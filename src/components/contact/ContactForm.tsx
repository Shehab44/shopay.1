"use client";

import { useState } from "react";
import { Loader2, CheckCircle } from "lucide-react";
import { submitContactForm } from "@/app/actions/contact";

export default function ContactForm() {
  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    email: "",
    subject: "",
    message: "",
    website: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    const cleanName = formData.fullName.trim();
    const cleanPhone = formData.phone.trim();
    const cleanEmail = formData.email.trim();
    const cleanMessage = formData.message.trim();

    if (!cleanName || cleanName.length < 2) {
      newErrors.fullName = "الاسم الكامل مطلوب (حرفان على الأقل)";
    } else if (cleanName.length > 100) {
      newErrors.fullName = "الاسم الكامل يجب ألا يتجاوز 100 حرف";
    }

    if (!cleanPhone && !cleanEmail) {
      newErrors.phone = "يرجى إدخال رقم الهاتف أو البريد الإلكتروني";
    } else if (cleanPhone && cleanPhone.length > 30) {
      newErrors.phone = "رقم الهاتف طويل جداً";
    }

    if (
      cleanEmail &&
      (cleanEmail.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail))
    ) {
      newErrors.email = "صيغة البريد الإلكتروني غير صحيحة";
    }

    if (!cleanMessage || cleanMessage.length < 5) {
      newErrors.message = "نص الرسالة مطلوب (5 أحرف على الأقل)";
    } else if (cleanMessage.length > 2000) {
      newErrors.message = "نص الرسالة يجب ألا يتجاوز 2000 حرف";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const result = await submitContactForm(formData);
      if (result.success) {
        setIsSuccess(true);
      } else {
        setErrors({
          global: result.error || "تعذر إرسال الرسالة، يرجى المحاولة لاحقاً.",
        });
      }
    } catch {
      setErrors({ global: "حدث خطأ غير متوقع، يرجى المحاولة لاحقاً." });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="rounded-2xl bg-white border border-stone-200/80 p-7 sm:p-9 flex flex-col items-center text-center shadow-[0_2px_12px_rgba(28,25,23,0.03)]">
        <div className="w-16 h-16 rounded-2xl bg-[#FAF6F2] border border-stone-200/80 flex items-center justify-center mb-4">
          <CheckCircle className="w-8 h-8 text-[#5C4033]" />
        </div>
        <h3 className="text-xl sm:text-2xl font-extrabold text-[#1C1917] mb-2">
          شكراً لتواصلك معنا
        </h3>
        <p className="text-sm text-[#57534E] leading-relaxed mb-6 max-w-md">
          تم استلام رسالتك بنجاح وحفظها لدى فريق خدمة العملاء في{" "}
          <span dir="ltr" className="font-bold text-[#1C1917]">
            ALNOOR STORE
          </span>
          . سنتواصل معك في أقرب وقت ممكن.
        </p>
        <button
          type="button"
          onClick={() => {
            setIsSuccess(false);
            setFormData({
              fullName: "",
              phone: "",
              email: "",
              subject: "",
              message: "",
              website: "",
            });
          }}
          className="alnoor-btn-primary px-6 py-2.5 text-sm"
        >
          إرسال رسالة أخرى
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-4 sm:space-y-5 rounded-2xl bg-white p-5 sm:p-7 md:p-8 shadow-[0_2px_12px_rgba(28,25,23,0.03)] border border-stone-200/80"
    >
      {/* Hidden Honeypot Anti-Spam Field */}
      <input
        type="text"
        name="website"
        value={formData.website}
        onChange={(e) => setFormData({ ...formData, website: e.target.value })}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
      />

      <div className="pb-3 border-b border-stone-100">
        <h3 className="text-lg sm:text-xl font-extrabold text-[#1C1917]">
          أرسل لنا رسالة
        </h3>
        <p className="text-xs text-[#57534E] mt-1">
          سيرد فريقنا على استفسارك في أقرب وقت ممكن.
        </p>
      </div>

      {errors.global && (
        <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs sm:text-sm font-semibold">
          {errors.global}
        </div>
      )}

      <div>
        <label className="block text-xs sm:text-sm font-bold text-[#1C1917] mb-2">
          الاسم الكامل <span className="text-[#B87333]">*</span>
        </label>
        <input
          type="text"
          maxLength={100}
          value={formData.fullName}
          onChange={(e) =>
            setFormData({ ...formData, fullName: e.target.value })
          }
          className={`alnoor-input ${
            errors.fullName ? "border-[#B87333]" : ""
          }`}
          placeholder="الاسم الثلاثي"
        />
        {errors.fullName && (
          <p className="text-[#B87333] text-xs font-semibold mt-1">
            {errors.fullName}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs sm:text-sm font-bold text-[#1C1917] mb-2">
            رقم الهاتف <span className="text-[#B87333]">*</span>
          </label>
          <input
            type="tel"
            dir="ltr"
            maxLength={30}
            value={formData.phone}
            onChange={(e) =>
              setFormData({ ...formData, phone: e.target.value })
            }
            className={`alnoor-input text-left ${
              errors.phone ? "border-[#B87333]" : ""
            }`}
            placeholder="+961 78 XXX XXX"
          />
          {errors.phone && (
            <p className="text-[#B87333] text-xs font-semibold mt-1">
              {errors.phone}
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs sm:text-sm font-bold text-[#1C1917] mb-2">
            البريد الإلكتروني (اختياري)
          </label>
          <input
            type="email"
            dir="ltr"
            maxLength={150}
            value={formData.email}
            onChange={(e) =>
              setFormData({ ...formData, email: e.target.value })
            }
            className={`alnoor-input text-left ${
              errors.email ? "border-[#B87333]" : ""
            }`}
            placeholder="example@email.com"
          />
          {errors.email && (
            <p className="text-[#B87333] text-xs font-semibold mt-1">
              {errors.email}
            </p>
          )}
        </div>
      </div>

      <div>
        <label className="block text-xs sm:text-sm font-bold text-[#1C1917] mb-2">
          الموضوع أو رقم الطلب (اختياري)
        </label>
        <input
          type="text"
          maxLength={150}
          value={formData.subject}
          onChange={(e) =>
            setFormData({ ...formData, subject: e.target.value })
          }
          className="alnoor-input"
          placeholder="مثال: استفسار عن منتج أو الطلب #1024"
        />
      </div>

      <div>
        <label className="block text-xs sm:text-sm font-bold text-[#1C1917] mb-2">
          نص الرسالة <span className="text-[#B87333]">*</span>
        </label>
        <textarea
          rows={4}
          maxLength={2000}
          value={formData.message}
          onChange={(e) =>
            setFormData({ ...formData, message: e.target.value })
          }
          className={`alnoor-input resize-none ${
            errors.message ? "border-[#B87333]" : ""
          }`}
          placeholder="اكتب رسالتك هنا بوضوح..."
        />
        {errors.message && (
          <p className="text-[#B87333] text-xs font-semibold mt-1">
            {errors.message}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="alnoor-btn-primary w-full h-12 sm:h-13 text-sm"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>جاري الإرسال...</span>
          </>
        ) : (
          <span>إرسال الرسالة</span>
        )}
      </button>
    </form>
  );
}
