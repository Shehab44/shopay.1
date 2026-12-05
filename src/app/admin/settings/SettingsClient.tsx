"use client";

import { useState } from "react";
import { Save, Loader2, Percent, Truck, MessageCircle, Megaphone, Store } from "lucide-react";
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
      toast.success("تم حفظ إعدادات المتجر وتطبيقها فوراً");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "حدث خطأ أثناء الحفظ");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <h2 className="text-xl font-bold text-shopay-black">إعدادات المتجر</h2>
        <p className="text-xs text-gray-500 mt-0.5">
          إعدادات الهوية، الواتساب، نسبة هامش المنارة، رسوم التوصيل، والشريط الإعلاني.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Identity Card */}
        <div className="bg-white rounded-xl border border-gray-200/80 shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-5 space-y-4">
          <h3 className="text-sm font-bold text-shopay-black flex items-center gap-2 pb-2.5 border-b border-gray-100">
            <Store className="w-4 h-4 text-shopay-purple" />
            <span>الهوية والعنوان</span>
          </h3>

          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">اسم المتجر والهوية</label>
              <input
                type="text"
                required
                value={form.storeName}
                onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                className="w-full bg-white border border-gray-200 text-shopay-black px-3.5 py-2 rounded-lg text-sm focus:outline-none focus:border-shopay-purple focus:ring-2 focus:ring-shopay-purple/15"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">العنوان الرسمي</label>
              <input
                type="text"
                required
                value={form.storeAddress}
                onChange={(e) => setForm({ ...form, storeAddress: e.target.value })}
                className="w-full bg-white border border-gray-200 text-shopay-black px-3.5 py-2 rounded-lg text-sm focus:outline-none focus:border-shopay-purple focus:ring-2 focus:ring-shopay-purple/15"
              />
            </div>
          </div>
        </div>

        {/* Communication & Banner Card */}
        <div className="bg-white rounded-xl border border-gray-200/80 shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-5 space-y-4">
          <h3 className="text-sm font-bold text-shopay-black flex items-center gap-2 pb-2.5 border-b border-gray-100">
            <MessageCircle className="w-4 h-4 text-shopay-purple" />
            <span>التواصل والشريط الإعلاني</span>
          </h3>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              رقم الواتساب الرسمي (بصيغة دولية بدون + مثل 96181473454)
            </label>
            <input
              type="text"
              required
              dir="ltr"
              value={form.whatsappNumber}
              onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
              className="w-full bg-white border border-gray-200 text-shopay-black px-3.5 py-2 rounded-lg text-sm text-left font-mono focus:outline-none focus:border-shopay-purple focus:ring-2 focus:ring-shopay-purple/15"
            />
            <p className="text-[11px] text-gray-500 mt-1">
              يُربط تلقائياً بأزرار واتساب في المتجر وصفحة إتمام الشراء والفوتر.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1 flex items-center gap-1.5">
              <Megaphone className="w-3.5 h-3.5 text-amber-500" />
              <span>نص الشريط الإعلاني العلوي (اتركه فارغاً لإخفائه)</span>
            </label>
            <input
              type="text"
              value={form.announcementText}
              onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
              placeholder="توصيل سريع إلى كافة المناطق اللبنانية"
              className="w-full bg-white border border-gray-200 text-shopay-black px-3.5 py-2 rounded-lg text-sm focus:outline-none focus:border-shopay-purple focus:ring-2 focus:ring-shopay-purple/15"
            />
          </div>
        </div>

        {/* Pricing & Shipping Card */}
        <div className="bg-white rounded-xl border border-gray-200/80 shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-5 space-y-4">
          <h3 className="text-sm font-bold text-shopay-black flex items-center gap-2 pb-2.5 border-b border-gray-100">
            <Percent className="w-4 h-4 text-shopay-purple" />
            <span>التسعير التلقائي والتوصيل</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                نسبة هامش الربح على المنارة (%)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="500"
                required
                dir="ltr"
                value={form.manaraMarkupPercent}
                onChange={(e) =>
                  setForm({ ...form, manaraMarkupPercent: parseFloat(e.target.value) || 0 })
                }
                className="w-full bg-white border border-gray-200 text-shopay-black px-3.5 py-2 rounded-lg text-sm text-left font-bold focus:outline-none focus:border-shopay-purple focus:ring-2 focus:ring-shopay-purple/15"
              />
              <p className="text-[11px] text-gray-500 mt-1">
                تُطبّق تلقائياً على الأصناف التي لم يُعدَّل سعرها يدوياً.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1 flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-shopay-purple" />
                <span>رسوم التوصيل الافتراضية ($)</span>
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                required
                dir="ltr"
                value={form.defaultShippingFee}
                onChange={(e) =>
                  setForm({ ...form, defaultShippingFee: parseFloat(e.target.value) || 0 })
                }
                className="w-full bg-white border border-gray-200 text-shopay-black px-3.5 py-2 rounded-lg text-sm text-left font-bold focus:outline-none focus:border-shopay-purple focus:ring-2 focus:ring-shopay-purple/15"
              />
              <p className="text-[11px] text-gray-500 mt-1">
                تُعرض في السلة و/checkout وتُحتسب رسمياً على الخادم.
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="bg-shopay-purple hover:bg-shopay-black text-white px-6 py-2.5 rounded-lg text-sm font-bold transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saving ? "جاري الحفظ..." : "حفظ الإعدادات"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
