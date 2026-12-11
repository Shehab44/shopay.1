"use client";

import { useState } from "react";
import { Loader2, CheckCircle, Send } from "lucide-react";
import { toast } from "sonner";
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
      (cleanEmail.length > 150 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail))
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
        toast.success("تم إرسال رسالتك بنجاح! سنتواصل معك قريباً.");
      } else {
        const msg =
          result.error || "تعذر إرسال الرسالة، يرجى المحاولة لاحقاً.";
        setErrors({ global: msg });
        toast.error(msg);
      }
    } catch {
      const msg = "حدث خطأ غير متوقع، يرجى المحاولة لاحقاً.";
      setErrors({ global: msg });
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const fieldBaseClass =
    "w-full rounded-2xl bg-[#F3EFEA] border px-4 py-3 text-sm text-[#5C4033] placeholder:text-[#5C4033]/45 transition-colors focus:bg-white focus:border-[#5C4033]/30 focus:outline-none focus:ring-2 focus:ring-[#5C4033]/15";

  if (isSuccess) {
    return (
      <div className="rounded-3xl bg-white border border-[#E7E0D8] p-7 sm:p-10 flex flex-col items-center text-center shadow-xs">
        <div className="w-16 h-16 rounded-2xl bg-[#FAF6F2] border border-[#E7E0D8] flex items-center justify-center mb-4">
          <CheckCircle className="w-8 h-8 text-[#2E7D32]" />
        </div>
        <h3 className="text-xl sm:text-2xl font-extrabold text-[#5C4033] mb-2">
          شكراً لتواصلك معنا
        </h3>
        <p className="text-sm text-[#5C4033]/75 leading-relaxed mb-6 max-w-md">
          تم استلام رسالتك بنجاح وحفظها لدى فريق خدمة الزبائن في متجر النور. سنتواصل معك في أقرب وقت ممكن.
        </p>
        <button
          type="button"
          onClick={() => {
            setIsSuccess(false);
            setErrors({});
            setFormData({
              fullName: "",
              phone: "",
              email: "",
              subject: "",
              message: "",
              website: "",
            });
          }}
          className="rounded-full bg-[#5C4033] hover:bg-[#B87333] text-white px-7 py-3 text-sm font-bold transition-colors cursor-pointer"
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
      className="space-y-4 sm:space-y-5 rounded-3xl bg-white p-6 lg:p-8 shadow-xs border border-[#E7E0D8]"
    >
      {/* Hidden Honeypot Anti-Spam Field (Task 8 Security Protection) */}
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

      <div className="pb-4 border-b border-[#E7E0D8]/80">
        <h2 className="text-lg sm:text-xl font-extrabold text-[#5C4033]">
          أرسل لنا رسالة
        </h2>
        <p className="text-xs sm:text-sm text-[#5C4033]/70 mt-1">
          املأ النموذج أدناه وسيتواصل معك فريقنا في أقرب وقت ممكن.
        </p>
      </div>

      {errors.global && (
        <div
          role="alert"
          className="p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-xs sm:text-sm font-semibold"
        >
          {errors.global}
        </div>
      )}

      <div>
        <label
          htmlFor="contact-fullName"
          className="block text-xs sm:text-sm font-bold text-[#5C4033] mb-2"
        >
          الاسم الكامل <span className="text-[#B87333]">*</span>
        </label>
        <input
          id="contact-fullName"
          type="text"
          maxLength={100}
          value={formData.fullName}
          onChange={(e) => {
            setFormData({ ...formData, fullName: e.target.value });
            if (errors.fullName) setErrors({ ...errors, fullName: "" });
          }}
          className={`${fieldBaseClass} ${
            errors.fullName ? "border-[#B87333]" : "border-transparent"
          }`}
          placeholder="الاسم الثلاثي"
        />
        {errors.fullName && (
          <p className="text-[#B87333] text-xs font-semibold mt-1.5">
            {errors.fullName}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="contact-phone"
            className="block text-xs sm:text-sm font-bold text-[#5C4033] mb-2"
          >
            رقم الهاتف <span className="text-[#B87333]">*</span>
          </label>
          <input
            id="contact-phone"
            type="tel"
            dir="ltr"
            maxLength={30}
            value={formData.phone}
            onChange={(e) => {
              setFormData({ ...formData, phone: e.target.value });
              if (errors.phone) setErrors({ ...errors, phone: "" });
            }}
            className={`${fieldBaseClass} text-left ${
              errors.phone ? "border-[#B87333]" : "border-transparent"
            }`}
            placeholder="+961 78 XXX XXX"
          />
          {errors.phone && (
            <p className="text-[#B87333] text-xs font-semibold mt-1.5">
              {errors.phone}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="contact-email"
            className="block text-xs sm:text-sm font-bold text-[#5C4033] mb-2"
          >
            البريد الإلكتروني (اختياري)
          </label>
          <input
            id="contact-email"
            type="email"
            dir="ltr"
            maxLength={150}
            value={formData.email}
            onChange={(e) => {
              setFormData({ ...formData, email: e.target.value });
              if (errors.email) setErrors({ ...errors, email: "" });
            }}
            className={`${fieldBaseClass} text-left ${
              errors.email ? "border-[#B87333]" : "border-transparent"
            }`}
            placeholder="example@email.com"
          />
          {errors.email && (
            <p className="text-[#B87333] text-xs font-semibold mt-1.5">
              {errors.email}
            </p>
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor="contact-subject"
          className="block text-xs sm:text-sm font-bold text-[#5C4033] mb-2"
        >
          الموضوع أو رقم الطلب (اختياري)
        </label>
        <input
          id="contact-subject"
          type="text"
          maxLength={150}
          value={formData.subject}
          onChange={(e) =>
            setFormData({ ...formData, subject: e.target.value })
          }
          className={`${fieldBaseClass} border-transparent`}
          placeholder="مثال: استفسار عن منتج أو الطلب #1024"
        />
      </div>

      <div>
        <label
          htmlFor="contact-message"
          className="block text-xs sm:text-sm font-bold text-[#5C4033] mb-2"
        >
          نص الرسالة <span className="text-[#B87333]">*</span>
        </label>
        <textarea
          id="contact-message"
          rows={5}
          maxLength={2000}
          value={formData.message}
          onChange={(e) => {
            setFormData({ ...formData, message: e.target.value });
            if (errors.message) setErrors({ ...errors, message: "" });
          }}
          className={`${fieldBaseClass} resize-none ${
            errors.message ? "border-[#B87333]" : "border-transparent"
          }`}
          placeholder="اكتب رسالتك هنا بوضوح..."
        />
        {errors.message && (
          <p className="text-[#B87333] text-xs font-semibold mt-1.5">
            {errors.message}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full h-12 rounded-full bg-[#5C4033] hover:bg-[#B87333] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>جاري الإرسال...</span>
          </>
        ) : (
          <>
            <span>إرسال الرسالة</span>
            <Send className="w-4 h-4" />
          </>
        )}
      </button>
    </form>
  );
}
