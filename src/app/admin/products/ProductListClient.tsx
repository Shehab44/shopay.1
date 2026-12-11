/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Camera,
  Check,
  Copy,
  Grid2X2,
  Grid3X3,
  LayoutGrid,
  Loader2,
  Image as ImageIcon,
  Pencil,
  Table2,
  Upload,
} from "lucide-react";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import { getMoreProducts, updateProduct, type AdminProductTab } from "./actions";
import { toast } from "sonner";
import type { StaffRole } from "@/lib/roles";
import type { QuickPhotoStudioSyncPayload } from "@/components/admin/QuickPhotoStudioModal";
import ProductImage from "@/components/ui/ProductImage";

const QuickPhotoStudioModal = dynamic(
  () => import("@/components/admin/QuickPhotoStudioModal"),
  { ssr: false }
);
import ViewDensityHud from "@/components/ui/ViewDensityHud";
import AdminProductsPhotoGrid from "@/components/admin/AdminProductsPhotoGrid";
import {
  ADMIN_PRODUCTS_VIEW_LABELS,
  ADMIN_PRODUCTS_VIEW_LEVELS,
  ADMIN_PRODUCTS_VIEW_STORAGE_KEY,
  type AdminProductsViewLevel,
  useViewDensity,
} from "@/hooks/useViewDensity";

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
];
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

function CopyableCode({ value, emptyLabel = "—" }: { value?: string | null; emptyLabel?: string }) {
  const [copied, setCopied] = useState(false);
  const text = (value || "").trim();

  if (!text) {
    return <span className="text-xs text-slate-400 tabular-nums">{emptyLabel}</span>;
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success(`تم نسخ ${text}`);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error("تعذّر النسخ");
    }
  };

  return (
    <div className="inline-flex items-center gap-1.5 group" dir="ltr">
      <span className="font-mono text-[13px] font-medium text-slate-800 tabular-nums select-all">
        {text}
      </span>
      <button
        type="button"
        onClick={handleCopy}
        title="نسخ"
        aria-label={`نسخ ${text}`}
        className={`p-1 rounded-[4px] border transition-colors cursor-pointer ${
          copied
            ? "border-emerald-300 bg-emerald-50 text-emerald-700"
            : "border-transparent text-slate-400 hover:border-[#EAE4DC] hover:bg-slate-100 hover:text-slate-700"
        }`}
      >
        {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
      </button>
    </div>
  );
}

/**
 * Photographer Studio 3-Way Instant Upload Cell:
 * 1) Click (Camera / Gallery)
 * 2) Drag & Drop
 * 3) Ctrl + V Paste (when focused or hovered)
 */
function StudioImageDropzone({
  productId,
  nameAr,
  currentImageUrl,
  isRowHovered,
  onUploaded,
}: {
  productId: number;
  nameAr: string;
  currentImageUrl: string | null;
  isRowHovered: boolean;
  onUploaded: (newUrl: string) => void;
}) {
  const [imageUrl, setImageUrl] = useState<string | null>(currentImageUrl);
  const [prevImageUrl, setPrevImageUrl] = useState<string | null>(currentImageUrl);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  if (currentImageUrl !== prevImageUrl) {
    setPrevImageUrl(currentImageUrl);
    setImageUrl(currentImageUrl);
  }

  const uploadImageFile = useCallback(
    async (file: File) => {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        toast.error("الصيغ المدعومة: JPG، PNG، WebP فقط");
        return;
      }
      if (file.size > MAX_IMAGE_SIZE) {
        toast.error("حجم الصورة يتجاوز الحد المسموح (10MB)");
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
        setSavedFlash(true);
        toast.success("تم رفع الصورة بنجاح");
        setTimeout(() => setSavedFlash(false), 2000);
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : "فشل رفع الصورة");
      } finally {
        setUploading(false);
      }
    },
    [productId, onUploaded]
  );

  // Support Ctrl + V directly while hovering over this row
  useEffect(() => {
    if (!isRowHovered) return;
    const onWindowPaste = (e: ClipboardEvent) => {
      const activeTag = document.activeElement?.tagName;
      if (activeTag === "INPUT" || activeTag === "TEXTAREA") return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            uploadImageFile(file);
            return;
          }
        }
      }
    };
    window.addEventListener("paste", onWindowPaste);
    return () => window.removeEventListener("paste", onWindowPaste);
  }, [isRowHovered, uploadImageFile]);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) uploadImageFile(file);
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) uploadImageFile(file);
  };

  const handleElementPaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          uploadImageFile(file);
          return;
        }
      }
    }
  };

  return (
    <div className="relative inline-flex items-center gap-2">
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleFileInput}
        disabled={uploading}
      />

      <div
        role="button"
        tabIndex={0}
        onClick={() => !uploading && fileRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (!uploading) fileRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onPaste={handleElementPaste}
        title="انقر لاختيار صورة، أو اسحب وأفلت، أو الصق بـ Ctrl+V"
        className={`group relative w-16 h-16 rounded-md overflow-hidden flex flex-col items-center justify-center shrink-0 transition-colors cursor-pointer outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/40 ${
          isDragging
            ? "border-2 border-[var(--brand-primary)] bg-[var(--brand-primary-subtle)]"
            : imageUrl
            ? "border border-[#EAE4DC] bg-white hover:border-[var(--brand-primary)]"
            : "border border-dashed border-slate-300 bg-slate-50 hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary-subtle)]"
        }`}
      >
        {imageUrl ? (
          <>
            <ProductImage
              matCode={String(productId)}
              databaseImageUrl={imageUrl}
              alt={nameAr}
              fill
              sizes="64px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-slate-950/55 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white gap-0.5">
              <Camera className="w-3.5 h-3.5" />
              <span className="text-[10px] font-semibold">تغيير</span>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center text-slate-400 group-hover:text-[var(--brand-primary)] px-1 text-center">
            {isDragging ? <Upload className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
            <span className="text-[10px] font-semibold mt-0.5 leading-tight">
              {isDragging ? "أفلت هنا" : "رفع / لصق"}
            </span>
          </div>
        )}

        {uploading && (
          <div className="absolute inset-0 bg-white/85 flex items-center justify-center">
            <Loader2 className="w-4 h-4 text-[var(--brand-primary)] animate-spin" />
          </div>
        )}
      </div>

      {savedFlash && (
        <span className="inline-flex items-center px-1.5 py-0.5 rounded-[4px] bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold">
          <Check className="w-3 h-3" />
        </span>
      )}
    </div>
  );
}

