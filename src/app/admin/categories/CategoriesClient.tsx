"use client";

import { useState } from "react";
import { toast } from "sonner";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import {
  Loader2,
  Image as ImageIcon,
  Plus,
  Eye,
  EyeOff,
  Trash2,
  Save,
  ShieldAlert,
  Pencil,
  X,
  FolderTree,
  RectangleHorizontal,
} from "lucide-react";

export interface AdminCategoryItem {
  id: number;
  nameAr: string;
  nameEn: string | null;
  codePrefix: string;
  displayOrder: number;
  isActive: boolean;
  imageUrl: string | null;
  bannerImageUrl: string | null;
  parentId: number | null;
  parent?: {
    id: number;
    nameAr: string;
    codePrefix: string;
  } | null;
  _count: {
    products: number;
    children?: number;
  };
}

function getDescendantIds(
  categoryId: number,
  allCategories: AdminCategoryItem[]
): Set<number> {
  const result = new Set<number>([categoryId]);
  let added = true;
  while (added) {
    added = false;
    for (const cat of allCategories) {
      if (cat.parentId !== null && result.has(cat.parentId) && !result.has(cat.id)) {
        result.add(cat.id);
        added = true;
      }
    }
  }
  return result;
}

export default function CategoriesClient({
  initialCategories,
}: {
  initialCategories: AdminCategoryItem[];
}) {
  const [categories, setCategories] = useState<AdminCategoryItem[]>(initialCategories);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [uploadingCreateBanner, setUploadingCreateBanner] = useState(false);
  const [newCategory, setNewCategory] = useState({
    nameAr: "",
    nameEn: "",
    codePrefix: "",
    parentId: "",
    bannerImageUrl: "",
    displayOrder: String(initialCategories.length + 1),
    isActive: true,
  });

  const activeCount = categories.filter((c) => c.isActive).length;
  const hiddenCount = categories.length - activeCount;

  const sortCategories = (list: AdminCategoryItem[]) =>
    [...list].sort((a, b) => a.displayOrder - b.displayOrder || a.id - b.id);

  const handleUploadNewBanner = async (file: File) => {
    setUploadingCreateBanner(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("preset", "banner");
      const res = await fetch("/api/v1/upload", { method: "POST", body: formData });
      const data: { url?: string; error?: string } = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) throw new Error(data.error || "فشل رفع بانر القسم");
      setNewCategory((prev) => ({ ...prev, bannerImageUrl: data.url! }));
      toast.success("تم رفع صورة بانر القسم");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "فشل رفع الصورة");
    } finally {
      setUploadingCreateBanner(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategory.nameAr.trim() || !newCategory.codePrefix.trim()) {
      toast.error("الاسم العربي ورمز البادئة مطلوبان");
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/v1/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nameAr: newCategory.nameAr.trim(),
          nameEn: newCategory.nameEn.trim() || newCategory.nameAr.trim(),
          codePrefix: newCategory.codePrefix.trim(),
          parentId: newCategory.parentId ? Number(newCategory.parentId) : null,
          bannerImageUrl: newCategory.bannerImageUrl.trim() || null,
          displayOrder: parseInt(newCategory.displayOrder, 10) || 0,
          isActive: newCategory.isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "تعذّر إنشاء القسم");

      setCategories((prev) => sortCategories([...prev, data.category]));
      setNewCategory({
        nameAr: "",
        nameEn: "",
        codePrefix: "",
        parentId: "",
        bannerImageUrl: "",
        displayOrder: String(categories.length + 2),
        isActive: true,
      });
      setShowCreateForm(false);
      toast.success(`تم إنشاء القسم "${data.category.nameAr}"`);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "حدث خطأ غير متوقع");
    } finally {
      setCreating(false);
    }
  };

  const handleUpdated = (updated: AdminCategoryItem) => {
    setCategories((prev) =>
      sortCategories(
        prev.map((c) => {
          if (c.id === updated.id) return updated;
          if (c.parentId === updated.id) {
            return {
              ...c,
              parent: {
                id: updated.id,
                nameAr: updated.nameAr,
                codePrefix: updated.codePrefix,
              },
            };
          }
          return c;
        })
      )
    );
  };

  const handleDeleted = (deletedId: number) => {
    setCategories((prev) =>
      prev
        .filter((c) => c.id !== deletedId)
        .map((c) =>
          c.parentId === deletedId ? { ...c, parentId: null, parent: null } : c
        )
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="text-xs text-slate-500 tabular-nums">
          إجمالي الأقسام: <span className="font-bold text-[#1C1917]">{categories.length}</span> • نشط:{" "}
          <span className="font-bold text-emerald-700">{activeCount}</span> • مخفي:{" "}
          <span className="font-bold text-slate-700">{hiddenCount}</span>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateForm((v) => !v)}
          className="inline-flex items-center justify-center gap-1.5 bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white font-semibold px-3.5 py-2 rounded-md text-xs transition-colors cursor-pointer self-start sm:self-auto"
        >
          {showCreateForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{showCreateForm ? "إغلاق" : "إضافة قسم"}</span>
        </button>
      </div>

      {showCreateForm && (
        <form
          onSubmit={handleCreate}
          noValidate
          className="bg-white rounded-md border border-[#EAE4DC] p-4 space-y-3.5"
        >
          <div className="flex items-center justify-between border-b border-[#EAE4DC] pb-2.5">
            <h3 className="text-xs font-bold text-[#1C1917]">إنشاء قسم جديد</h3>
            <span className="text-[11px] bg-slate-100 border border-[#EAE4DC] text-slate-600 font-medium px-2 py-0.5 rounded-[4px]">
              codePrefix & Hierarchy
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                الاسم العربي <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                value={newCategory.nameAr}
                onChange={(e) => setNewCategory({ ...newCategory, nameAr: e.target.value })}
                placeholder="مثال: أدوات منزلية"
                className="w-full bg-white border border-[#EAE4DC] rounded-md px-3 py-1.5 text-sm text-[#1C1917] focus:outline-none focus:border-[var(--brand-primary)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                الاسم الإنجليزي
              </label>
              <input
                type="text"
                dir="ltr"
                value={newCategory.nameEn}
                onChange={(e) => setNewCategory({ ...newCategory, nameEn: e.target.value })}
                placeholder="Home Appliances"
                className="w-full bg-white border border-[#EAE4DC] rounded-md px-3 py-1.5 text-sm text-left text-[#1C1917] focus:outline-none focus:border-[var(--brand-primary)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                رمز البادئة <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                dir="ltr"
                value={newCategory.codePrefix}
                onChange={(e) => setNewCategory({ ...newCategory, codePrefix: e.target.value })}
                placeholder="15"
                className="w-full bg-white border border-[#EAE4DC] rounded-md px-3 py-1.5 text-sm font-mono tabular-nums text-left text-[#1C1917] focus:outline-none focus:border-[var(--brand-primary)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                القسم الأب (اختياري)
              </label>
              <select
                value={newCategory.parentId}
                onChange={(e) => setNewCategory({ ...newCategory, parentId: e.target.value })}
                className="w-full bg-white border border-[#EAE4DC] rounded-md px-3 py-1.5 text-sm text-[#1C1917] focus:outline-none focus:border-[var(--brand-primary)]"
              >
                <option value="">قسم رئيسي (بدون أب)</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.nameAr} (#{cat.codePrefix})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                ترتيب العرض
              </label>
              <input
                type="number"
                value={newCategory.displayOrder}
                onChange={(e) => setNewCategory({ ...newCategory, displayOrder: e.target.value })}
                className="w-full bg-white border border-[#EAE4DC] rounded-md px-3 py-1.5 text-sm font-mono tabular-nums text-[#1C1917] focus:outline-none focus:border-[var(--brand-primary)]"
              />
            </div>
          </div>

          {/* Optional Split-Header Banner Upload */}
          <div className="rounded-md border border-[#EAE4DC] bg-[#FAF6F2]/70 p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {newCategory.bannerImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={newCategory.bannerImageUrl}
                  alt="معاينة بانر القسم"
                  className="w-24 h-12 rounded object-cover border border-[#EAE4DC] bg-white"
                />
              ) : (
                <div className="w-24 h-12 rounded border border-dashed border-stone-300 bg-white flex items-center justify-center text-stone-400">
                  <RectangleHorizontal className="w-4 h-4" />
                </div>
              )}
              <div>
                <p className="text-xs font-semibold text-[#1C1917]">
                  صورة بانر رأس القسم (50/50 — اختياري)
                </p>
                <p className="text-[11px] text-[#57534E]">
                  تُعرض في رأس صفحة القسم المقسوم لإبراز هوية القسم.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {newCategory.bannerImageUrl && (
                <button
                  type="button"
                  onClick={() => setNewCategory((prev) => ({ ...prev, bannerImageUrl: "" }))}
                  className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                >
                  إزالة
                </button>
              )}
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#EAE4DC] bg-white hover:border-[#5C4033] text-xs font-semibold text-[#5C4033] cursor-pointer">
                {uploadingCreateBanner ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <ImageIcon className="w-3.5 h-3.5" />
                )}
                <span>رفع بانر القسم</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={uploadingCreateBanner}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleUploadNewBanner(f);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#EAE4DC]">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={newCategory.isActive}
                onChange={(e) => setNewCategory({ ...newCategory, isActive: e.target.checked })}
                className="w-4 h-4 accent-[var(--brand-primary)] rounded"
              />
              <span>إظهار القسم مباشرة في المتجر</span>
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="px-3 py-1.5 rounded-md border border-[#EAE4DC] bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={creating || uploadingCreateBanner}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white font-semibold text-xs disabled:opacity-50 cursor-pointer"
              >
                {creating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>حفظ</span>
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {categories.map((cat) => (
          <CategoryCard
            key={cat.id}
            category={cat}
            allCategories={categories}
            onUpdated={handleUpdated}
            onDeleted={handleDeleted}
          />
        ))}
      </div>
    </div>
  );
}

