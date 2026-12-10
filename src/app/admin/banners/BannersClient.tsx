"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Loader2,
  Trash2,
  Plus,
  Edit3,
  Eye,
  EyeOff,
  Calendar,
  Link2,
  Monitor,
  Smartphone,
  ArrowUp,
  ArrowDown,
  X,
  Check,
} from "lucide-react";

export interface AdminBannerItem {
  id: number;
  title: string | null;
  imageUrl: string;
  mobileImageUrl: string | null;
  linkUrl: string | null;
  isActive: boolean;
  displayOrder: number;
  startsAt: string | null;
  endsAt: string | null;
  createdAt: string;
}

export interface BannerCategoryOption {
  id: number;
  codePrefix: string;
  nameAr: string;
}

type LinkKind =
  | "none"
  | "all"
  | "offers"
  | "newest"
  | "category"
  | "product"
  | "custom";

interface BannerFormState {
  title: string;
  imageUrl: string;
  mobileImageUrl: string;
  linkKind: LinkKind;
  linkCategoryPrefix: string;
  linkProductCode: string;
  linkCustomUrl: string;
  displayOrder: string;
  isActive: boolean;
  startsAt: string;
  endsAt: string;
}

function toDateTimeLocal(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function parseLinkToForm(
  linkUrl: string | null,
  categories: BannerCategoryOption[]
): Pick<
  BannerFormState,
  "linkKind" | "linkCategoryPrefix" | "linkProductCode" | "linkCustomUrl"
> {
  const clean = (linkUrl || "").trim();
  const defaultPrefix = categories[0]?.codePrefix || "";
  if (!clean) {
    return {
      linkKind: "none",
      linkCategoryPrefix: defaultPrefix,
      linkProductCode: "",
      linkCustomUrl: "",
    };
  }
  if (clean === "/category/all") {
    return {
      linkKind: "all",
      linkCategoryPrefix: defaultPrefix,
      linkProductCode: "",
      linkCustomUrl: "",
    };
  }
  if (clean === "/category/all?offers=1") {
    return {
      linkKind: "offers",
      linkCategoryPrefix: defaultPrefix,
      linkProductCode: "",
      linkCustomUrl: "",
    };
  }
  if (clean === "/category/all?sort=newest") {
    return {
      linkKind: "newest",
      linkCategoryPrefix: defaultPrefix,
      linkProductCode: "",
      linkCustomUrl: "",
    };
  }
  const catMatch = clean.match(/^\/category\/([^/?#]+)$/);
  if (catMatch && categories.some((c) => c.codePrefix === catMatch[1])) {
    return {
      linkKind: "category",
      linkCategoryPrefix: catMatch[1],
      linkProductCode: "",
      linkCustomUrl: "",
    };
  }
  const prodMatch = clean.match(/^\/product\/([^/?#]+)$/);
  if (prodMatch) {
    return {
      linkKind: "product",
      linkCategoryPrefix: defaultPrefix,
      linkProductCode: decodeURIComponent(prodMatch[1]),
      linkCustomUrl: "",
    };
  }
  return {
    linkKind: "custom",
    linkCategoryPrefix: defaultPrefix,
    linkProductCode: "",
    linkCustomUrl: clean,
  };
}

function buildLinkUrlFromForm(form: BannerFormState): string | null {
  switch (form.linkKind) {
    case "none":
      return null;
    case "all":
      return "/category/all";
    case "offers":
      return "/category/all?offers=1";
    case "newest":
      return "/category/all?sort=newest";
    case "category":
      return form.linkCategoryPrefix
        ? `/category/${form.linkCategoryPrefix}`
        : null;
    case "product": {
      const code = form.linkProductCode.trim();
      return code ? `/product/${encodeURIComponent(code)}` : null;
    }
    case "custom": {
      const url = form.linkCustomUrl.trim();
      return url || null;
    }
  }
}

function getBannerScheduleBadge(banner: AdminBannerItem): {
  label: string;
  className: string;
} {
  if (!banner.isActive) {
    return {
      label: "مخفي",
      className: "bg-stone-100 text-stone-600 border-stone-200",
    };
  }
  const now = Date.now();
  if (banner.startsAt && new Date(banner.startsAt).getTime() > now) {
    return {
      label: "مجدول",
      className: "bg-amber-50 text-amber-800 border-amber-200",
    };
  }
  if (banner.endsAt && new Date(banner.endsAt).getTime() < now) {
    return {
      label: "منتهي",
      className: "bg-red-50 text-red-700 border-red-200",
    };
  }
  return {
    label: "نشط الآن",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  };
}

function formatLinkLabel(
  linkUrl: string | null,
  categories: BannerCategoryOption[]
): string {
  if (!linkUrl) return "بدون رابط";
  if (linkUrl === "/category/all") return "جميع المنتجات";
  if (linkUrl === "/category/all?offers=1") return "عروض التوفير";
  if (linkUrl === "/category/all?sort=newest") return "وصل حديثاً";
  const catMatch = linkUrl.match(/^\/category\/([^/?#]+)$/);
  if (catMatch) {
    const found = categories.find((c) => c.codePrefix === catMatch[1]);
    if (found) return `قسم: ${found.nameAr}`;
  }
  const prodMatch = linkUrl.match(/^\/product\/([^/?#]+)$/);
  if (prodMatch) {
    return `منتج #${decodeURIComponent(prodMatch[1])}`;
  }
  return linkUrl;
}

function sortBannersList(list: AdminBannerItem[]): AdminBannerItem[] {
  return [...list].sort((a, b) => {
    if (a.displayOrder !== b.displayOrder) {
      return a.displayOrder - b.displayOrder;
    }
    return b.id - a.id;
  });
}

function createEmptyForm(
  categories: BannerCategoryOption[],
  nextOrder: number
): BannerFormState {
  return {
    title: "",
    imageUrl: "",
    mobileImageUrl: "",
    linkKind: "none",
    linkCategoryPrefix: categories[0]?.codePrefix || "",
    linkProductCode: "",
    linkCustomUrl: "",
    displayOrder: String(nextOrder),
    isActive: true,
    startsAt: "",
    endsAt: "",
  };
}

export default function BannersClient({
  initialBanners,
  categories,
}: {
  initialBanners: AdminBannerItem[];
  categories: BannerCategoryOption[];
}) {
  const [banners, setBanners] = useState<AdminBannerItem[]>(() =>
    sortBannersList(initialBanners)
  );
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const [form, setForm] = useState<BannerFormState>(() =>
    createEmptyForm(categories, initialBanners.length)
  );
  const [uploadingDesktop, setUploadingDesktop] = useState(false);
  const [uploadingMobile, setUploadingMobile] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  const openCreateForm = () => {
    setEditingId(null);
    const maxOrder = banners.reduce(
      (max, b) => Math.max(max, b.displayOrder),
      -1
    );
    setForm(createEmptyForm(categories, maxOrder + 1));
    setShowCreateForm(true);
  };

  const openEditForm = (banner: AdminBannerItem) => {
    setShowCreateForm(false);
    setEditingId(banner.id);
    const parsedLink = parseLinkToForm(banner.linkUrl, categories);
    setForm({
      title: banner.title || "",
      imageUrl: banner.imageUrl,
      mobileImageUrl: banner.mobileImageUrl || "",
      ...parsedLink,
      displayOrder: String(banner.displayOrder),
      isActive: banner.isActive,
      startsAt: toDateTimeLocal(banner.startsAt),
      endsAt: toDateTimeLocal(banner.endsAt),
    });
  };

  const closeForm = () => {
    setShowCreateForm(false);
    setEditingId(null);
  };

  const handleUploadImage = async (
    file: File,
    target: "desktop" | "mobile"
  ) => {
    if (target === "desktop") setUploadingDesktop(true);
    else setUploadingMobile(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("preset", "banner");

      const res = await fetch("/api/v1/upload", {
        method: "POST",
        body: formData,
      });
      const data: { url?: string; error?: string } = await res
        .json()
        .catch(() => ({}));

      if (!res.ok || !data.url) {
        throw new Error(data.error || "فشل رفع الصورة");
      }

      setForm((prev) =>
        target === "desktop"
          ? { ...prev, imageUrl: data.url! }
          : { ...prev, mobileImageUrl: data.url! }
      );
      toast.success(
        target === "desktop"
          ? "تم رفع صورة الحاسوب وضغطها إلى WebP"
          : "تم رفع صورة الموبايل وضغطها إلى WebP"
      );
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "فشل رفع الصورة");
    } finally {
      if (target === "desktop") setUploadingDesktop(false);
      else setUploadingMobile(false);
    }
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.imageUrl.trim()) {
      toast.error("يرجى رفع صورة البانر للحاسوب (3:1) أولاً");
      return;
    }

    if (form.linkKind === "product" && !form.linkProductCode.trim()) {
      toast.error("يرجى إدخال رمز المادة (matCode) للمنتج المستهدف");
      return;
    }

    if (form.startsAt && form.endsAt) {
      const startMs = new Date(form.startsAt).getTime();
      const endMs = new Date(form.endsAt).getTime();
      if (endMs < startMs) {
        toast.error("تاريخ نهاية العرض يجب أن يكون بعد تاريخ البداية");
        return;
      }
    }

    const payload = {
      title: form.title.trim() || null,
      imageUrl: form.imageUrl.trim(),
      mobileImageUrl: form.mobileImageUrl.trim() || null,
      linkUrl: buildLinkUrlFromForm(form),
      displayOrder: parseInt(form.displayOrder || "0", 10) || 0,
      isActive: form.isActive,
      startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
      endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
    };

    setSaving(true);
    try {
      if (editingId !== null) {
        const res = await fetch(`/api/v1/admin/banners/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data: { banner?: AdminBannerItem; error?: string } = await res
          .json()
          .catch(() => ({}));
        if (!res.ok || !data.banner) {
          throw new Error(data.error || "فشل تحديث البانر");
        }
        setBanners((prev) =>
          sortBannersList(
            prev.map((b) => (b.id === editingId ? data.banner! : b))
          )
        );
        toast.success("تم تحديث البانر بنجاح");
        closeForm();
      } else {
        const res = await fetch("/api/v1/admin/banners", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data: { banner?: AdminBannerItem; error?: string } = await res
          .json()
          .catch(() => ({}));
        if (!res.ok || !data.banner) {
          throw new Error(data.error || "فشل إضافة البانر");
        }
        setBanners((prev) => sortBannersList([...prev, data.banner!]));
        toast.success("تم إضافة البانر بنجاح");
        closeForm();
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "حدث خطأ غير متوقع");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (banner: AdminBannerItem) => {
    setBusyId(banner.id);
    try {
      const res = await fetch(`/api/v1/admin/banners/${banner.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !banner.isActive }),
      });
      const data: { banner?: AdminBannerItem; error?: string } = await res
        .json()
        .catch(() => ({}));
      if (!res.ok || !data.banner) {
        throw new Error(data.error || "فشل تحديث الحالة");
      }
      setBanners((prev) =>
        sortBannersList(
          prev.map((b) => (b.id === banner.id ? data.banner! : b))
        )
      );
      toast.success(
        data.banner.isActive ? "تم تفعيل البانر" : "تم إخفاء البانر عن الواجهة"
      );
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "فشل تحديث الحالة");
    } finally {
      setBusyId(null);
    }
  };

  const handleAdjustOrder = async (banner: AdminBannerItem, delta: number) => {
    setBusyId(banner.id);
    const nextOrder = Math.max(0, banner.displayOrder + delta);
    try {
      const res = await fetch(`/api/v1/admin/banners/${banner.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayOrder: nextOrder }),
      });
      const data: { banner?: AdminBannerItem; error?: string } = await res
        .json()
        .catch(() => ({}));
      if (!res.ok || !data.banner) {
        throw new Error(data.error || "فشل تعديل الترتيب");
      }
      setBanners((prev) =>
        sortBannersList(
          prev.map((b) => (b.id === banner.id ? data.banner! : b))
        )
      );
      toast.success(`تم تحديث الترتيب إلى ${nextOrder}`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "فشل تعديل الترتيب");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: number) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/v1/admin/banners/${id}`, {
        method: "DELETE",
      });
      const data: { error?: string } = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "فشل الحذف");
      setBanners((prev) => prev.filter((b) => b.id !== id));
      if (editingId === id) closeForm();
      setConfirmDeleteId(null);
      toast.success("تم حذف البانر وصوره السحابية بنجاح");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "فشل الحذف");
    } finally {
      setBusyId(null);
    }
  };

  const isFormOpen = showCreateForm || editingId !== null;

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-md border border-[#EAE4DC] p-4">
        <div>
          <h2 className="text-sm font-bold text-[#1C1917]">
            إدارة بانرات الواجهة الرئيسية
          </h2>
          <p className="text-xs text-[#57534E] mt-0.5">
            أضف بانرات للحاسوب (3:1) والموبايل (16:10 أو 4:3) مع روابط حقيقية وجدولة تلقائية.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center gap-1.5 bg-[#5C4033] hover:bg-[#463026] text-white text-xs font-semibold py-2 px-3.5 rounded-md cursor-pointer transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>إضافة بانر جديد</span>
        </button>
      </div>

      {/* Create / Edit Banner Form */}
      {isFormOpen && (
        <form
          onSubmit={handleSubmitForm}
          noValidate
          className="bg-white rounded-md border border-[#EAE4DC] p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#EAE4DC]">
            <h3 className="text-sm font-bold text-[#1C1917]">
              {editingId !== null
                ? `تعديل البانر #${editingId}`
                : "إضافة بانر جديد"}
            </h3>
            <button
              type="button"
              onClick={closeForm}
              className="p-1 rounded-md text-slate-500 hover:bg-[#FAF6F2] hover:text-[#1C1917] cursor-pointer"
              aria-label="إغلاق النموذج"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Image Uploads Grid (Desktop 3:1 + Optional Mobile 16:10 / 4:3) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Desktop Image */}
            <div className="space-y-2 rounded-md border border-[#EAE4DC] bg-[#FAF6F2]/60 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1C1917]">
                  <Monitor className="w-3.5 h-3.5 text-[#5C4033]" />
                  <span>صورة الحاسوب (نسبة 3:1) *</span>
                </span>
                <label className="inline-flex items-center gap-1.5 bg-[#5C4033] hover:bg-[#463026] text-white text-[11px] font-semibold px-2.5 py-1.5 rounded-md cursor-pointer transition-colors">
                  {uploadingDesktop ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )}
                  <span>{form.imageUrl ? "تغيير الصورة" : "رفع صورة"}</span>
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*"
                    disabled={uploadingDesktop}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUploadImage(f, "desktop");
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>

              {form.imageUrl ? (
                <div className="rounded-md overflow-hidden border border-[#EAE4DC] bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={form.imageUrl}
                    alt="معاينة بانر الحاسوب"
                    className="w-full h-auto aspect-[3/1] object-cover block"
                  />
                </div>
              ) : (
                <div className="aspect-[3/1] rounded-md border border-dashed border-stone-300 bg-white flex items-center justify-center text-xs text-stone-400">
                  المقاس المقترح: 1600×533 بكسل (WebP تلقائي)
                </div>
              )}
            </div>

            {/* Mobile Image (Optional) */}
            <div className="space-y-2 rounded-md border border-[#EAE4DC] bg-[#FAF6F2]/60 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1C1917]">
                  <Smartphone className="w-3.5 h-3.5 text-[#B87333]" />
                  <span>صورة الموبايل (16:10 أو 4:3 — اختياري)</span>
                </span>
                <div className="flex items-center gap-1.5">
                  {form.mobileImageUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, mobileImageUrl: "" }))
                      }
                      className="text-[11px] font-semibold text-red-600 hover:underline px-1.5 py-1 cursor-pointer"
                    >
                      إزالة
                    </button>
                  )}
                  <label className="inline-flex items-center gap-1.5 bg-white hover:bg-[#FAF6F2] text-[#5C4033] border border-[#5C4033]/30 text-[11px] font-semibold px-2.5 py-1.5 rounded-md cursor-pointer transition-colors">
                    {uploadingMobile ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {form.mobileImageUrl ? "تغيير الصورة" : "رفع صورة موبايل"}
                    </span>
                    <input
                      type="file"
                      className="hidden"
                      accept="image/*"
                      disabled={uploadingMobile}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleUploadImage(f, "mobile");
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
              </div>

              {form.mobileImageUrl ? (
                <div className="rounded-md overflow-hidden border border-[#EAE4DC] bg-white max-w-[260px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={form.mobileImageUrl}
                    alt="معاينة بانر الموبايل"
                    className="w-full h-auto aspect-[16/10] object-cover block"
                  />
                </div>
              ) : (
                <div className="aspect-[3/1] rounded-md border border-dashed border-stone-300 bg-white flex items-center justify-center text-xs text-stone-400 px-3 text-center">
                  اختياري — في حال تركه فارغاً تُعرض صورة الحاسوب بالكامل دون اقتطاع
                </div>
              )}
            </div>
          </div>

          {/* Metadata & Link Picker */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                عنوان البانر (اختياري — للوصف وسهولة الإدارة)
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder="مثال: عروض رمضان للأدوات المنزلية"
                className="w-full rounded-md border border-[#EAE4DC] px-3 py-2 text-xs text-[#1C1917] bg-white focus:outline-none focus:border-[#5C4033]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                وجهة الرابط عند النقر
              </label>
              <select
                value={form.linkKind}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    linkKind: e.target.value as LinkKind,
                  }))
                }
                className="w-full rounded-md border border-[#EAE4DC] px-3 py-2 text-xs text-[#1C1917] bg-white focus:outline-none focus:border-[#5C4033]"
              >
                <option value="none">بدون رابط</option>
                <option value="offers">صفحة عروض التوفير</option>
                <option value="newest">صفحة وصل حديثاً</option>
                <option value="all">جميع المنتجات</option>
                <option value="category">قسم محدد من المتجر</option>
                <option value="product">منتج محدد (برمز المادة matCode)</option>
                <option value="custom">رابط مخصص</option>
              </select>
            </div>

            <div>
              {form.linkKind === "category" && (
                <>
                  <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                    اختر القسم
                  </label>
                  <select
                    value={form.linkCategoryPrefix}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        linkCategoryPrefix: e.target.value,
                      }))
                    }
                    className="w-full rounded-md border border-[#EAE4DC] px-3 py-2 text-xs text-[#1C1917] bg-white focus:outline-none focus:border-[#5C4033]"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.codePrefix}>
                        {cat.nameAr} ({cat.codePrefix})
                      </option>
                    ))}
                  </select>
                </>
              )}

              {form.linkKind === "product" && (
                <>
                  <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                    رمز المادة (matCode)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={form.linkProductCode}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        linkProductCode: e.target.value,
                      }))
                    }
                    placeholder="مثال: 10245"
                    className="w-full rounded-md border border-[#EAE4DC] px-3 py-2 text-xs font-mono text-left text-[#1C1917] bg-white focus:outline-none focus:border-[#5C4033]"
                  />
                </>
              )}

              {form.linkKind === "custom" && (
                <>
                  <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                    الرابط المخصص
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={form.linkCustomUrl}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        linkCustomUrl: e.target.value,
                      }))
                    }
                    placeholder="/category/all أو https://..."
                    className="w-full rounded-md border border-[#EAE4DC] px-3 py-2 text-xs font-mono text-left text-[#1C1917] bg-white focus:outline-none focus:border-[#5C4033]"
                  />
                </>
              )}

              {(form.linkKind === "none" ||
                form.linkKind === "all" ||
                form.linkKind === "offers" ||
                form.linkKind === "newest") && (
                <>
                  <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                    الرابط النهائي
                  </label>
                  <div
                    dir="ltr"
                    className="w-full rounded-md border border-[#EAE4DC] bg-[#FAF6F2] px-3 py-2 text-xs font-mono text-[#57534E] truncate"
                  >
                    {buildLinkUrlFromForm(form) || "—"}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Order, Active Toggle, Scheduling */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-end">
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                ترتيب العرض (الأصغر أولاً)
              </label>
              <input
                type="number"
                min={0}
                value={form.displayOrder}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, displayOrder: e.target.value }))
                }
                className="w-full rounded-md border border-[#EAE4DC] px-3 py-2 text-xs tabular-nums text-[#1C1917] bg-white focus:outline-none focus:border-[#5C4033]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                تاريخ بدء العرض (اختياري)
              </label>
              <input
                type="datetime-local"
                dir="ltr"
                value={form.startsAt}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, startsAt: e.target.value }))
                }
                className="w-full rounded-md border border-[#EAE4DC] px-3 py-2 text-xs text-[#1C1917] bg-white focus:outline-none focus:border-[#5C4033]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                تاريخ انتهاء العرض (اختياري)
              </label>
              <input
                type="datetime-local"
                dir="ltr"
                value={form.endsAt}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, endsAt: e.target.value }))
                }
                className="w-full rounded-md border border-[#EAE4DC] px-3 py-2 text-xs text-[#1C1917] bg-white focus:outline-none focus:border-[#5C4033]"
              />
            </div>

            <div className="flex items-center justify-between rounded-md border border-[#EAE4DC] bg-[#FAF6F2] px-3 py-2">
              <span className="text-xs font-semibold text-[#1C1917]">
                تفعيل البانر
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={form.isActive}
                onClick={() =>
                  setForm((prev) => ({ ...prev, isActive: !prev.isActive }))
                }
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors ${
                  form.isActive ? "bg-[#5C4033]" : "bg-stone-300"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition mt-0.5 ${
                    form.isActive ? "-translate-x-4" : "-translate-x-0.5"
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#EAE4DC]">
            <button
              type="button"
              onClick={closeForm}
              className="px-3.5 py-2 rounded-md border border-[#EAE4DC] bg-white hover:bg-[#FAF6F2] text-xs font-semibold text-[#57534E] cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving || uploadingDesktop || uploadingMobile}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#5C4033] hover:bg-[#463026] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>
                {editingId !== null ? "حفظ التعديلات" : "نشر البانر"}
              </span>
            </button>
          </div>
        </form>
      )}

      {/* Banners List */}
      <div className="bg-white rounded-md border border-[#EAE4DC] p-4">
        {banners.length === 0 ? (
          <div className="text-center py-12 space-y-2">
            <p className="text-sm font-bold text-[#1C1917]">
              لا توجد بانرات مضافة حالياً
            </p>
            <p className="text-xs text-[#57534E]">
              أضف بانر الواجهة الرئيسية ليعرض للزبائن بدلاً من البطاقة الترحيبية الافتراضية.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {banners.map((banner) => {
              const badge = getBannerScheduleBadge(banner);
              const isBusy = busyId === banner.id;
              return (
                <div
                  key={banner.id}
                  className={`rounded-md border border-[#EAE4DC] overflow-hidden transition-opacity ${
                    !banner.isActive ? "opacity-75 bg-[#FAF6F2]/50" : "bg-white"
                  }`}
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 p-3.5 items-center">
                    {/* Previews */}
                    <div className="lg:col-span-5 flex items-center gap-3">
                      <div className="flex-1 rounded-md overflow-hidden border border-[#EAE4DC] bg-[#FAF6F2]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={banner.imageUrl}
                          alt={banner.title || `بانر ${banner.id}`}
                          className="w-full h-auto aspect-[3/1] object-cover block"
                        />
                      </div>
                      {banner.mobileImageUrl && (
                        <div
                          className="w-20 shrink-0 rounded-md overflow-hidden border border-[#EAE4DC] bg-[#FAF6F2]"
                          title="صورة الموبايل"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={banner.mobileImageUrl}
                            alt="نسخة الموبايل"
                            className="w-full h-auto aspect-[4/3] object-cover block"
                          />
                        </div>
                      )}
                    </div>

                    {/* Metadata */}
                    <div className="lg:col-span-4 space-y-1.5 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold border ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                        <span className="text-[11px] font-mono text-[#57534E] bg-[#FAF6F2] border border-[#EAE4DC] px-2 py-0.5 rounded-md tabular-nums">
                          الترتيب: {banner.displayOrder}
                        </span>
                        {banner.mobileImageUrl && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B87333]">
                            <Smartphone className="w-3 h-3" />
                            <span>موبايل مخصص</span>
                          </span>
                        )}
                      </div>

                      <div className="font-bold text-[#1C1917] text-sm">
                        {banner.title || `بانر #${banner.id}`}
                      </div>

                      <div className="flex items-center gap-1.5 text-[#57534E]">
                        <Link2 className="w-3.5 h-3.5 text-[#B87333] shrink-0" />
                        <span className="truncate">
                          {formatLinkLabel(banner.linkUrl, categories)}
                        </span>
                      </div>

                      {(banner.startsAt || banner.endsAt) && (
                        <div className="flex items-center gap-1.5 text-[11px] text-[#57534E]">
                          <Calendar className="w-3.5 h-3.5 text-[#5C4033] shrink-0" />
                          <span>
                            {banner.startsAt
                              ? `من ${new Date(banner.startsAt).toLocaleDateString("ar-LB")}`
                              : "فوري"}
                            {" ← "}
                            {banner.endsAt
                              ? `إلى ${new Date(banner.endsAt).toLocaleDateString("ar-LB")}`
                              : "مفتوح"}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Controls */}
                    <div className="lg:col-span-3 flex flex-wrap items-center justify-end gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleAdjustOrder(banner, -1)}
                        title="تقديم للأمام"
                        className="p-1.5 rounded-md border border-[#EAE4DC] bg-white hover:bg-[#FAF6F2] text-[#5C4033] disabled:opacity-50 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleAdjustOrder(banner, 1)}
                        title="تأخير للخلف"
                        className="p-1.5 rounded-md border border-[#EAE4DC] bg-white hover:bg-[#FAF6F2] text-[#5C4033] disabled:opacity-50 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleActive(banner)}
                        title={banner.isActive ? "إخفاء البانر" : "تفعيل البانر"}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#EAE4DC] bg-white hover:bg-[#FAF6F2] text-xs font-semibold text-[#1C1917] disabled:opacity-50 cursor-pointer"
                      >
                        {banner.isActive ? (
                          <EyeOff className="w-3.5 h-3.5 text-stone-500" />
                        ) : (
                          <Eye className="w-3.5 h-3.5 text-emerald-600" />
                        )}
                        <span>{banner.isActive ? "إخفاء" : "تفعيل"}</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => openEditForm(banner)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#EAE4DC] bg-white hover:border-[#5C4033] text-xs font-semibold text-[#5C4033] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>تعديل</span>
                      </button>

                      {confirmDeleteId === banner.id ? (
                        <div className="inline-flex items-center gap-1 bg-red-50 border border-red-200 rounded-md px-2 py-1">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(banner.id)}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-red-700 hover:text-red-800 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>تأكيد</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-[11px] text-stone-500 hover:text-stone-700 px-1 cursor-pointer"
                          >
                            إلغاء
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(banner.id)}
                          title="حذف البانر"
                          className="p-1.5 rounded-md border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 disabled:opacity-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
