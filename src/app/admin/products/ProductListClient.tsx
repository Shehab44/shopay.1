/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import {
  Camera,
  Check,
  Edit3,
  Loader2,
  Image as ImageIcon,
  Pencil,
} from "lucide-react";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import { getMoreProducts, type AdminProductTab } from "./actions";
import { toast } from "sonner";
import type { StaffRole } from "@/lib/roles";

interface Category {
  id: number;
  codePrefix: string;
  nameAr: string;
}

/**
 * Instant click-to-upload/replace thumbnail directly inside the product table row.
 */
function InlineQuickImageCell({
  productId,
  nameAr,
  currentImageUrl,
  canUpload,
  onUploaded,
}: {
  productId: number;
  nameAr: string;
  currentImageUrl: string | null;
  canUpload: boolean;
  onUploaded: (newUrl: string) => void;
}) {
  const [imageUrl, setImageUrl] = useState<string | null>(currentImageUrl);
  const [uploading, setUploading] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setImageUrl(currentImageUrl);
  }, [currentImageUrl]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      toast.error("يرجى اختيار صورة بصيغة JPG أو PNG أو WebP");
      e.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("حجم الصورة يتجاوز الحد الأقصى (5MB)");
      e.target.value = "";
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(`/api/v1/admin/products/${productId}/image`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "فشل رفع الصورة");
      }

      setImageUrl(data.imageUrl);
      onUploaded(data.imageUrl);
      setJustSaved(true);
      toast.success("تم رفع الصورة وحفظها");
      setTimeout(() => setJustSaved(false), 2000);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "فشل رفع الصورة");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  if (!canUpload) {
    return (
      <div className="w-12 h-12 rounded-lg border border-gray-200 bg-gray-50 overflow-hidden flex items-center justify-center shrink-0">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt={nameAr} className="w-full h-full object-cover" />
        ) : (
          <ImageIcon className="w-4 h-4 text-gray-300" />
        )}
      </div>
    );
  }

  return (
    <div className="relative inline-flex items-center">
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleFileChange}
        disabled={uploading}
      />
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        disabled={uploading}
        title={imageUrl ? "اضغط لتغيير الصورة" : "اضغط لرفع صورة الصنف"}
        className={`group relative w-14 h-14 rounded-xl overflow-hidden flex items-center justify-center shrink-0 transition-all cursor-pointer ${
          imageUrl
            ? "border border-gray-200 bg-white hover:border-shopay-purple"
            : "border-2 border-dashed border-gray-300 bg-gray-50 hover:border-shopay-purple hover:bg-shopay-purple/[0.04]"
        }`}
      >
        {imageUrl ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageUrl} alt={nameAr} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-shopay-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white gap-0.5">
              <Camera className="w-4 h-4" />
              <span className="text-[10px] font-bold">تغيير</span>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center text-gray-400 group-hover:text-shopay-purple gap-0.5">
            <Camera className="w-4 h-4" />
            <span className="text-[10px] font-semibold">رفع</span>
          </div>
        )}

        {uploading && (
          <div className="absolute inset-0 bg-white/85 flex items-center justify-center">
            <Loader2 className="w-5 h-5 text-shopay-purple animate-spin" />
          </div>
        )}
      </button>

      {justSaved && (
        <span className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-xs">
          <Check className="w-3 h-3" />
        </span>
      )}
    </div>
  );
}

/**
 * Inline Price Editor (ADMIN & ACCOUNTANT): click price -> edit -> Enter saves instantly & silently locks price.
 */