/**
 * Inline Arabic Name Editor: Enter saves & silently activates isNameLocked = true.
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
  const [prevName, setPrevName] = useState<string>(product.nameAr || "");
  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  if (!isEditing && (product.nameAr || "") !== prevName) {
    setPrevName(product.nameAr || "");
    setDraft(product.nameAr || "");
  }

  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isEditing]);

  const commit = async () => {
    const clean = draft.trim();
    if (!clean) {
      toast.error("اسم الصنف لا يمكن أن يكون فارغاً");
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
      if (!res.ok) throw new Error(data.error || "تعذّر حفظ الاسم");

      onUpdated(data.product);
      setIsEditing(false);
      setSavedFlash(true);
      setTimeout(() => setSavedFlash(false), 2000);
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
      <div className="flex items-center gap-1.5 min-w-[240px]">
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
          className="w-full bg-white border border-[var(--brand-primary)] rounded-md px-2.5 py-1 text-sm font-medium text-[#1C1917] focus:outline-none"
        />
        {saving && <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--brand-primary)] shrink-0" />}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 max-w-[380px]">
      <button
        type="button"
        onClick={() => setIsEditing(true)}
        title="اضغط لتعديل الاسم (Enter للحفظ)"
        className="group text-right inline-flex items-center gap-1.5 px-1.5 py-0.5 -mr-1.5 rounded-[4px] hover:bg-slate-100 transition-colors cursor-pointer min-w-0"
      >
        <span className="font-semibold text-[#1C1917] text-[13px] leading-snug truncate">
          {product.nameAr}
        </span>
        <Pencil className="w-3 h-3 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
      </button>

      {savedFlash && (
        <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-[4px] shrink-0">
          <Check className="w-3 h-3" />
          <span>حُفظ</span>
        </span>
      )}
    </div>
  );
}

/**
 * Direct Inline Sale Price Input (ACCOUNTANT & ADMIN):
 * Always ready for instant entry -> saves on Enter or Blur -> silently sets isPriceLocked & isReviewed
 * Displays real-time auto-calculated profit margin badge next to the input.
 */
