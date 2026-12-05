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
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-shopay-black">الأقسام</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            إجمالي الأقسام: {categories.length} • نشط: {activeCount} • مخفي: {hiddenCount}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateForm((v) => !v)}
          className="inline-flex items-center justify-center gap-2 bg-shopay-purple hover:bg-shopay-black text-white font-semibold px-4 py-2 rounded-lg text-sm transition-colors cursor-pointer self-start sm:self-auto"
        >
          {showCreateForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showCreateForm ? "إغلاق النموذج" : "إضافة قسم"}</span>
        </button>
      </div>

      {/* Create New Category Card */}
      {showCreateForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-xl border border-gray-200/80 p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] space-y-4"
        >
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <h3 className="text-sm font-bold text-shopay-black">إنشاء قسم جديد</h3>
            <span className="text-[11px] bg-gray-100 text-gray-600 font-semibold px-2.5 py-0.5 rounded-full">
              مطابق لرمز البادئة في المنارة
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                الاسم العربي <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={newCategory.nameAr}
                onChange={(e) => setNewCategory({ ...newCategory, nameAr: e.target.value })}
                placeholder="مثال: أدوات منزلية"
                className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm text-shopay-black focus:outline-none focus:border-shopay-purple focus:ring-2 focus:ring-shopay-purple/15"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                الاسم الإنجليزي
              </label>
              <input
                type="text"
                dir="ltr"
                value={newCategory.nameEn}
                onChange={(e) => setNewCategory({ ...newCategory, nameEn: e.target.value })}
                placeholder="Home Appliances"
                className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm text-left text-shopay-black focus:outline-none focus:border-shopay-purple focus:ring-2 focus:ring-shopay-purple/15"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                رمز البادئة <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                dir="ltr"
                value={newCategory.codePrefix}
                onChange={(e) => setNewCategory({ ...newCategory, codePrefix: e.target.value })}
                placeholder="15"
                className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm font-mono text-left text-shopay-black focus:outline-none focus:border-shopay-purple focus:ring-2 focus:ring-shopay-purple/15"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                ترتيب العرض
              </label>
              <input
                type="number"
                value={newCategory.displayOrder}
                onChange={(e) => setNewCategory({ ...newCategory, displayOrder: e.target.value })}
                className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm font-mono text-shopay-black focus:outline-none focus:border-shopay-purple focus:ring-2 focus:ring-shopay-purple/15"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-gray-100">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={newCategory.isActive}
                onChange={(e) => setNewCategory({ ...newCategory, isActive: e.target.checked })}
                className="w-4 h-4 accent-shopay-purple rounded"
              />
              <span>إظهار القسم مباشرة في واجهة المتجر</span>
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="px-3.5 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-xs cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={creating}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-shopay-purple hover:bg-shopay-black text-white font-semibold text-xs disabled:opacity-50 cursor-pointer"
              >
                {creating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>حفظ القسم</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Categories Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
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
      toast.success("تم تحديث صورة القسم");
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
      toast.success(
        data.category.isActive
          ? `تم تفعيل القسم "${data.category.nameAr}"`
          : `تم إخفاء القسم "${data.category.nameAr}"`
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

    if (!window.confirm(`هل أنت متأكد من حذف القسم "${category.nameAr}" نهائياً؟`)) return;

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/v1/admin/categories/${category.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "تعذّر حذف القسم");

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
      className={`bg-white rounded-xl border p-4 flex flex-col gap-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-all ${
        category.isActive ? "border-gray-200/80" : "border-amber-200 bg-gray-50/60"
      }`}
    >
      {/* Top Info */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-bold text-base text-shopay-black truncate">{category.nameAr}</h3>
            <span
              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                category.isActive
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-gray-100 text-gray-600 border-gray-200"
              }`}
            >
              {category.isActive ? "نشط" : "مخفي"}
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-gray-500 mt-1">
            <span className="font-mono bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded">
              #{category.codePrefix}
            </span>
            <span>ترتيب {category.displayOrder}</span>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 bg-gray-100 text-gray-700 font-semibold text-[11px] px-2.5 py-1 rounded-full shrink-0">
          <Package className="w-3 h-3 text-shopay-purple" />
          <span>{productCount}</span>
        </span>
      </div>

      {/* Image */}
      <div className="relative aspect-[2.1/1] bg-gray-50 rounded-lg overflow-hidden flex items-center justify-center border border-gray-200/70">
        {category.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={category.imageUrl}
            alt={category.nameAr}
            className="object-cover w-full h-full"
          />
        ) : (
          <div className="flex flex-col items-center gap-1 text-gray-300">
            <ImageIcon className="w-7 h-7" />
            <span className="text-[11px] font-medium text-gray-400">بدون صورة</span>
          </div>
        )}
        {isUploading && (
          <div className="absolute inset-0 bg-white/80 flex items-center justify-center">
            <Loader2 className="w-5 h-5 text-shopay-purple animate-spin" />
          </div>
        )}
      </div>

      {/* Inline Edit */}
      {isEditing && (
        <form
          onSubmit={handleSaveEdit}
          className="bg-gray-50 rounded-lg p-3 space-y-2.5 border border-gray-200"
        >
          <div>
            <label className="block text-[11px] font-semibold text-gray-700 mb-1">الاسم العربي</label>
            <input
              type="text"
              required
              value={editValues.nameAr}
              onChange={(e) => setEditValues({ ...editValues, nameAr: e.target.value })}
              className="w-full bg-white border border-gray-200 rounded-md px-2.5 py-1.5 text-xs text-shopay-black focus:outline-none focus:border-shopay-purple"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-gray-700 mb-1">الاسم الإنجليزي</label>
            <input
              type="text"
              dir="ltr"
              value={editValues.nameEn}
              onChange={(e) => setEditValues({ ...editValues, nameEn: e.target.value })}
              className="w-full bg-white border border-gray-200 rounded-md px-2.5 py-1.5 text-xs text-left text-shopay-black focus:outline-none focus:border-shopay-purple"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-gray-700 mb-1">رمز البادئة</label>
              <input
                type="text"
                required
                dir="ltr"
                value={editValues.codePrefix}
                onChange={(e) => setEditValues({ ...editValues, codePrefix: e.target.value })}
                className="w-full bg-white border border-gray-200 rounded-md px-2.5 py-1.5 text-xs font-mono text-left text-shopay-black focus:outline-none focus:border-shopay-purple"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-gray-700 mb-1">الترتيب</label>
              <input
                type="number"
                value={editValues.displayOrder}
                onChange={(e) => setEditValues({ ...editValues, displayOrder: e.target.value })}
                className="w-full bg-white border border-gray-200 rounded-md px-2.5 py-1.5 text-xs font-mono text-shopay-black focus:outline-none focus:border-shopay-purple"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-2.5 py-1 rounded-md bg-white border border-gray-200 text-xs font-semibold text-gray-600 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-shopay-purple hover:bg-shopay-black text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              {isSaving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
              <span>حفظ</span>
            </button>
          </div>
        </form>
      )}

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-2 mt-auto pt-1">
        <label className="bg-shopay-purple hover:bg-shopay-black text-white text-xs font-semibold py-2 px-3 rounded-lg cursor-pointer text-center transition-colors flex items-center justify-center gap-1.5">
          <ImageIcon className="w-3.5 h-3.5" />
          <span>الصورة</span>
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
          className="bg-white border border-gray-200 hover:border-shopay-purple hover:text-shopay-purple text-gray-700 text-xs font-semibold py-2 px-3 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Pencil className="w-3.5 h-3.5" />
          <span>{isEditing ? "إغلاق" : "تعديل"}</span>
        </button>

        <button
          type="button"
          onClick={handleToggleActive}
          disabled={isToggling}
          className="bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-semibold py-2 px-3 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          {isToggling ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : category.isActive ? (
            <EyeOff className="w-3.5 h-3.5 text-gray-500" />
          ) : (
            <Eye className="w-3.5 h-3.5 text-shopay-purple" />
          )}
          <span>{category.isActive ? "إخفاء" : "تفعيل"}</span>
        </button>

        <button
          type="button"
          onClick={handleDelete}
          disabled={isDeleting}
          title={productCount > 0 ? `محمي لارتباطه بـ ${productCount} منتج` : "حذف القسم"}
          className={`text-xs font-semibold py-2 px-3 rounded-lg border transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${
            productCount > 0
              ? "bg-gray-50 border-gray-200 text-gray-400 hover:text-red-600 hover:border-red-200"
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
          <span>{productCount > 0 ? "محمي" : "حذف"}</span>
        </button>
      </div>
    </div>
  );
}
