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
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.fullName.trim()) newErrors.fullName = "الاسم الكامل مطلوب";
    if (!formData.phone.trim() && !formData.email.trim()) {
      newErrors.phone = "يرجى إدخال رقم الهاتف أو البريد الإلكتروني";
    }
    if (formData.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = "صيغة البريد الإلكتروني غير صحيحة";
    }
    if (!formData.message.trim()) newErrors.message = "نص الرسالة مطلوب";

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
        setErrors({ global: result.error || "تعذر إرسال الرسالة، يرجى المحاولة لاحقاً." });
      }
    } catch {
      setErrors({ global: "حدث خطأ غير متوقع، يرجى المحاولة لاحقاً." });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="bg-shopay-white border border-shopay-purple/30 rounded-2xl p-8 flex flex-col items-center text-center shadow-sm">
        <CheckCircle className="w-16 h-16 text-shopay-purple mb-4" />
        <h3 className="text-2xl font-bold text-shopay-black mb-2">شكراً لتواصلك معنا</h3>
        <p className="text-shopay-black/70 leading-relaxed mb-6">
          تم استلام رسالتك بنجاح وحفظها لدى فريق خدمة العملاء في متجر النور. سنتواصل معك في أقرب وقت ممكن.
        </p>
        <button
          type="button"
          onClick={() => {
            setIsSuccess(false);
            setFormData({ fullName: "", phone: "", email: "", subject: "", message: "" });
          }}
          className="px-6 py-2.5 rounded-xl bg-shopay-purple text-shopay-white font-bold text-sm hover:bg-shopay-black transition-colors cursor-pointer"
        >
          إرسال رسالة أخرى
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 bg-shopay-white p-6 md:p-8 rounded-2xl shadow-sm border border-shopay-gray-light">
      <h3 className="text-xl font-bold text-shopay-black mb-6">أرسل لنا رسالة</h3>

      {errors.global && (
        <div className="p-3 bg-shopay-black text-amber-400 rounded-lg text-sm font-semibold mb-4">
          {errors.global}
        </div>
      )}

      <div>
        <label className="block text-sm font-semibold text-shopay-black mb-2">الاسم الكامل *</label>
        <input
          type="text"
          value={formData.fullName}
          onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
          className={`w-full px-4 py-3 rounded-xl bg-shopay-gray-light/30 border ${errors.fullName ? "border-amber-500" : "border-shopay-gray-light"} focus:ring-shopay-purple focus:outline-none focus:ring-2 transition-all`}
          placeholder="الاسم الثلاثي"
        />
        {errors.fullName && <p className="text-amber-600 text-xs font-semibold mt-1">{errors.fullName}</p>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-shopay-black mb-2">رقم الهاتف *</label>
          <input
            type="tel"
            dir="ltr"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            className={`w-full px-4 py-3 rounded-xl bg-shopay-gray-light/30 border text-left ${errors.phone ? "border-amber-500" : "border-shopay-gray-light"} focus:ring-shopay-purple focus:outline-none focus:ring-2 transition-all`}
            placeholder="+961 81 XXX XXX"
          />
          {errors.phone && <p className="text-amber-600 text-xs font-semibold mt-1">{errors.phone}</p>}
        </div>

        <div>
          <label className="block text-sm font-semibold text-shopay-black mb-2">البريد الإلكتروني (اختياري)</label>
          <input
            type="email"
            dir="ltr"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            className={`w-full px-4 py-3 rounded-xl bg-shopay-gray-light/30 border text-left ${errors.email ? "border-amber-500" : "border-shopay-gray-light"} focus:ring-shopay-purple focus:outline-none focus:ring-2 transition-all`}
            placeholder="example@email.com"
          />
          {errors.email && <p className="text-amber-600 text-xs font-semibold mt-1">{errors.email}</p>}
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-shopay-black mb-2">الموضوع أو رقم الطلب (اختياري)</label>
        <input
          type="text"
          value={formData.subject}
          onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
          className="w-full px-4 py-3 rounded-xl bg-shopay-gray-light/30 border border-shopay-gray-light focus:ring-shopay-purple focus:outline-none focus:ring-2 transition-all"
          placeholder="مثال: استفسار عن طلب جملة أو الطلب #1024"
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-shopay-black mb-2">نص الرسالة *</label>
        <textarea
          rows={4}
          value={formData.message}
          onChange={(e) => setFormData({ ...formData, message: e.target.value })}
          className={`w-full px-4 py-3 rounded-xl bg-shopay-gray-light/30 border ${errors.message ? "border-amber-500" : "border-shopay-gray-light"} focus:ring-shopay-purple focus:outline-none focus:ring-2 transition-all resize-none`}
          placeholder="اكتب رسالتك هنا بوضوح..."
        />
        {errors.message && <p className="text-amber-600 text-xs font-semibold mt-1">{errors.message}</p>}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full py-4 rounded-xl font-bold text-white bg-shopay-purple hover:bg-shopay-black transition-all duration-300 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            جاري الإرسال...
          </>
        ) : (
          "إرسال الرسالة"
        )}
      </button>
    </form>
  );
}