function InlinePriceCell({
  product,
  onUpdated,
}: {
  product: any;
  onUpdated: (updated: any) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<string>(String(product.price ?? 0));
  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isEditing) {
      setDraft(String(product.price ?? 0));
    }
  }, [product.price, isEditing]);

  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isEditing]);

  const commit = async () => {
    const parsed = parseFloat(draft);
    if (!Number.isFinite(parsed) || parsed < 0) {
      toast.error("يرجى إدخال سعر رقمي صحيح");
      setDraft(String(product.price ?? 0));
      setIsEditing(false);
      return;
    }

    if (parsed === Number(product.price ?? 0)) {
      setIsEditing(false);
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/v1/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ price: parsed }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "تعذّر حفظ السعر");
      }

      onUpdated(data.product);
      setIsEditing(false);
      setSavedFlash(true);
      if (data.autoPublished) {
        toast.success("تم حفظ السعر ونشر المنتج تلقائياً في المتجر");
      }
      setTimeout(() => setSavedFlash(false), 2200);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "فشل حفظ السعر");
      setDraft(String(product.price ?? 0));
      setIsEditing(false);
    } finally {
      setSaving(false);
    }
  };

  if (isEditing) {
    return (
      <div className="inline-flex items-center gap-1.5" dir="ltr">
        <span className="text-xs font-bold text-gray-400">{CURRENCY_SYMBOL}</span>
        <input
          ref={inputRef}
          type="number"
          step="0.01"
          min="0"
          value={draft}
          disabled={saving}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commit();
            } else if (e.key === "Escape") {
              setDraft(String(product.price ?? 0));
              setIsEditing(false);
            }
          }}
          className="w-24 bg-white border border-shopay-purple rounded-lg px-2 py-1 text-sm font-bold text-shopay-black focus:outline-none focus:ring-2 focus:ring-shopay-purple/20"
        />
        {saving && <Loader2 className="w-3.5 h-3.5 animate-spin text-shopay-purple" />}
      </div>
    );
  }

  const currentPrice = Number(product.price ?? 0);

  return (
    <div className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={() => setIsEditing(true)}
        title="اضغط لتعديل السعر مباشرة (Enter للحفظ)"
        className={`group inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-colors cursor-pointer text-sm font-bold ${
          currentPrice <= 0
            ? "bg-amber-50 border-amber-200 text-amber-800 hover:border-shopay-purple"
            : "bg-transparent border-transparent hover:bg-gray-100 hover:border-gray-200 text-shopay-black"
        }`}
        dir="ltr"
      >
        <span>
          {CURRENCY_SYMBOL}
          {currentPrice.toFixed(2)}
        </span>
        <Pencil className="w-3 h-3 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
      </button>

      {savedFlash && (
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
          <Check className="w-3 h-3" />
          <span>حُفظ</span>
        </span>
      )}
    </div>
  );
}

/**
 * Inline Arabic Name Editor (PHOTOGRAPHER & ADMIN/ACCOUNTANT): click name -> edit -> Enter saves & silently locks name.
 */
function InlineNameCell({
  product,
  onUpdated,
}: {
  product: any;
  onUpdated: (updated: any) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<string>(product.nameAr || "");
  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isEditing) {
      setDraft(product.nameAr || "");
    }
  }, [product.nameAr, isEditing]);

  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isEditing]);

  const commit = async () => {
    const clean = draft.trim();
    if (!clean) {
      toast.error("اسم المنتج لا يمكن أن يكون فارغاً");
      setDraft(product.nameAr || "");
      setIsEditing(false);
      return;
    }

    if (clean === product.nameAr) {
      setIsEditing(false);
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/v1/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nameAr: clean }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "تعذّر حفظ الاسم");
      }

      onUpdated(data.product);
      setIsEditing(false);
      setSavedFlash(true);
      setTimeout(() => setSavedFlash(false), 2200);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "فشل حفظ الاسم");
      setDraft(product.nameAr || "");
      setIsEditing(false);
    } finally {
      setSaving(false);
    }
  };

  if (isEditing) {
    return (
      <div className="flex items-center gap-1.5 min-w-[220px]">
        <input
          ref={inputRef}
          type="text"
          value={draft}
          disabled={saving}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commit();
            } else if (e.key === "Escape") {
              setDraft(product.nameAr || "");
              setIsEditing(false);
            }
          }}
          className="w-full bg-white border border-shopay-purple rounded-lg px-2.5 py-1.5 text-sm font-semibold text-shopay-black focus:outline-none focus:ring-2 focus:ring-shopay-purple/20"
        />
        {saving && <Loader2 className="w-4 h-4 animate-spin text-shopay-purple shrink-0" />}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 max-w-[320px]">
      <button
        type="button"
        onClick={() => setIsEditing(true)}
        title="اضغط لتعديل الاسم مباشرة (Enter للحفظ)"
        className="group text-right inline-flex items-center gap-1.5 px-2 py-1 -mr-2 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer min-w-0"
      >
        <span className="font-semibold text-shopay-black text-sm leading-snug truncate">
          {product.nameAr}
        </span>
        <Pencil className="w-3 h-3 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
      </button>

      {savedFlash && (
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full shrink-0">
          <Check className="w-3 h-3" />
          <span>حُفظ</span>
        </span>
      )}
    </div>
  );
}