function CategoryCard({
  category,
  allCategories,
  onUpdated,
  onDeleted,
}: {
  category: AdminCategoryItem;
  allCategories: AdminCategoryItem[];
  onUpdated: (updated: AdminCategoryItem) => void;
  onDeleted: (deletedId: number) => void;
}) {
  const [isUploading, setIsUploading] = useState(false);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isToggling, setIsToggling] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const [editValues, setEditValues] = useState({
    nameAr: category.nameAr,
    nameEn: category.nameEn || "",
    codePrefix: category.codePrefix,
    parentId: category.parentId ? String(category.parentId) : "",
    displayOrder: String(category.displayOrder),
  });

  const productCount = category._count?.products ?? 0;
  const childrenCount = category._count?.children ?? 0;
  const blockedParentIds = getDescendantIds(category.id, allCategories);
  const allowedParents = allCategories.filter((c) => !blockedParentIds.has(c.id));

  const handleFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: "imageUrl" | "bannerImageUrl"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (field === "imageUrl") setIsUploading(true);
    else setIsUploadingBanner(true);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("preset", field === "bannerImageUrl" ? "banner" : "category");

    try {
      const uploadRes = await fetch("/api/v1/upload", { method: "POST", body: formData });
      const uploadData = await uploadRes.json().catch(() => ({}));
      if (!uploadRes.ok) throw new Error(uploadData.error || "فشل رفع الصورة");
      const { url } = uploadData;

      const updateRes = await fetch(`/api/v1/admin/categories/${category.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: url }),
      });
      const updateData = await updateRes.json();
      if (!updateRes.ok) throw new Error(updateData.error || "فشل تحديث الصورة");

      onUpdated(updateData.category);
      toast.success(
        field === "bannerImageUrl"
          ? "تم تحديث بانر رأس القسم بنجاح"
          : "تم تحديث صورة القسم بنجاح"
      );
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "فشل رفع الصورة");
    } finally {
      if (field === "imageUrl") setIsUploading(false);
      else setIsUploadingBanner(false);
      e.target.value = "";
    }
  };

  const handleRemoveBanner = async () => {
    setIsUploadingBanner(true);
    try {
      const updateRes = await fetch(`/api/v1/admin/categories/${category.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bannerImageUrl: null }),
      });
      const updateData = await updateRes.json();
      if (!updateRes.ok) throw new Error(updateData.error || "تعذّر إزالة البانر");
      onUpdated(updateData.category);
      toast.success("تمت إزالة بانر القسم");
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "حدث خطأ");
    } finally {
      setIsUploadingBanner(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editValues.nameAr.trim() || !editValues.codePrefix.trim()) {
      toast.error("الاسم العربي ورمز البادئة مطلوبان");
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch(`/api/v1/admin/categories/${category.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nameAr: editValues.nameAr.trim(),
          nameEn: editValues.nameEn.trim() || editValues.nameAr.trim(),
          codePrefix: editValues.codePrefix.trim(),
          parentId: editValues.parentId ? Number(editValues.parentId) : null,
          displayOrder: parseInt(editValues.displayOrder, 10) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "فشل تحديث القسم");

      onUpdated(data.category);
      setIsEditing(false);
      toast.success(`تم حفظ تعديلات "${data.category.nameAr}"`);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "فشل تحديث القسم");
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async () => {
    setIsToggling(true);
    try {
      const res = await fetch(`/api/v1/admin/categories/${category.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !category.isActive }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "فشل تغيير حالة القسم");

      onUpdated(data.category);
      toast.success(data.category.isActive ? "تم تفعيل القسم" : "تم إخفاء القسم");
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "حدث خطأ");
    } finally {
      setIsToggling(false);
    }
  };

  const handleRequestDelete = () => {
    if (productCount > 0) {
      toast.error(
        `لا يمكن حذف القسم "${category.nameAr}" لأنه مرتبط بـ ${productCount} منتج. قم بنقل المنتجات أو إخفاء القسم بدلاً من حذفه.`
      );
      return;
    }
    setConfirmDeleteOpen(true);
  };

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/v1/admin/categories/${category.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "تعذّر حذف القسم");

      setConfirmDeleteOpen(false);
      onDeleted(category.id);
      toast.success(`تم حذف القسم "${category.nameAr}"`);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "فشل حذف القسم");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      className={`bg-white rounded-md border p-4 flex flex-col gap-3 ${
        category.isActive ? "border-[#EAE4DC]" : "border-amber-200 bg-slate-50/70"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-bold text-sm text-[#1C1917] truncate">{category.nameAr}</h3>
            <span
              className={`text-[11px] font-semibold px-1.5 py-0.5 rounded-[4px] border ${
                category.isActive
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-slate-100 text-slate-600 border-[#EAE4DC]"
              }`}
            >
              {category.isActive ? "نشط" : "مخفي"}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 mt-1 tabular-nums">
            <span className="font-mono bg-slate-100 border border-[#EAE4DC] text-slate-700 px-1.5 py-0.5 rounded-[4px]">
              #{category.codePrefix}
            </span>
            <span>ترتيب {category.displayOrder}</span>
            {category.parent && (
              <span className="inline-flex items-center gap-1 bg-[#FAF6F2] border border-[#EAE4DC] text-[#5C4033] px-1.5 py-0.5 rounded-[4px] font-semibold">
                <FolderTree className="w-3 h-3 text-[#B87333]" />
                <span>تابع لـ: {category.parent.nameAr}</span>
              </span>
            )}
            {childrenCount > 0 && (
              <span className="inline-flex items-center gap-1 bg-[#F3EFEA] text-[#5C4033] px-1.5 py-0.5 rounded-[4px] font-semibold">
                {childrenCount} فرعي
              </span>
            )}
          </div>
        </div>

        <span className="bg-slate-100 border border-[#EAE4DC] text-slate-700 font-semibold text-[11px] px-2 py-0.5 rounded-[4px] tabular-nums shrink-0">
          {productCount.toLocaleString("en-US")} صنف
        </span>
      </div>

      {/* Category Thumbnail + Optional Split-Header Banner Preview */}
      <div className="grid grid-cols-2 gap-2">
        <div className="relative aspect-[1.6/1] bg-slate-50 rounded-md overflow-hidden flex items-center justify-center border border-[#EAE4DC]">
          {category.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={category.imageUrl} alt={category.nameAr} className="object-cover w-full h-full" />
          ) : (
            <div className="flex flex-col items-center gap-1 text-slate-300">
              <ImageIcon className="w-5 h-5" />
              <span className="text-[10px] text-slate-400">صورة القسم</span>
            </div>
          )}
          <span className="absolute bottom-1 right-1 bg-black/55 text-white text-[9px] font-semibold px-1.5 py-0.5 rounded">
            الأيقونة
          </span>
          {isUploading && (
            <div className="absolute inset-0 bg-white/80 flex items-center justify-center">
              <Loader2 className="w-5 h-5 text-[var(--brand-primary)] animate-spin" />
            </div>
          )}
        </div>

        <div className="relative aspect-[1.6/1] bg-[#FAF6F2] rounded-md overflow-hidden flex items-center justify-center border border-[#EAE4DC]">
          {category.bannerImageUrl ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={category.bannerImageUrl}
                alt={`بانر ${category.nameAr}`}
                className="object-cover w-full h-full"
              />
              <button
                type="button"
                disabled={isUploadingBanner}
                onClick={handleRemoveBanner}
                title="إزالة بانر القسم"
                className="absolute top-1 left-1 p-1 rounded-full bg-red-600/90 hover:bg-red-700 text-white cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </>
          ) : (
            <div className="flex flex-col items-center gap-1 text-stone-300">
              <RectangleHorizontal className="w-5 h-5" />
              <span className="text-[10px] text-stone-400">بانر 50/50</span>
            </div>
          )}
          <span className="absolute bottom-1 right-1 bg-[#5C4033]/80 text-white text-[9px] font-semibold px-1.5 py-0.5 rounded">
            البانر
          </span>
          {isUploadingBanner && (
            <div className="absolute inset-0 bg-white/80 flex items-center justify-center">
              <Loader2 className="w-5 h-5 text-[var(--brand-primary)] animate-spin" />
            </div>
          )}
        </div>
      </div>

      {isEditing && (
        <form onSubmit={handleSaveEdit} noValidate className="bg-[#FAF7F2] rounded-md p-3 space-y-2 border border-[#EAE4DC]">
          <input
            type="text"
            required
            value={editValues.nameAr}
            onChange={(e) => setEditValues({ ...editValues, nameAr: e.target.value })}
            placeholder="الاسم العربي"
            className="w-full bg-white border border-[#EAE4DC] rounded-md px-2.5 py-1.5 text-xs text-[#1C1917] focus:outline-none focus:border-[var(--brand-primary)]"
          />
          <input
            type="text"
            dir="ltr"
            value={editValues.nameEn}
            onChange={(e) => setEditValues({ ...editValues, nameEn: e.target.value })}
            placeholder="English Name"
            className="w-full bg-white border border-[#EAE4DC] rounded-md px-2.5 py-1.5 text-xs text-left text-[#1C1917] focus:outline-none focus:border-[var(--brand-primary)]"
          />
          <select
            value={editValues.parentId}
            onChange={(e) => setEditValues({ ...editValues, parentId: e.target.value })}
            className="w-full bg-white border border-[#EAE4DC] rounded-md px-2.5 py-1.5 text-xs text-[#1C1917] focus:outline-none focus:border-[var(--brand-primary)]"
          >
            <option value="">قسم رئيسي (بدون قسم أب)</option>
            {allowedParents.map((parent) => (
              <option key={parent.id} value={parent.id}>
                تابع لـ: {parent.nameAr} (#{parent.codePrefix})
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              required
              dir="ltr"
              value={editValues.codePrefix}
              onChange={(e) => setEditValues({ ...editValues, codePrefix: e.target.value })}
              className="w-full bg-white border border-[#EAE4DC] rounded-md px-2.5 py-1.5 text-xs font-mono tabular-nums text-left text-[#1C1917] focus:outline-none focus:border-[var(--brand-primary)]"
            />
            <input
              type="number"
              value={editValues.displayOrder}
              onChange={(e) => setEditValues({ ...editValues, displayOrder: e.target.value })}
              className="w-full bg-white border border-[#EAE4DC] rounded-md px-2.5 py-1.5 text-xs font-mono tabular-nums text-[#1C1917] focus:outline-none focus:border-[var(--brand-primary)]"
            />
          </div>
          <div className="flex items-center justify-end gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-2.5 py-1 rounded-md bg-white border border-[#EAE4DC] text-xs font-semibold text-slate-600 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              {isSaving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
              <span>حفظ</span>
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-2 gap-1.5 mt-auto">
        <label className="bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-xs font-semibold py-1.5 px-2.5 rounded-md cursor-pointer text-center transition-colors flex items-center justify-center gap-1.5">
          <ImageIcon className="w-3.5 h-3.5" />
          <span>الصورة</span>
          <input
            type="file"
            className="hidden"
            accept="image/*"
            onChange={(e) => void handleFileChange(e, "imageUrl")}
            disabled={isUploading}
          />
        </label>

        <label className="bg-[#FAF6F2] hover:bg-[#F3EFEA] border border-[#EAE4DC] text-[#5C4033] text-xs font-semibold py-1.5 px-2.5 rounded-md cursor-pointer text-center transition-colors flex items-center justify-center gap-1.5">
          <RectangleHorizontal className="w-3.5 h-3.5 text-[#B87333]" />
          <span>البانر</span>
          <input
            type="file"
            className="hidden"
            accept="image/*"
            onChange={(e) => void handleFileChange(e, "bannerImageUrl")}
            disabled={isUploadingBanner}
          />
        </label>

        <button
          type="button"
          onClick={() => {
            setEditValues({
              nameAr: category.nameAr,
              nameEn: category.nameEn || "",
              codePrefix: category.codePrefix,
              parentId: category.parentId ? String(category.parentId) : "",
              displayOrder: String(category.displayOrder),
            });
            setIsEditing((v) => !v);
          }}
          className="bg-white border border-[#EAE4DC] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] text-slate-700 text-xs font-semibold py-1.5 px-2.5 rounded-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Pencil className="w-3.5 h-3.5" />
          <span>{isEditing ? "إغلاق" : "تعديل"}</span>
        </button>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={handleToggleActive}
            disabled={isToggling}
            title={category.isActive ? "إخفاء القسم" : "تفعيل القسم"}
            className="bg-white border border-[#EAE4DC] hover:bg-slate-50 text-slate-700 text-xs font-semibold py-1.5 px-2 rounded-md transition-colors flex items-center justify-center cursor-pointer disabled:opacity-50"
          >
            {isToggling ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : category.isActive ? (
              <EyeOff className="w-3.5 h-3.5 text-slate-500" />
            ) : (
              <Eye className="w-3.5 h-3.5 text-[var(--brand-primary)]" />
            )}
          </button>

          <button
            type="button"
            onClick={handleRequestDelete}
            disabled={isDeleting}
            title={productCount > 0 ? `محمي لارتباطه بـ ${productCount} منتج` : "حذف القسم"}
            className={`text-xs font-semibold py-1.5 px-2 rounded-md border transition-colors flex items-center justify-center cursor-pointer disabled:opacity-50 ${
              productCount > 0
                ? "bg-slate-50 border-[#EAE4DC] text-slate-400 hover:text-red-600 hover:border-red-200"
                : "bg-white border-red-200 text-red-600 hover:bg-red-600 hover:text-white"
            }`}
          >
            {isDeleting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : productCount > 0 ? (
              <ShieldAlert className="w-3.5 h-3.5" />
            ) : (
              <Trash2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirmDeleteOpen}
        title="تأكيد حذف القسم"
        message={`هل أنت متأكد من حذف القسم "${category.nameAr}" نهائياً؟ لا يمكن التراجع عن هذا الإجراء.`}
        confirmLabel="حذف نهائياً"
        cancelLabel="إلغاء"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
}
