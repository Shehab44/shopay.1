"use client";

import { useState } from "react";
import { Settings, Save, Loader2, Percent, Truck, MessageCircle, Megaphone, Store } from "lucide-react";
import { toast } from "sonner";
import type { StoreSettingsData } from "@/lib/store-settings";

export default function SettingsClient({ initialSettings }: { initialSettings: StoreSettingsData }) {
  const [form, setForm] = useState<StoreSettingsData>(initialSettings);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/v1/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "فشل حفظ الإعدادات");
      }

      setForm({
        storeName: data.settings.storeName,
        storeAddress: data.settings.storeAddress,
        whatsappNumber: data.settings.whatsappNumber,
        manaraMarkupPercent: data.settings.manaraMarkupPercent,
        defaultShippingFee: data.settings.defaultShippingFee,
        announcementText: data.settings.announcementText || "",
      });
      toast.success("تم حفظ إعدادات المتجر وتطبيقها فوراً بنجاح!");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "حدث خطأ أثناء الحفظ");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-shopay-black flex items-center gap-2">
          <Settings className="w-6 h-6 text-shopay-purple" />
          <span>إعدادات المتجر الديناميكية</span>
        </h2>
        <p className="text-sm text-shopay-black/60 mt-1">
          تحكم مركزي بهوية المتجر، رقم الواتساب، نسبة هامش المنارة، رسوم التوصيل، والشريط الإعلاني دون تعديل أي كود.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-shopay-white rounded-2xl border border-shopay-gray-light shadow-sm p-6 md:p-8 space-y-6">
        {/* Identity */}
        <div className="space-y-4">
          <h3 className="font-bold text-shopay-black flex items-center gap-2 border-b border-shopay-gray-light pb-2">
            <Store className="w-4 h-4 text-shopay-purple" />
            <span>الهوية والعنوان</span>
          </h3>

          <div>
            <label className="block text-sm font-semibold text-shopay-black mb-1.5">اسم المتجر والهوية</label>
            <input
              type="text"
              required
              value={form.storeName}
              onChange={(e) => setForm({ ...form, storeName: e.target.value })}
              className="w-full bg-shopay-gray-light text-shopay-black px-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-shopay-purple/50"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-shopay-black mb-1.5">العنوان الرسمي</label>
            <input
              type="text"
              required
              value={form.storeAddress}
              onChange={(e) => setForm({ ...form, storeAddress: e.target.value })}
              className="w-full bg-shopay-gray-light text-shopay-black px-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-shopay-purple/50"
            />
          </div>
        </div>

        {/* WhatsApp & Announcement */}
        <div className="space-y-4">
          <h3 className="font-bold text-shopay-black flex items-center gap-2 border-b border-shopay-gray-light pb-2">
            <MessageCircle className="w-4 h-4 text-shopay-purple" />
            <span>التواصل والشريط الإعلاني</span>
          </h3>

          <div>
            <label className="block text-sm font-semibold text-shopay-black mb-1.5">
              رقم الواتساب الرسمي (بصيغة دولية بدون + مثل: 96181473454)
            </label>
            <input
              type="text"
              required
              dir="ltr"
              value={form.whatsappNumber}
              onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
              className="w-full bg-shopay-gray-light text-shopay-black px-4 py-2.5 rounded-xl text-sm text-left font-mono focus:outline-none focus:ring-2 focus:ring-shopay-purple/50"
            />
            <p className="text-xs text-shopay-black/50 mt-1">
              يُربط تلقائياً بأزرار &quot;استفسر عن التوفر عبر واتساب&quot; والفوتر وتأكيد الطلب عبر واتساب.
            </p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-shopay-black mb-1.5 flex items-center gap-1.5">
              <Megaphone className="w-4 h-4 text-amber-500" />
              <span>نص إعلان الشريط العلوي (اتركه فارغاً لإخفاء الشريط)</span>
            </label>
            <input
              type="text"
              value={form.announcementText}
              onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
              placeholder="مثال: توصيل سريع إلى كافة المناطق اللبنانية"
              className="w-full bg-shopay-gray-light text-shopay-black px-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-shopay-purple/50"
            />
          </div>
        </div>

        {/* Pricing & Shipping */}
        <div className="space-y-4">
          <h3 className="font-bold text-shopay-black flex items-center gap-2 border-b border-shopay-gray-light pb-2">
            <Percent className="w-4 h-4 text-shopay-purple" />
            <span>التسعير التلقائي ورسوم التوصيل</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-shopay-black mb-1.5">
                نسبة هامش الربح على أسعار المنارة (%)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="500"
                required
                value={form.manaraMarkupPercent}
                onChange={(e) => setForm({ ...form, manaraMarkupPercent: parseFloat(e.target.value) || 0 })}
                className="w-full bg-shopay-gray-light text-shopay-black px-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-shopay-purple/50"
              />
              <p className="text-xs text-shopay-black/50 mt-1">
                تُطبّق تلقائياً في بوابة مزامنة المنارة القادمة على الأصناف غير المقفولة.
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-shopay-black mb-1.5 flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-shopay-purple" />
                <span>رسوم التوصيل الافتراضية ($)</span>
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                required
                value={form.defaultShippingFee}
                onChange={(e) => setForm({ ...form, defaultShippingFee: parseFloat(e.target.value) || 0 })}
                className="w-full bg-shopay-gray-light text-shopay-black px-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-shopay-purple/50"
              />
              <p className="text-xs text-shopay-black/50 mt-1">
                تظهر في سلة المشتريات و/checkout وتُحتسب رسمياً على الخادم عند إنشاء الطلب.
              </p>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-shopay-gray-light flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="bg-shopay-purple hover:bg-shopay-black text-shopay-white px-8 py-3 rounded-xl font-bold transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
            <span>{saving ? "جاري الحفظ..." : "حفظ الإعدادات"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
