"use client";

import { useState } from "react";
import { Save, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { StoreSettingsData } from "@/lib/store-settings";

export default function SettingsClient({
  initialSettings,
}: {
  initialSettings: StoreSettingsData;
}) {
  const [form, setForm] = useState<StoreSettingsData>(initialSettings);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.storeName.trim()) {
      toast.error("يرجى إدخال اسم المتجر");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/v1/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      if (!res.ok || !data.success)
        throw new Error(data.error || "فشل حفظ الإعدادات");

      setForm({
        storeName: data.settings.storeName,
        storeAddress: data.settings.storeAddress,
        whatsappNumber: data.settings.whatsappNumber,
        instagramUrl: data.settings.instagramUrl,
        tiktokUrl: data.settings.tiktokUrl,
        facebookUrl: data.settings.facebookUrl,
        manaraMarkupPercent: data.settings.manaraMarkupPercent,
        defaultShippingFee: data.settings.defaultShippingFee,
        announcementText: data.settings.announcementText || "",
      });
      toast.success("تم حفظ الإعدادات بنجاح");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "حدث خطأ أثناء الحفظ");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-4">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="bg-white rounded-md border border-[#EAE4DC] p-4 space-y-3.5">
          <h3 className="text-xs font-bold text-[#1C1917] pb-2.5 border-b border-[#EAE4DC]">
            الهوية والعنوان
          </h3>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              اسم المتجر
            </label>
            <input
              type="text"
              required
              value={form.storeName}
              onChange={(e) => setForm({ ...form, storeName: e.target.value })}
              className="w-full bg-white border border-[#EAE4DC] text-[#1C1917] px-3 py-1.5 rounded-md text-sm focus:outline-none focus:border-[var(--brand-primary)]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              العنوان الرسمي
            </label>
            <input
              type="text"
              required
              value={form.storeAddress}
              onChange={(e) =>
                setForm({ ...form, storeAddress: e.target.value })
              }
              className="w-full bg-white border border-[#EAE4DC] text-[#1C1917] px-3 py-1.5 rounded-md text-sm focus:outline-none focus:border-[var(--brand-primary)]"
            />
          </div>
        </div>

        <div className="bg-white rounded-md border border-[#EAE4DC] p-4 space-y-3.5">
          <h3 className="text-xs font-bold text-[#1C1917] pb-2.5 border-b border-[#EAE4DC]">
            التواصل وروابط السوشيال ميديا والشريط الإعلاني
          </h3>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              رقم الواتساب الرسمي (صيغة دولية بدون + مثل 96178833607)
            </label>
            <input
              type="text"
              required
              dir="ltr"
              value={form.whatsappNumber}
              onChange={(e) =>
                setForm({ ...form, whatsappNumber: e.target.value })
              }
              className="w-full bg-white border border-[#EAE4DC] text-[#1C1917] px-3 py-1.5 rounded-md text-sm text-left font-mono tabular-nums focus:outline-none focus:border-[var(--brand-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                رابط إنستغرام
              </label>
              <input
                type="text"
                dir="ltr"
                value={form.instagramUrl}
                onChange={(e) =>
                  setForm({ ...form, instagramUrl: e.target.value })
                }
                placeholder="https://www.instagram.com/alnoor.lb"
                className="w-full bg-white border border-[#EAE4DC] text-[#1C1917] px-3 py-1.5 rounded-md text-xs text-left font-mono focus:outline-none focus:border-[var(--brand-primary)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                رابط تيك توك
              </label>
              <input
                type="text"
                dir="ltr"
                value={form.tiktokUrl}
                onChange={(e) =>
                  setForm({ ...form, tiktokUrl: e.target.value })
                }
                placeholder="https://www.tiktok.com/@alnoor.lb"
                className="w-full bg-white border border-[#EAE4DC] text-[#1C1917] px-3 py-1.5 rounded-md text-xs text-left font-mono focus:outline-none focus:border-[var(--brand-primary)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                رابط فيسبوك
              </label>
              <input
                type="text"
                dir="ltr"
                value={form.facebookUrl}
                onChange={(e) =>
                  setForm({ ...form, facebookUrl: e.target.value })
                }
                placeholder="https://www.facebook.com/share/19S3UMTfTX/"
                className="w-full bg-white border border-[#EAE4DC] text-[#1C1917] px-3 py-1.5 rounded-md text-xs text-left font-mono focus:outline-none focus:border-[var(--brand-primary)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              نص الشريط الإعلاني العلوي (اتركه فارغاً لاستخدام النص الافتراضي)
            </label>
            <input
              type="text"
              value={form.announcementText}
              onChange={(e) =>
                setForm({ ...form, announcementText: e.target.value })
              }
              placeholder="توصيل سريع لكافة المناطق اللبنانية • أسعار منافسة وتشكيلة متجددة"
              className="w-full bg-white border border-[#EAE4DC] text-[#1C1917] px-3 py-1.5 rounded-md text-sm focus:outline-none focus:border-[var(--brand-primary)]"
            />
          </div>
        </div>

        <div className="bg-white rounded-md border border-[#EAE4DC] p-4 space-y-3.5">
          <h3 className="text-xs font-bold text-[#1C1917] pb-2.5 border-b border-[#EAE4DC]">
            التسعير التلقائي ورسوم التوصيل
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                نسبة هامش الربح الافتراضية (%)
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
                  setForm({
                    ...form,
                    manaraMarkupPercent: parseFloat(e.target.value) || 0,
                  })
                }
                className="w-full bg-white border border-[#EAE4DC] text-[#1C1917] px-3 py-1.5 rounded-md text-sm text-left font-bold tabular-nums focus:outline-none focus:border-[var(--brand-primary)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                رسوم التوصيل الافتراضية ($)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                required
                dir="ltr"
                value={form.defaultShippingFee}
                onChange={(e) =>
                  setForm({
                    ...form,
                    defaultShippingFee: parseFloat(e.target.value) || 0,
                  })
                }
                className="w-full bg-white border border-[#EAE4DC] text-[#1C1917] px-3 py-1.5 rounded-md text-sm text-left font-bold tabular-nums focus:outline-none focus:border-[var(--brand-primary)]"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white px-5 py-2 rounded-md text-sm font-semibold transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>{saving ? "جاري الحفظ..." : "حفظ الإعدادات"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