/**
 * Compact Category Select for ADMIN/ACCOUNTANT
 */
function InlineCategoryCell({
  product,
  categories,
  onUpdated,
}: {
  product: any;
  categories: Category[];
  onUpdated: (updated: any) => void;
}) {
  const [saving, setSaving] = useState(false);

  const handleChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setSaving(true);
    try {
      const res = await fetch(`/api/v1/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId: val ? parseInt(val, 10) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "فشل تحديث القسم");
      onUpdated(data.product);
      toast.success("تم تحديث القسم");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "فشل تحديث القسم");
    } finally {
      setSaving(false);
    }
  };

  return (
    <select
      value={product.categoryId ? String(product.categoryId) : ""}
      disabled={saving}
      onChange={handleChange}
      className="max-w-[165px] text-xs font-medium bg-white border border-gray-200 hover:border-gray-300 text-gray-700 rounded-lg px-2 py-1.5 focus:outline-none focus:border-shopay-purple disabled:opacity-50"
    >
      <option value="">بدون قسم</option>
      {categories.map((c) => (
        <option key={c.id} value={c.id}>
          {c.nameAr}
        </option>
      ))}
    </select>
  );
}

export default function ProductListClient({
  initialProducts,
  categories = [],
  q,
  activeTab,
  selectedCategoryId,
  userRole = "ADMIN",
}: {
  initialProducts: any[];
  categories?: Category[];
  q: string;
  activeTab: AdminProductTab;
  selectedCategoryId?: number | null;
  userRole?: StaffRole;
}) {
  const isPhotographer = userRole === "PHOTOGRAPHER";
  const canUploadImages = userRole === "ADMIN" || userRole === "PHOTOGRAPHER";

  const [products, setProducts] = useState<any[]>(initialProducts);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(initialProducts.length === 30);
  const [prevInitial, setPrevInitial] = useState(initialProducts);
  const [isLoading, setIsLoading] = useState(false);
  const [togglingStatusId, setTogglingStatusId] = useState<number | null>(null);
  const loaderRef = useRef<HTMLDivElement>(null);

  if (initialProducts !== prevInitial) {
    setPrevInitial(initialProducts);
    setProducts(initialProducts);
    setPage(1);
    setHasMore(initialProducts.length === 30);
  }

  const handleProductUpdated = (updatedProduct: any) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === updatedProduct.id ? { ...p, ...updatedProduct } : p))
    );
  };

  const handleToggleActive = async (product: any) => {
    setTogglingStatusId(product.id);
    try {
      const res = await fetch(`/api/v1/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !product.isActive }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "فشل تغيير الحالة");
      handleProductUpdated(data.product);
      toast.success(data.product.isActive ? "تم نشر المنتج" : "تم إخفاء المنتج");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "فشل تغيير الحالة");
    } finally {
      setTogglingStatusId(null);
    }
  };

  const loadMore = useCallback(async () => {
    if (isLoading) return;
    setIsLoading(true);
    try {
      const nextPage = page + 1;
      const newProducts = await getMoreProducts(
        q,
        activeTab,
        (nextPage - 1) * 30,
        30,
        selectedCategoryId
      );

      if (newProducts.length === 0) {
        setHasMore(false);
      } else {
        setProducts((prev) => {
          const unique = newProducts.filter((np: any) => !prev.some((p) => p.id === np.id));
          return [...prev, ...unique];
        });
        setPage(nextPage);
        if (newProducts.length < 30) setHasMore(false);
      }
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, page, q, activeTab, selectedCategoryId]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMore && !isLoading) {
          loadMore();
        }
      },
      { threshold: 0.1 }
    );

    const current = loaderRef.current;
    if (current) observer.observe(current);
    return () => {
      if (current) observer.unobserve(current);
    };
  }, [hasMore, isLoading, loadMore]);

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-right">
        <thead className="bg-gray-50/80 text-gray-500 text-xs border-b border-gray-100">
          <tr>
            <th className="px-4 py-3 font-semibold w-20">الصورة</th>
            <th className="px-4 py-3 font-semibold">
              {isPhotographer ? "اسم الصنف (تعديل مباشر)" : "المنتج"}
            </th>
            <th className="px-4 py-3 font-semibold">القسم</th>
            <th className="px-4 py-3 font-semibold">المخزون</th>
            {!isPhotographer && (
              <>
                <th className="px-4 py-3 font-semibold">السعر (تعديل مباشر)</th>
                <th className="px-4 py-3 font-semibold">الحالة</th>
                <th className="px-4 py-3 font-semibold text-left">تعديل</th>
              </>
            )}
          </tr>
        </thead>

        <tbody className="divide-y divide-gray-100 text-sm">
          {products.map((product) => (
            <tr key={product.id} className="hover:bg-gray-50/70 transition-colors">
              {/* Image Cell */}
              <td className="px-4 py-3">
                <InlineQuickImageCell
                  productId={product.id}
                  nameAr={product.nameAr}
                  currentImageUrl={product.mainImageUrl}
                  canUpload={canUploadImages}
                  onUploaded={(newUrl) =>
                    handleProductUpdated({ id: product.id, mainImageUrl: newUrl })
                  }
                />
              </td>

              {/* Name & MatCode Cell */}
              <td className="px-4 py-3">
                <InlineNameCell product={product} onUpdated={handleProductUpdated} />
                <div className="text-[11px] font-mono text-gray-400 mt-0.5">
                  #{product.matCode}
                </div>
              </td>

              {/* Category Cell */}
              <td className="px-4 py-3">
                {isPhotographer ? (
                  <span className="text-xs font-medium text-gray-600 bg-gray-100 px-2.5 py-1 rounded-md">
                    {product.category?.nameAr || "بدون قسم"}
                  </span>
                ) : (
                  <InlineCategoryCell
                    product={product}
                    categories={categories}
                    onUpdated={handleProductUpdated}
                  />
                )}
              </td>

              {/* Stock Cell */}
              <td className="px-4 py-3 whitespace-nowrap">
                {product.stockQuantity > 0 ? (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                    متوفر ({product.stockQuantity})
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-500">
                    نافد (0)
                  </span>
                )}
              </td>

              {/* Business Columns — strictly hidden from PHOTOGRAPHER */}
              {!isPhotographer && (
                <>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <InlinePriceCell product={product} onUpdated={handleProductUpdated} />
                  </td>

                  <td className="px-4 py-3 whitespace-nowrap">
                    <button
                      type="button"
                      disabled={togglingStatusId === product.id}
                      onClick={() => handleToggleActive(product)}
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-50 ${
                        product.isActive
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                          : "bg-gray-100 text-gray-600 border-gray-200 hover:bg-gray-200"
                      }`}
                    >
                      {product.isActive ? "منشور" : "مخفي"}
                    </button>
                  </td>

                  <td className="px-4 py-3 text-left whitespace-nowrap">
                    <Link
                      href={`/admin/products/${product.id}/edit`}
                      title="تفاصيل الصنف والصور المتعددة"
                      className="inline-flex items-center justify-center p-2 rounded-lg text-gray-500 hover:text-shopay-purple hover:bg-shopay-purple/10 transition-colors"
                    >
                      <Edit3 className="w-4 h-4" />
                    </Link>
                  </td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>

      {products.length === 0 && (
        <div className="py-14 text-center text-sm text-gray-500">
          لا توجد منتجات مطابقة في هذا التبويب حالياً.
        </div>
      )}

      {hasMore && (
        <div ref={loaderRef} className="py-6 flex justify-center">
          <Loader2 className="w-5 h-5 text-shopay-purple animate-spin" />
        </div>
      )}
    </div>
  );
}