function InlinePricingInputCell({
  product,
  onUpdated,
}: {
  product: any;
  onUpdated: (updated: any) => void;
}) {
  const initialPrice = Number(product.price ?? 0);
  const costPrice = Number(product.costPrice ?? 0);

  const [draft, setDraft] = useState<string>(initialPrice.toFixed(2));
  const [prevPrice, setPrevPrice] = useState(product.price);
  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);

  if (product.price !== prevPrice) {
    setPrevPrice(product.price);
    setDraft(Number(product.price ?? 0).toFixed(2));
  }

  const numericDraft = parseFloat(draft);
  const validDraft = Number.isFinite(numericDraft) && numericDraft >= 0 ? numericDraft : initialPrice;

  // Profit Margin % over cost price
  const hasCost = costPrice > 0;
  const marginPercent =
    hasCost && validDraft > 0 ? ((validDraft - costPrice) / costPrice) * 100 : null;

  const commit = async () => {
    const parsed = parseFloat(draft);
    if (!Number.isFinite(parsed) || parsed < 0) {
      toast.error("يرجى إدخال سعر بيع صحيح");
      setDraft(initialPrice.toFixed(2));
      return;
    }

    const rounded = Math.round(parsed * 100) / 100;
    if (rounded === Math.round(initialPrice * 100) / 100) {
      setDraft(rounded.toFixed(2));
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/v1/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ price: rounded }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "تعذّر حفظ السعر");

      onUpdated(data.product);
      setDraft(Number(data.product.price ?? rounded).toFixed(2));
      setSavedFlash(true);
      if (data.autoPublished) {
        toast.success("تم اعتماد السعر ونشر الصنف تلقائياً");
      }
      setTimeout(() => setSavedFlash(false), 2000);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "فشل حفظ السعر");
      setDraft(initialPrice.toFixed(2));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <div className="relative inline-flex items-center" dir="ltr">
        <span className="absolute left-2.5 text-xs font-semibold text-slate-400 pointer-events-none">
          {CURRENCY_SYMBOL}
        </span>
        <input
          type="number"
          step="0.01"
          min="0"
          value={draft}
          disabled={saving}
          onChange={(e) => setDraft(e.target.value)}
          onFocus={(e) => e.currentTarget.select()}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.blur();
            } else if (e.key === "Escape") {
              setDraft(initialPrice.toFixed(2));
              e.currentTarget.blur();
            }
          }}
          className={`w-28 pl-6 pr-2.5 py-1.5 rounded-md border text-sm font-bold tabular-nums text-left focus:outline-none focus:border-[var(--brand-primary)] transition-colors ${
            validDraft <= 0
              ? "border-amber-300 bg-amber-50/50 text-amber-900"
              : "border-[#EAE4DC] bg-white text-[#1C1917] hover:border-slate-300"
          }`}
        />
      </div>

      {/* Profit Margin Badge */}
      {marginPercent !== null && (
        <span
          dir="ltr"
          title="نسبة هامش الربح مقارنة بسعر رأس المال"
          className={`text-[11px] font-semibold tabular-nums px-1.5 py-0.5 rounded-[4px] border ${
            marginPercent < 0
              ? "bg-red-50 border-red-200 text-red-700"
              : marginPercent < 15
              ? "bg-amber-50 border-amber-200 text-amber-800"
              : "bg-emerald-50 border-emerald-200 text-emerald-700"
          }`}
        >
          {marginPercent >= 0 ? "+" : ""}
          {marginPercent.toFixed(0)}%
        </span>
      )}

      {saving && <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--brand-primary)]" />}

      {savedFlash && !saving && (
        <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-[4px]">
          <Check className="w-3 h-3" />
          <span>حُفظ</span>
        </span>
      )}
    </div>
  );
}

/**
 * Direct Inline Compare-At Price Input (ACCOUNTANT & ADMIN):
 * Optional old price before discount. Leave empty to cancel offer.
 * When compareAtPrice > price, the storefront automatically activates the Offers tab & section.
 */
