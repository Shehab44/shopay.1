"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Loader2,
  Image as ImageIcon,
  Plus,
  Eye,
  EyeOff,
  Trash2,
  Save,
  FolderTree,
  Package,
  ShieldAlert,
  Pencil,
  X,
} from "lucide-react";

export interface AdminCategoryItem {
  id: number;
  nameAr: string;
  nameEn: string | null;
  codePrefix: string;
  displayOrder: number;
  isActive: boolean;
  imageUrl: string | null;
  _count: {
    products: number;
  };
}

export default function CategoriesClient({
  initialCategories,
}: {
  initialCategories: AdminCategoryItem[];
}) {
  const [categories, setCategories] = useState<AdminCategoryItem[]>(initialCategories);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newCategory, setNewCategory] = useState({
    nameAr: "",
    nameEn: "",
    codePrefix: "",
    displayOrder: String(initialCategories.length + 1),
    isActive: true,
  });

  const activeCount = categories.filter((c) => c.isActive).length;
  const hiddenCount = categories.length - activeCount;

  const sortCategories = (list: AdminCategoryItem[]) =>
    [...list].sort((a, b) => a.displayOrder - b.displayOrder || a.id - b.id);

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
          displayOrder: parseInt(newCategory.displayOrder, 10) || 0,
          isActive: newCategory.isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "تعذّر إنشاء القسم");
      }

      setCategories((prev) => sortCategories([...prev, data.category]));
      setNewCategory({
        nameAr: "",
        nameEn: "",
        codePrefix: "",
        displayOrder: String(categories.length + 2),
        isActive: true,
      });
      setShowCreateForm(false);
      toast.success(`تم إنشاء القسم "${data.category.nameAr}" بنجاح`);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "حدث خطأ غير متوقع");
    } finally {
      setCreating(false);
    }
  };

  const handleUpdated = (updated: AdminCategoryItem) => {
    setCategories((prev) =>
      sortCategories(prev.map((c) => (c.id === updated.id ? updated : c)))
    );
  };

  const handleDeleted = (deletedId: number) => {
    setCategories((prev) => prev.filter((c) => c.id !== deletedId));
  };

  return (
    <div className="space-y-6">
      {/* Header & Stats */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-shopay-black flex items-center gap-2.5">
            <FolderTree className="w-7 h-7 text-shopay-purple" />
            <span>إدارة الأقسام الكاملة</span>
          </h1>
          <p className="text-sm text-shopay-black/60 mt-1">
            إنشاء وتعديل وترتيب الأقسام، التحكم بظهورها في المتجر، ورفع صور الأقسام مع حماية كاملة للأقسام المرتبطة بمنتجات.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateForm((v) => !v)}
          className="inline-flex items-center justify-center gap-2 bg-shopay-purple hover:bg-shopay-black text-white font-bold px-5 py-3 rounded-xl shadow-sm transition-colors cursor-pointer shrink-0"
        >
          {showCreateForm ? <X className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
          <span>{showCreateForm ? "إغلاق النموذج" : "إضافة قسم جديد"}</span>
        </button>
      </div>

      {/* Quick Counters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-shopay-gray-light rounded-2xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <div className="text-xs font-bold text-shopay-black/60">إجمالي الأقسام</div>
            <div className="text-2xl font-black text-shopay-black mt-1">{categories.length}</div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-shopay-purple/10 text-shopay-purple flex items-center justify-center">
            <FolderTree className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-shopay-gray-light rounded-2xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <div className="text-xs font-bold text-shopay-black/60">أقسام نشطة بالمتجر</div>
            <div className="text-2xl font-black text-shopay-purple mt-1">{activeCount}</div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-400/20 text-shopay-black flex items-center justify-center">
            <Eye className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-shopay-gray-light rounded-2xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <div className="text-xs font-bold text-shopay-black/60">أقسام مخفية</div>
            <div className="text-2xl font-black text-shopay-black/60 mt-1">{hiddenCount}</div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-shopay-gray-light text-shopay-black/60 flex items-center justify-center">
            <EyeOff className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Create New Category Form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-2xl border-2 border-shopay-purple/30 p-6 shadow-sm space-y-5"
        >
          <div className="flex items-center justify-between border-b border-shopay-gray-light pb-3">
            <h2 className="text-lg font-black text-shopay-black flex items-center gap-2">
              <Plus className="w-5 h-5 text-shopay-purple" />
              <span>إنشاء قسم جديد</span>
            </h2>
            <span className="text-xs bg-amber-400/20 text-shopay-black font-bold px-3 py-1 rounded-full">
              مطابق لنظام المنارة (codePrefix)
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-shopay-black mb-1.5">
                الاسم العربي <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={newCategory.nameAr}
                onChange={(e) => setNewCategory({ ...newCategory, nameAr: e.target.value })}
                placeholder="مثال: أدوات منزلية"
                className="w-full bg-shopay-gray-light/70 border border-shopay-gray-light rounded-xl px-3.5 py-2.5 text-sm text-shopay-black focus:outline-none focus:ring-2 focus:ring-shopay-purple/40"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-shopay-black mb-1.5">
                الاسم الإنجليزي (اختياري)
              </label>
              <input
                type="text"
                dir="ltr"
                value={newCategory.nameEn}
                onChange={(e) => setNewCategory({ ...newCategory, nameEn: e.target.value })}
                placeholder="e.g. Home Appliances"
                className="w-full bg-shopay-gray-light/70 border border-shopay-gray-light rounded-xl px-3.5 py-2.5 text-sm text-shopay-black focus:outline-none focus:ring-2 focus:ring-shopay-purple/40 text-left"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-shopay-black mb-1.5">
                رمز البادئة (codePrefix) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                dir="ltr"
                value={newCategory.codePrefix}
                onChange={(e) => setNewCategory({ ...newCategory, codePrefix: e.target.value })}
                placeholder="مثال: 15 أو 0115"
                className="w-full bg-shopay-gray-light/70 border border-shopay-gray-light rounded-xl px-3.5 py-2.5 text-sm font-mono text-shopay-black focus:outline-none focus:ring-2 focus:ring-shopay-purple/40 text-left"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-shopay-black mb-1.5">
                ترتيب العرض
              </label>
              <input
                type="number"
                value={newCategory.displayOrder}
                onChange={(e) => setNewCategory({ ...newCategory, displayOrder: e.target.value })}
                className="w-full bg-shopay-gray-light/70 border border-shopay-gray-light rounded-xl px-3.5 py-2.5 text-sm font-mono text-shopay-black focus:outline-none focus:ring-2 focus:ring-shopay-purple/40"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <label className="inline-flex items-center gap-2.5 text-sm font-bold text-shopay-black cursor-pointer">
              <input
                type="checkbox"
                checked={newCategory.isActive}
                onChange={(e) => setNewCategory({ ...newCategory, isActive: e.target.checked })}
                className="w-4 h-4 accent-shopay-purple rounded"
              />
              <span>إظهار القسم مباشرة في واجهة المتجر</span>
            </label>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="px-4 py-2.5 rounded-xl bg-shopay-gray-light text-shopay-black font-bold text-sm hover:bg-shopay-black/10 transition-colors cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={creating}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-shopay-purple hover:bg-shopay-black text-white font-bold text-sm transition-colors disabled:opacity-50 cursor-pointer"
              >
                {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>{creating ? "جاري الحفظ..." : "حفظ القسم الجديد"}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Categories Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {categories.map((cat) => (
          <CategoryCard
            key={cat.id}
            category={cat}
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
  onUpdated,
  onDeleted,
}: {
  category: AdminCategoryItem;
  onUpdated: (updated: AdminCategoryItem) => void;
  onDeleted: (deletedId: number) => void;
}) {
  const [isUploading, setIsUploading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isToggling, setIsToggling] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [editValues, setEditValues] = useState({
    nameAr: category.nameAr,
    nameEn: category.nameEn || "",
    codePrefix: category.codePrefix,
    displayOrder: String(category.displayOrder),
  });

  const productCount = category._count?.products ?? 0;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const uploadRes = await fetch("/api/v1/upload", {
        method: "POST",
        body: formData,
      });

      if (!uploadRes.ok) throw new Error("فشل رفع الصورة");

      const { url } = await uploadRes.json();

      const updateRes = await fetch(`/api/v1/admin/categories/${category.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrl: url }),
      });

      const updateData = await updateRes.json();
      if (!updateRes.ok) throw new Error(updateData.error || "فشل تحديث صورة القسم");

      onUpdated(updateData.category);
      toast.success("تم تحديث صورة القسم بنجاح");
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "فشل رفع الصورة");
    } finally {
      setIsUploading(false);
      e.target.value = "";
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
          displayOrder: parseInt(editValues.displayOrder, 10) || 0,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "فشل تحديث بيانات القسم");

      onUpdated(data.category);
      setIsEditing(false);
      toast.success(`تم حفظ تعديلات القسم "${data.category.nameAr}"`);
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
      toast.success(
        data.category.isActive
          ? `تم تفعيل القسم "${data.category.nameAr}" في المتجر`
          : `تم إخفاء القسم "${data.category.nameAr}" من المتجر`
      );
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "حدث خطأ");
    } finally {
      setIsToggling(false);
    }
  };

  const handleDelete = async () => {
    if (productCount > 0) {
      toast.error(
        `لا يمكن حذف القسم "${category.nameAr}" لأنه مرتبط بـ ${productCount} منتج. قم بنقل المنتجات أو إخفاء القسم بدلاً من حذفه.`
      );
      return;
    }

    const confirmed = window.confirm(
      `هل أنت متأكد من حذف القسم "${category.nameAr}" نهائياً؟`
    );
    if (!confirmed) return;

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/v1/admin/categories/${category.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "تعذّر حذف القسم");
      }

      onDeleted(category.id);
      toast.success(`تم حذف القسم "${category.nameAr}" بنجاح`);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "فشل حذف القسم");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      className={`bg-white rounded-2xl border p-5 flex flex-col gap-4 shadow-sm transition-all ${
        category.isActive
          ? "border-shopay-gray-light"
          : "border-amber-400/50 bg-shopay-gray-light/25 opacity-90"
      }`}
    >
      {/* Top Row: Name + Status + Product Count */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-black text-lg text-shopay-black truncate">{category.nameAr}</h3>
            <span
              className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                category.isActive
                  ? "bg-shopay-purple/10 text-shopay-purple"
                  : "bg-amber-400/25 text-shopay-black"
              }`}
            >
              {category.isActive ? "نشط" : "مخفي"}
            </span>
          </div>
          <div className="flex items-center gap-3 text-xs text-shopay-black/60 mt-1 flex-wrap">
            <span className="font-mono bg-shopay-gray-light px-2 py-0.5 rounded text-shopay-black">
              بادئة: {category.codePrefix}
            </span>
            <span>ترتيب: {category.displayOrder}</span>
            {category.nameEn && category.nameEn !== category.nameAr && (
              <span dir="ltr" className="truncate max-w-[140px]">
                {category.nameEn}
              </span>
            )}
          </div>
        </div>

        <div className="inline-flex items-center gap-1 bg-shopay-gray-light text-shopay-black font-bold text-xs px-2.5 py-1.5 rounded-xl shrink-0">
          <Package className="w-3.5 h-3.5 text-shopay-purple" />
          <span>{productCount} منتج</span>
        </div>
      </div>

      {/* Category Banner Image */}
      <div className="relative aspect-[2/1] bg-shopay-gray-light/60 rounded-xl overflow-hidden flex items-center justify-center border border-shopay-gray-light">
        {category.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={category.imageUrl}
            alt={category.nameAr}
            className="object-cover w-full h-full"
          />
        ) : (
          <div className="flex flex-col items-center gap-1 text-shopay-black/30">
            <ImageIcon className="w-8 h-8" />
            <span className="text-xs font-semibold">بدون صورة قسم</span>
          </div>
        )}
        {isUploading && (
          <div className="absolute inset-0 bg-shopay-black/40 flex items-center justify-center">
            <Loader2 className="w-6 h-6 text-white animate-spin" />
          </div>
        )}
      </div>

      {/* Inline Edit Form */}
      {isEditing && (
        <form
          onSubmit={handleSaveEdit}
          className="bg-shopay-gray-light/50 rounded-xl p-3.5 space-y-3 border border-shopay-purple/20"
        >
          <div>
            <label className="block text-xs font-bold text-shopay-black mb-1">الاسم العربي</label>
            <input
              type="text"
              required
              value={editValues.nameAr}
              onChange={(e) => setEditValues({ ...editValues, nameAr: e.target.value })}
              className="w-full bg-white border border-shopay-gray-light rounded-lg px-3 py-1.5 text-sm text-shopay-black focus:outline-none focus:ring-2 focus:ring-shopay-purple/40"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-shopay-black mb-1">الاسم الإنجليزي</label>
            <input
              type="text"
              dir="ltr"
              value={editValues.nameEn}
              onChange={(e) => setEditValues({ ...editValues, nameEn: e.target.value })}
              className="w-full bg-white border border-shopay-gray-light rounded-lg px-3 py-1.5 text-sm text-shopay-black focus:outline-none focus:ring-2 focus:ring-shopay-purple/40 text-left"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-bold text-shopay-black mb-1">رمز البادئة</label>
              <input
                type="text"
                required
                dir="ltr"
                value={editValues.codePrefix}
                onChange={(e) => setEditValues({ ...editValues, codePrefix: e.target.value })}
                className="w-full bg-white border border-shopay-gray-light rounded-lg px-3 py-1.5 text-sm font-mono text-shopay-black focus:outline-none focus:ring-2 focus:ring-shopay-purple/40 text-left"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-shopay-black mb-1">الترتيب</label>
              <input
                type="number"
                value={editValues.displayOrder}
                onChange={(e) => setEditValues({ ...editValues, displayOrder: e.target.value })}
                className="w-full bg-white border border-shopay-gray-light rounded-lg px-3 py-1.5 text-sm font-mono text-shopay-black focus:outline-none focus:ring-2 focus:ring-shopay-purple/40"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setEditValues({
                  nameAr: category.nameAr,
                  nameEn: category.nameEn || "",
                  codePrefix: category.codePrefix,
                  displayOrder: String(category.displayOrder),
                });
                setIsEditing(false);
              }}
              className="px-3 py-1.5 rounded-lg bg-white border border-shopay-gray-light text-xs font-bold text-shopay-black hover:bg-shopay-gray-light cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-shopay-purple hover:bg-shopay-black text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
            >
              {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>حفظ</span>
            </button>
          </div>
        </form>
      )}

      {/* Actions */}
      <div className="grid grid-cols-2 gap-2 pt-1 mt-auto">
        <label className="bg-shopay-purple hover:bg-shopay-black text-white text-xs font-bold py-2.5 px-3 rounded-xl cursor-pointer text-center transition-colors flex items-center justify-center gap-1.5">
          <ImageIcon className="w-4 h-4" />
          <span>تغيير الصورة</span>
          <input
            type="file"
            className="hidden"
            accept="image/*"
            onChange={handleFileChange}
            disabled={isUploading}
          />
        </label>

        <button
          type="button"
          onClick={() => {
            setEditValues({
              nameAr: category.nameAr,
              nameEn: category.nameEn || "",
              codePrefix: category.codePrefix,
              displayOrder: String(category.displayOrder),
            });
            setIsEditing((v) => !v);
          }}
          className="bg-shopay-gray-light hover:bg-amber-400/30 text-shopay-black text-xs font-bold py-2.5 px-3 rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Pencil className="w-3.5 h-3.5" />
          <span>{isEditing ? "إغلاق التعديل" : "تعديل البيانات"}</span>
        </button>

        <button
          type="button"
          onClick={handleToggleActive}
          disabled={isToggling}
          className={`text-xs font-bold py-2.5 px-3 rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${
            category.isActive
              ? "bg-amber-400/20 hover:bg-amber-400/35 text-shopay-black"
              : "bg-shopay-purple/10 hover:bg-shopay-purple/20 text-shopay-purple"
          }`}
        >
          {isToggling ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : category.isActive ? (
            <EyeOff className="w-3.5 h-3.5" />
          ) : (
            <Eye className="w-3.5 h-3.5" />
          )}
          <span>{category.isActive ? "إخفاء القسم" : "تفعيل القسم"}</span>
        </button>

        <button
          type="button"
          onClick={handleDelete}
          disabled={isDeleting}
          title={
            productCount > 0
              ? `محمي من الحذف لارتباطه بـ ${productCount} منتج`
              : "حذف القسم نهائياً"
          }
          className={`text-xs font-bold py-2.5 px-3 rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${
            productCount > 0
              ? "bg-shopay-gray-light/70 text-shopay-black/50 hover:bg-red-50 hover:text-red-600"
              : "bg-red-50 hover:bg-red-600 text-red-600 hover:text-white"
          }`}
        >
          {isDeleting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : productCount > 0 ? (
            <ShieldAlert className="w-3.5 h-3.5" />
          ) : (
            <Trash2 className="w-3.5 h-3.5" />
          )}
          <span>{productCount > 0 ? "محمي (مرتبط)" : "حذف القسم"}</span>
        </button>
      </div>
    </div>
  );
}
