/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2, Trash2, Plus } from "lucide-react";

export default function BannersClient({ initialBanners }: { initialBanners: any[] }) {
  const [banners, setBanners] = useState(initialBanners);
  const [isUploading, setIsUploading] = useState(false);

  const handleAddBanner = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("preset", "banner");

    try {
      const uploadRes = await fetch("/api/v1/upload", {
        method: "POST",
        body: formData,
      });

      const uploadData = await uploadRes.json().catch(() => ({}));
      if (!uploadRes.ok) throw new Error(uploadData.error || "فشل رفع الصورة");
      const { url } = uploadData;

      const res = await fetch("/api/v1/admin/banners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrl: url, linkUrl: null }),
      });

      if (!res.ok) throw new Error("فشل حفظ البانر");

      const { banner } = await res.json();
      setBanners([banner, ...banners]);
      toast.success("تم إضافة البانر بنجاح");
    } catch (error: any) {
      toast.error(error?.message || "حدث خطأ");
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("هل أنت متأكد من حذف هذا البانر؟")) return;
    try {
      const res = await fetch(`/api/v1/admin/banners/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("فشل الحذف");
      setBanners(banners.filter((b) => b.id !== id));
      toast.success("تم حذف البانر");
    } catch (e: any) {
      toast.error(e?.message || "فشل الحذف");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          صور عريضة (نسبة 3:1) تُعرض في الواجهة الرئيسية للمتجر.
        </p>

        <label className="inline-flex items-center gap-1.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-xs font-semibold py-2 px-3.5 rounded-md cursor-pointer transition-colors shrink-0">
          {isUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
          <span>إضافة بانر</span>
          <input
            type="file"
            className="hidden"
            accept="image/*"
            onChange={handleAddBanner}
            disabled={isUploading}
          />
        </label>
      </div>

      <div className="bg-white rounded-md border border-[#EAE4DC] p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {banners.map((banner) => (
            <div
              key={banner.id}
              className="relative group rounded-md overflow-hidden border border-[#EAE4DC] bg-slate-50"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={banner.imageUrl}
                alt="Banner"
                className="w-full h-auto aspect-[3/1] object-cover"
              />
              <div className="absolute inset-0 bg-slate-950/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => handleDelete(banner.id)}
                  className="bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف</span>
                </button>
              </div>
            </div>
          ))}

          {banners.length === 0 && (
            <div className="col-span-full text-center py-12 text-xs text-slate-500">
              لا توجد بانرات مضافة حالياً.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