function InlineCompareAtPriceCell({
  product,
  onUpdated,
}: {
  product: any;
  onUpdated: (updated: any) => void;
}) {
  const initialCompare =
    product.compareAtPrice !== null &&
    product.compareAtPrice !== undefined &&
    Number(product.compareAtPrice) > 0
      ? Number(product.compareAtPrice)
      : null;
  const currentPrice = Number(product.price ?? 0);

  const [draft, setDraft] = useState<string>(
    initialCompare !== null ? initialCompare.toFixed(2) : ""
  );
  const [prevCompareAt, setPrevCompareAt] = useState(product.compareAtPrice);
  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);

  if (product.compareAtPrice !== prevCompareAt) {
    setPrevCompareAt(product.compareAtPrice);
    setDraft(initialCompare !== null ? initialCompare.toFixed(2) : "");
  }

  const parsedDraft = draft.trim() === "" ? null : parseFloat(draft);
  const hasOffer =
    parsedDraft !== null &&
    Number.isFinite(parsedDraft) &&
    parsedDraft > currentPrice &&
    currentPrice > 0;
  const savePct = hasOffer
    ? Math.round(((parsedDraft - currentPrice) / parsedDraft) * 100)
    : 0;

  const commit = async () => {
    const trimmed = draft.trim();
    let nextValue: number | null = null;

    if (trimmed !== "") {
      const parsed = parseFloat(trimmed);
      if (!Number.isFinite(parsed) || parsed < 0) {
        toast.error("يرجى إدخال سعر قبل الخصم صحيح");
        setDraft(initialCompare !== null ? initialCompare.toFixed(2) : "");
        return;
      }
      const rounded = Math.round(parsed * 100) / 100;
      nextValue = rounded > 0 ? rounded : null;
    }

    const prevRounded =
      initialCompare !== null ? Math.round(initialCompare * 100) / 100 : null;
    if (nextValue === prevRounded) {
      setDraft(nextValue !== null ? nextValue.toFixed(2) : "");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/v1/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ compareAtPrice: nextValue }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "تعذّر حفظ السعر قبل الخصم");

      onUpdated(data.product);
      const savedVal =
        data.product.compareAtPrice !== null &&
        data.product.compareAtPrice !== undefined &&
        Number(data.product.compareAtPrice) > 0
          ? Number(data.product.compareAtPrice).toFixed(2)
          : "";
      setDraft(savedVal);
      setSavedFlash(true);
      toast.success(
        nextValue && nextValue > currentPrice
          ? "تم تفعيل العرض على المنتج بنجاح"
          : nextValue === null
          ? "تم إلغاء العرض عن المنتج"
          : "تم حفظ السعر قبل الخصم"
      );
      setTimeout(() => setSavedFlash(false), 2000);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "فشل حفظ السعر قبل الخصم");
      setDraft(initialCompare !== null ? initialCompare.toFixed(2) : "");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      <div className="relative inline-flex items-center" dir="ltr">
        <span className="absolute left-2.5 text-xs font-semibold text-slate-400 pointer-events-none">
          {CURRENCY_SYMBOL}
        </span>
        <input
          type="number"
          step="0.01"
          min="0"
          value={draft}
          disabled={saving}
          placeholder="—"
          aria-label="السعر قبل الخصم ($)"
          title="السعر قبل الخصم ($) — اتركه فارغاً لإلغاء العرض"
          onChange={(e) => setDraft(e.target.value)}
          onFocus={(e) => e.currentTarget.select()}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.blur();
            } else if (e.key === "Escape") {
              setDraft(initialCompare !== null ? initialCompare.toFixed(2) : "");
              e.currentTarget.blur();
            }
          }}
          className={`w-28 pl-6 pr-2.5 py-1.5 rounded-md border text-sm font-semibold tabular-nums text-left focus:outline-none focus:border-[#B87333] transition-colors ${
            hasOffer
              ? "border-[#B87333]/60 bg-[#FAF6F2] text-[#B87333]"
              : "border-[#EAE4DC] bg-white text-slate-600 hover:border-slate-300"
          }`}
        />
      </div>

      {hasOffer && savePct > 0 && (
        <span
          dir="ltr"
          className="text-[11px] font-bold tabular-nums px-1.5 py-0.5 rounded-[4px] bg-[#B87333]/10 text-[#B87333] border border-[#B87333]/25"
        >
          -{savePct}%
        </span>
      )}

      {saving && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#B87333]" />}

      {savedFlash && !saving && (
        <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-[4px]">
          <Check className="w-3 h-3" />
        </span>
      )}
    </div>
  );
}

export default function ProductListClient({
  initialProducts,
  q,
  activeTab,
  selectedCategoryId,
  userRole = "ADMIN",
  usePagination = false,
}: {
  initialProducts: any[];
  q: string;
  activeTab: AdminProductTab;
  selectedCategoryId?: number | null;
  userRole?: StaffRole;
  usePagination?: boolean;
}) {
  const isPhotographer = userRole === "PHOTOGRAPHER";
  const canManagePhotos = userRole === "ADMIN" || isPhotographer;

  const [products, setProducts] = useState<any[]>(initialProducts);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(!usePagination && initialProducts.length === 30);
  const [prevInitial, setPrevInitial] = useState(initialProducts);
  const [isLoading, setIsLoading] = useState(false);
  const [hoveredRowId, setHoveredRowId] = useState<number | null>(null);
  const [studioProduct, setStudioProduct] = useState<{
    id: number;
    nameAr: string;
    matCode: string;
    mainImageUrl: string | null;
  } | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const loaderRef = useRef<HTMLDivElement>(null);

  const { level, setLevel, containerRef, hudVisible, hudLabel } = useViewDensity({
    storageKey: ADMIN_PRODUCTS_VIEW_STORAGE_KEY,
    levels: ADMIN_PRODUCTS_VIEW_LEVELS,
    defaultLevel: "table",
    labels: ADMIN_PRODUCTS_VIEW_LABELS,
  });

  if (initialProducts !== prevInitial) {
    setPrevInitial(initialProducts);
    setProducts(initialProducts);
    setPage(1);
    setHasMore(!usePagination && initialProducts.length === 30);
    setSelectedIds(new Set());
  }

  const toggleSelectProduct = useCallback((id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const allVisibleSelected =
    products.length > 0 && products.every((p) => selectedIds.has(p.id));

  const toggleSelectAll = useCallback(() => {
    setSelectedIds((prev) => {
      const allSelected =
        products.length > 0 && products.every((p) => prev.has(p.id));
      if (allSelected) return new Set();
      return new Set(products.map((p) => p.id));
    });
  }, [products]);

  const handleCopySelectedCodes = useCallback(async () => {
    const codes = products
      .filter((p) => selectedIds.has(p.id))
      .map((p) => p.matCode)
      .filter(Boolean);
    if (codes.length === 0) return;
    try {
      await navigator.clipboard.writeText(codes.join("\n"));
      toast.success(`تم نسخ ${codes.length} كود مادة`);
    } catch {
      toast.error("تعذّر النسخ إلى الحافظة");
    }
  }, [products, selectedIds]);

  const handleBulkActiveToggle = useCallback(
    async (isActive: boolean) => {
      if (isPhotographer || selectedIds.size === 0 || bulkBusy) return;
      const ids = Array.from(selectedIds);
      setBulkBusy(true);
      try {
        await Promise.all(ids.map((id) => updateProduct(id, { isActive })));
        setProducts((prev) =>
          prev.map((p) => (selectedIds.has(p.id) ? { ...p, isActive } : p))
        );
        toast.success(
          isActive
            ? `تم تفعيل ${ids.length} صنف بنجاح`
            : `تم تحويل ${ids.length} صنف إلى مسودة`
        );
        setSelectedIds(new Set());
      } catch (err: any) {
        toast.error(err?.message || "تعذّر تحديث حالة الأصناف المحددة");
      } finally {
        setBulkBusy(false);
      }
    },
    [isPhotographer, selectedIds, bulkBusy]
  );

  const handleProductUpdated = useCallback((updatedProduct: any) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === updatedProduct.id ? { ...p, ...updatedProduct } : p))
    );
  }, []);

  const handleStudioSynced = useCallback((payload: QuickPhotoStudioSyncPayload) => {
    setProducts((prev) =>
      prev.map((p) =>
        p.id === payload.productId
          ? {
              ...p,
              mainImageUrl: payload.mainImageUrl,
              _count: {
                ...(p._count || {}),
                images: payload.imagesCount,
              },
            }
          : p
      )
    );
    setStudioProduct((current) =>
      current && current.id === payload.productId
        ? { ...current, mainImageUrl: payload.mainImageUrl }
        : current
    );
  }, []);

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

  const adminViewButtons: Array<{
    level: AdminProductsViewLevel;
    label: string;
    ariaLabel: string;
  }> = [
    { level: "table", label: "جدول", ariaLabel: "عرض جدول" },
    { level: "grid-3", label: "شبكة 3", ariaLabel: "عرض شبكة 3 أعمدة" },
    { level: "grid-4", label: "شبكة 4", ariaLabel: "عرض شبكة 4 أعمدة" },
    { level: "grid-6", label: "شبكة 6", ariaLabel: "عرض شبكة 6 أعمدة" },
  ];

  const renderToolbar = () => (
    <div className="px-4 py-2.5 border-b border-[#EAE4DC] bg-white flex flex-wrap items-center justify-between gap-2.5">
      {/* Right: Select All & Bulk Actions */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={toggleSelectAll}
          disabled={products.length === 0}
          className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-[#EAE4DC] bg-[#FAF6F2]/70 hover:bg-[#FAF6F2] text-xs font-bold text-[#5C4033] transition-colors cursor-pointer disabled:opacity-50"
        >
          <span
            className={`w-4 h-4 rounded-[4px] border flex items-center justify-center ${
              allVisibleSelected
                ? "bg-[#5C4033] border-[#5C4033] text-white"
                : "bg-white border-slate-300 text-transparent"
            }`}
          >
            <Check className="w-3 h-3 stroke-[3]" />
          </span>
          <span>تحديد الكل ({products.length})</span>
        </button>

        {selectedIds.size > 0 && (
          <div className="inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FAF6F2] border border-[#B87333]/40 text-xs">
            <span className="font-extrabold text-[#5C4033] tabular-nums">
              محدد: {selectedIds.size}
            </span>
            <button
              type="button"
              onClick={handleCopySelectedCodes}
              className="px-2 py-0.5 rounded-md bg-white border border-[#EAE4DC] hover:border-[#B87333] text-[#5C4033] font-bold transition-colors cursor-pointer"
            >
              نسخ الأكواد
            </button>
            {!isPhotographer && (
              <>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => handleBulkActiveToggle(true)}
                  className="px-2 py-0.5 rounded-md bg-[#2E7D32] hover:bg-[#256428] text-white font-bold transition-colors cursor-pointer disabled:opacity-50"
                >
                  تفعيل
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => handleBulkActiveToggle(false)}
                  className="px-2 py-0.5 rounded-md bg-slate-600 hover:bg-slate-700 text-white font-bold transition-colors cursor-pointer disabled:opacity-50"
                >
                  مسودة
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="px-1.5 py-0.5 text-[11px] font-bold text-[#B87333] hover:underline cursor-pointer"
            >
              إلغاء
            </button>
          </div>
        )}
      </div>

      {/* Left: Table / Photo Grid Density Switcher + Ctrl+Scroll Hint */}
      <div className="flex flex-wrap items-center gap-2">
        <div
          role="group"
          aria-label="تغيير نمط عرض المنتجات"
          className="inline-flex items-center p-1 rounded-full bg-[#F3EFEA] border border-[#EAE4DC]"
        >
          {adminViewButtons.map((btn) => {
            const active = level === btn.level;
            return (
              <button
                key={btn.level}
                type="button"
                onClick={() => setLevel(btn.level, true)}
                aria-label={btn.ariaLabel}
                aria-pressed={active}
                className={`h-7 px-2.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                  active
                    ? "bg-[#5C4033] text-white shadow-2xs"
                    : "text-[#5C4033]/75 hover:text-[#5C4033]"
                }`}
              >
                {btn.level === "table" && <Table2 className="w-3.5 h-3.5" />}
                {btn.level === "grid-3" && <Grid2X2 className="w-3.5 h-3.5" />}
                {btn.level === "grid-4" && <LayoutGrid className="w-3.5 h-3.5" />}
                {btn.level === "grid-6" && <Grid3X3 className="w-3.5 h-3.5" />}
                <span>{btn.label}</span>
              </button>
            );
          })}
        </div>

        <span
          dir="ltr"
          className="hidden md:inline-flex items-center px-2.5 py-1 rounded-full bg-[#FAF6F2] border border-[#EAE4DC] text-[10.5px] font-semibold text-[#5C4033]/65"
          title="اضغط Ctrl + عجلة الماوس للتبديل السريع بين الجدول وشبكة الصور"
        >
          Ctrl + Scroll
        </span>
      </div>
    </div>
  );

  // =========================================================================
  // ROLE VIEW 1: PHOTOGRAPHER QUICK STUDIO (Table or Photo Grid)
  // =========================================================================
  if (isPhotographer) {
    return (
      <div ref={containerRef}>
        {renderToolbar()}

        {level !== "table" ? (
          <AdminProductsPhotoGrid
            products={products}
            density={level}
            isPhotographer={true}
            canManagePhotos={canManagePhotos}
            selectedIds={selectedIds}
            onToggleSelect={toggleSelectProduct}
            onOpenStudio={setStudioProduct}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead className="bg-[#FAF7F2] text-slate-500 text-xs border-b border-[#EAE4DC]">
                <tr>
                  <th className="px-3 py-2.5 w-10 text-center">
                    <button
                      type="button"
                      onClick={toggleSelectAll}
                      aria-label="تحديد جميع الأصناف الظاهرة"
                      className={`w-4 h-4 rounded-[4px] border inline-flex items-center justify-center cursor-pointer ${
                        allVisibleSelected
                          ? "bg-[#5C4033] border-[#5C4033] text-white"
                          : "bg-white border-slate-300 text-transparent"
                      }`}
                    >
                      <Check className="w-3 h-3 stroke-[3]" />
                    </button>
                  </th>
                  <th className="px-4 py-2.5 font-semibold w-44">الصورة والاستوديو</th>
                  <th className="px-4 py-2.5 font-semibold">الاسم العربي (تعديل مباشر)</th>
                  <th className="px-4 py-2.5 font-semibold w-44">كود المادة</th>
                  <th className="px-4 py-2.5 font-semibold w-48">الباركود</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#EAE4DC] text-sm">
                {products.map((product) => {
                  const imagesCount =
                    product._count?.images ?? (product.mainImageUrl ? 1 : 0);
                  const isSelected = selectedIds.has(product.id);
                  return (
                    <tr
                      key={product.id}
                      onMouseEnter={() => setHoveredRowId(product.id)}
                      onMouseLeave={() =>
                        setHoveredRowId((cur) => (cur === product.id ? null : cur))
                      }
                      className={`transition-colors ${
                        isSelected ? "bg-[#FAF6F2]/80" : "hover:bg-slate-50/80"
                      }`}
                    >
                      <td className="px-3 py-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => toggleSelectProduct(product.id)}
                          aria-pressed={isSelected}
                          aria-label={`تحديد ${product.nameAr}`}
                          className={`w-4 h-4 rounded-[4px] border inline-flex items-center justify-center cursor-pointer ${
                            isSelected
                              ? "bg-[#5C4033] border-[#5C4033] text-white"
                              : "bg-white border-slate-300 text-transparent hover:border-[#B87333]"
                          }`}
                        >
                          <Check className="w-3 h-3 stroke-[3]" />
                        </button>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <StudioImageDropzone
                            productId={product.id}
                            nameAr={product.nameAr}
                            currentImageUrl={product.mainImageUrl}
                            isRowHovered={hoveredRowId === product.id}
                            onUploaded={(newUrl) =>
                              handleProductUpdated({
                                id: product.id,
                                mainImageUrl: product.mainImageUrl || newUrl,
                                _count: {
                                  ...(product._count || {}),
                                  images: (product._count?.images ?? 0) + 1,
                                },
                              })
                            }
                          />

                          <button
                            type="button"
                            onClick={() =>
                              setStudioProduct({
                                id: product.id,
                                nameAr: product.nameAr,
                                matCode: product.matCode,
                                mainImageUrl: product.mainImageUrl || null,
                              })
                            }
                            title="فتح استوديو المصوّر السريع (تعدد الصور وتصنيفها)"
                            className="inline-flex flex-col items-center justify-center gap-0.5 px-2 py-1.5 rounded-md border border-[#EAE4DC] bg-white hover:bg-[#FAF6F2] hover:border-[#B87333] text-[#5C4033] text-[11px] font-semibold transition-colors cursor-pointer shrink-0"
                          >
                            <Camera className="w-3.5 h-3.5 text-[#B87333]" />
                            <span>استوديو</span>
                            {imagesCount > 0 && (
                              <span className="text-[10px] font-mono tabular-nums text-slate-500 leading-none">
                                ({imagesCount})
                              </span>
                            )}
                          </button>
                        </div>
                      </td>

                      <td className="px-4 py-2.5">
                        <InlineNameCell product={product} onUpdated={handleProductUpdated} />
                      </td>

                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <CopyableCode value={product.matCode} />
                      </td>

                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <CopyableCode value={product.barcode} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {products.length === 0 && (
          <div className="py-12 text-center text-sm text-slate-500">
            لا توجد أصناف مطابقة في هذا التصنيف حالياً.
          </div>
        )}

        {hasMore && (
          <div ref={loaderRef} className="py-5 flex justify-center">
            <Loader2 className="w-4 h-4 text-[var(--brand-primary)] animate-spin" />
          </div>
        )}

        {studioProduct && (
          <QuickPhotoStudioModal
            isOpen={true}
            onClose={() => setStudioProduct(null)}
            productId={studioProduct.id}
            productName={studioProduct.nameAr}
            matCode={studioProduct.matCode}
            initialMainImageUrl={studioProduct.mainImageUrl}
            onSynced={handleStudioSynced}
          />
        )}

        <ViewDensityHud visible={hudVisible} level={level} label={hudLabel} />
      </div>
    );
  }

  // =========================================================================
  // ROLE VIEW 2: ACCOUNTANT & ADMIN WORKSPACE (Table or Photo Grid)
  // =========================================================================
  return (
    <div ref={containerRef}>
      {renderToolbar()}

      {level !== "table" ? (
        <AdminProductsPhotoGrid
          products={products}
          density={level}
          isPhotographer={false}
          canManagePhotos={canManagePhotos}
          selectedIds={selectedIds}
          onToggleSelect={toggleSelectProduct}
          onOpenStudio={setStudioProduct}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead className="bg-[#FAF7F2] text-slate-500 text-xs border-b border-[#EAE4DC]">
              <tr>
                <th className="px-3 py-2.5 w-10 text-center">
                  <button
                    type="button"
                    onClick={toggleSelectAll}
                    aria-label="تحديد جميع الأصناف الظاهرة"
                    className={`w-4 h-4 rounded-[4px] border inline-flex items-center justify-center cursor-pointer ${
                      allVisibleSelected
                        ? "bg-[#5C4033] border-[#5C4033] text-white"
                        : "bg-white border-slate-300 text-transparent"
                    }`}
                  >
                    <Check className="w-3 h-3 stroke-[3]" />
                  </button>
                </th>
                <th className="px-4 py-2.5 font-semibold">الصنف والكود والباركود</th>
                <th className="px-4 py-2.5 font-semibold w-32">سعر رأس المال</th>
                <th className="px-4 py-2.5 font-semibold w-56">سعر البيع المعتمد</th>
                <th className="px-4 py-2.5 font-semibold w-48">السعر قبل الخصم ($)</th>
                <th className="px-4 py-2.5 font-semibold w-24">الكمية</th>
                <th className="px-4 py-2.5 font-semibold w-36 text-center">إجراءات</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#EAE4DC] text-sm">
              {products.map((product) => {
                const costPrice = Number(product.costPrice ?? 0);
                const stockQty = Number(product.stockQuantity ?? 0);
                const imagesCount =
                  product._count?.images ?? (product.mainImageUrl ? 1 : 0);
                const isSelected = selectedIds.has(product.id);

                return (
                  <tr
                    key={product.id}
                    className={`transition-colors ${
                      isSelected ? "bg-[#FAF6F2]/80" : "hover:bg-slate-50/80"
                    }`}
                  >
                    <td className="px-3 py-2.5 text-center">
                      <button
                        type="button"
                        onClick={() => toggleSelectProduct(product.id)}
                        aria-pressed={isSelected}
                        aria-label={`تحديد ${product.nameAr}`}
                        className={`w-4 h-4 rounded-[4px] border inline-flex items-center justify-center cursor-pointer ${
                          isSelected
                            ? "bg-[#5C4033] border-[#5C4033] text-white"
                            : "bg-white border-slate-300 text-transparent hover:border-[#B87333]"
                        }`}
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                      </button>
                    </td>

                    {/* Col 1: Thumbnail + Name + matCode + barcode */}
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-3 min-w-[260px]">
                        {canManagePhotos ? (
                          <button
                            type="button"
                            onClick={() =>
                              setStudioProduct({
                                id: product.id,
                                nameAr: product.nameAr,
                                matCode: product.matCode,
                                mainImageUrl: product.mainImageUrl || null,
                              })
                            }
                            title="فتح استوديو الصور السريع"
                            className="group relative w-11 h-11 rounded-md border border-[#EAE4DC] hover:border-[#B87333] bg-slate-50 overflow-hidden flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                          >
                            {product.mainImageUrl ? (
                              <ProductImage
                                matCode={product.matCode}
                                databaseImageUrl={product.mainImageUrl}
                                alt={product.nameAr}
                                fill
                                sizes="44px"
                                className="object-cover"
                              />
                            ) : (
                              <ImageIcon className="w-4 h-4 text-slate-300" />
                            )}
                            <div className="absolute inset-0 bg-slate-950/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                              <Camera className="w-3.5 h-3.5" />
                            </div>
                          </button>
                        ) : (
                          <div className="relative w-11 h-11 rounded-md border border-[#EAE4DC] bg-slate-50 overflow-hidden flex items-center justify-center shrink-0">
                            {product.mainImageUrl ? (
                              <ProductImage
                                matCode={product.matCode}
                                databaseImageUrl={product.mainImageUrl}
                                alt={product.nameAr}
                                fill
                                sizes="44px"
                                className="object-cover"
                              />
                            ) : (
                              <ImageIcon className="w-4 h-4 text-slate-300" />
                            )}
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <InlineNameCell product={product} onUpdated={handleProductUpdated} />
                          <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                              <span>كود:</span>
                              <CopyableCode value={product.matCode} />
                            </span>
                            {product.barcode && (
                              <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                                <span>باركود:</span>
                                <CopyableCode value={product.barcode} />
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Col 2: Read-Only Cost Price */}
                    <td className="px-4 py-2.5 whitespace-nowrap" dir="ltr">
                      {costPrice > 0 ? (
                        <span className="text-sm font-medium text-slate-600 tabular-nums">
                          {CURRENCY_SYMBOL}
                          {costPrice.toFixed(2)}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400 tabular-nums">
                          {CURRENCY_SYMBOL}0.00
                        </span>
                      )}
                    </td>

                    {/* Col 3: Direct Inline Sale Price + Auto Profit Margin */}
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <InlinePricingInputCell product={product} onUpdated={handleProductUpdated} />
                    </td>

                    {/* Col 4: Optional Compare-At Price (Before Discount) */}
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <InlineCompareAtPriceCell product={product} onUpdated={handleProductUpdated} />
                    </td>

                    {/* Col 5: Stock Quantity */}
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-[4px] border text-xs font-semibold tabular-nums ${
                          stockQty > 0
                            ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                            : "bg-slate-100 border-[#EAE4DC] text-slate-500"
                        }`}
                      >
                        {stockQty.toLocaleString("en-US")}
                      </span>
                    </td>

                    {/* Col 6: Quick Photo Studio + Full Edit Page Link */}
                    <td className="px-4 py-2.5 whitespace-nowrap text-center">
                      <div className="inline-flex items-center justify-center gap-1.5">
                        {canManagePhotos && (
                          <button
                            type="button"
                            onClick={() =>
                              setStudioProduct({
                                id: product.id,
                                nameAr: product.nameAr,
                                matCode: product.matCode,
                                mainImageUrl: product.mainImageUrl || null,
                              })
                            }
                            title="استوديو المصوّر السريع"
                            aria-label={`استوديو صور ${product.nameAr}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#EAE4DC] bg-[#FAF6F2] hover:bg-[#5C4033] hover:border-[#5C4033] text-[#5C4033] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <Camera className="w-3.5 h-3.5" />
                            {imagesCount > 0 && (
                              <span className="font-mono text-[11px] tabular-nums">
                                {imagesCount}
                              </span>
                            )}
                          </button>
                        )}

                        <Link
                          href={`/admin/products/${product.id}/edit`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#EAE4DC] bg-white hover:bg-[#FAF6F2] hover:border-[#B87333]/60 text-xs font-semibold text-[#5C4033] transition-colors"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>تعديل</span>
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {products.length === 0 && (
        <div className="py-12 text-center text-sm text-slate-500">
          لا توجد أصناف مطابقة في هذا التصنيف حالياً.
        </div>
      )}

      {hasMore && (
        <div ref={loaderRef} className="py-5 flex justify-center">
          <Loader2 className="w-4 h-4 text-[var(--brand-primary)] animate-spin" />
        </div>
      )}

      {studioProduct && (
        <QuickPhotoStudioModal
          isOpen={true}
          onClose={() => setStudioProduct(null)}
          productId={studioProduct.id}
          productName={studioProduct.nameAr}
          matCode={studioProduct.matCode}
          initialMainImageUrl={studioProduct.mainImageUrl}
          onSynced={handleStudioSynced}
        />
      )}

      <ViewDensityHud visible={hudVisible} level={level} label={hudLabel} />
    </div>
  );
}
