"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  Camera,
  X,
  UploadCloud,
  Star,
  Trash2,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Sun,
  ArrowLeftRight,
  ChevronRight,
  ChevronLeft,
  Images,
} from "lucide-react";
import { toast } from "sonner";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

export type ProductImageType = "STUDIO_WHITE" | "LIFESTYLE";

export interface StudioProductImage {
  id: string;
  url: string;
  type: ProductImageType;
  sortOrder: number;
  createdAt?: string;
  isLegacyMainOnly?: boolean;
}

export interface QuickPhotoStudioSyncPayload {
  productId: number;
  mainImageUrl: string | null;
  imagesCount: number;
}

export interface QuickPhotoStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  productId: number;
  productName: string;
  matCode: string;
  initialMainImageUrl?: string | null;
  onSynced?: (payload: QuickPhotoStudioSyncPayload) => void;
}

interface UploadQueueItem {
  localId: string;
  fileName: string;
  type: ProductImageType;
  progress: number;
  status: "queued" | "uploading" | "done" | "error";
  error?: string;
}

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
]);

function normalizeType(value: string | undefined | null): ProductImageType {
  return value === "LIFESTYLE" ? "LIFESTYLE" : "STUDIO_WHITE";
}

function buildDisplayImages(
  rawImages: Array<{
    id: string;
    url: string;
    type?: string;
    sortOrder?: number;
    createdAt?: string;
  }>,
  mainImageUrl: string | null
): StudioProductImage[] {
  const normalized: StudioProductImage[] = rawImages
    .map((img, index) => ({
      id: img.id,
      url: img.url,
      type: normalizeType(img.type),
      sortOrder: typeof img.sortOrder === "number" ? img.sortOrder : index,
      createdAt: img.createdAt,
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const cleanMain = (mainImageUrl || "").trim();
  if (cleanMain && !normalized.some((img) => img.url === cleanMain)) {
    normalized.unshift({
      id: `legacy-main-${cleanMain}`,
      url: cleanMain,
      type: "STUDIO_WHITE",
      sortOrder: 0,
      isLegacyMainOnly: true,
    });
  }

  return normalized;
}

interface UploadResponsePayload {
  success?: boolean;
  error?: string;
  imageUrl?: string;
  mainImageUrl?: string | null;
  image?: {
    id: string;
    url: string;
    type: string;
    sortOrder: number;
    createdAt?: string;
  };
  autoPublished?: boolean;
}

function uploadImageWithProgress(
  productId: number,
  file: File,
  type: ProductImageType,
  setAsMain: boolean,
  onProgress: (percent: number) => void
): Promise<UploadResponsePayload> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/v1/admin/products/${productId}/image`, true);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        // Reserve 90-100% for server Sharp optimization & cloud upload
        const rawPct = Math.round((event.loaded / event.total) * 88);
        onProgress(Math.min(88, Math.max(5, rawPct)));
      }
    };

    xhr.upload.onload = () => {
      onProgress(94);
    };

    xhr.onload = () => {
      let data: UploadResponsePayload = {};
      try {
        data = JSON.parse(xhr.responseText || "{}");
      } catch {
        data = {};
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve(data);
      } else {
        reject(new Error(data.error || `فشل رفع الصورة (${xhr.status})`));
      }
    };

    xhr.onerror = () => {
      reject(new Error("تعذّر الاتصال بالخادم أثناء رفع الصورة"));
    };

    xhr.onabort = () => {
      reject(new Error("تم إلغاء رفع الصورة"));
    };

    const formData = new FormData();
    formData.append("file", file);
    formData.append("type", type);
    if (setAsMain) {
      formData.append("setAsMain", "true");
    }

    xhr.send(formData);
  });
}

export default function QuickPhotoStudioModal({
  isOpen,
  onClose,
  productId,
  productName,
  matCode,
  initialMainImageUrl = null,
  onSynced,
}: QuickPhotoStudioModalProps) {
  const [images, setImages] = useState<StudioProductImage[]>([]);
  const [mainImageUrl, setMainImageUrl] = useState<string | null>(
    initialMainImageUrl
  );
  const [loadingImages, setLoadingImages] = useState(false);
  const [selectedType, setSelectedType] =
    useState<ProductImageType>("STUDIO_WHITE");
  const [setAsMainOnUpload, setSetAsMainOnUpload] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>([]);
  const [busyImageKey, setBusyImageKey] = useState<string | null>(null);
  const [pendingDeleteImage, setPendingDeleteImage] =
    useState<StudioProductImage | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const onSyncedRef = useRef(onSynced);
  useEffect(() => {
    onSyncedRef.current = onSynced;
  }, [onSynced]);

  const notifyParent = useCallback(
    (nextMain: string | null, nextList: StudioProductImage[]) => {
      onSyncedRef.current?.({
        productId,
        mainImageUrl: nextMain,
        imagesCount: nextList.length,
      });
    },
    [productId]
  );

  // Fetch live gallery images whenever modal opens for a product
  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;

    const loadGallery = async () => {
      setLoadingImages(true);
      setUploadQueue([]);
      setSetAsMainOnUpload(false);
      try {
        const res = await fetch(`/api/v1/admin/products/${productId}/image`, {
          cache: "no-store",
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "تعذّر جلب صور المنتج");
        }
        if (cancelled) return;

        const nextMain: string | null = data.mainImageUrl ?? null;
        const nextList = buildDisplayImages(data.images || [], nextMain);
        setMainImageUrl(nextMain);
        setImages(nextList);
      } catch (err: unknown) {
        if (!cancelled) {
          toast.error(
            err instanceof Error ? err.message : "تعذّر تحميل صور المنتج"
          );
          const fallbackList = buildDisplayImages([], initialMainImageUrl);
          setMainImageUrl(initialMainImageUrl);
          setImages(fallbackList);
        }
      } finally {
        if (!cancelled) {
          setLoadingImages(false);
        }
      }
    };

    loadGallery();

    return () => {
      cancelled = true;
    };
  }, [isOpen, productId, initialMainImageUrl]);

  // Escape key & body scroll lock
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isUploading && !pendingDeleteImage) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isUploading, pendingDeleteImage, onClose]);

  const handleFilesSelected = useCallback(
    async (rawFiles: File[]) => {
      if (rawFiles.length === 0 || isUploading) return;

      const validFiles: File[] = [];
      for (const file of rawFiles) {
        if (file.type && !ALLOWED_TYPES.has(file.type.toLowerCase())) {
          toast.error(`الملف "${file.name}" بصيغة غير مدعومة`);
          continue;
        }
        if (file.size <= 0) {
          toast.error(`الملف "${file.name}" فارغ`);
          continue;
        }
        if (file.size > MAX_UPLOAD_BYTES) {
          toast.error(
            `حجم الملف "${file.name}" يتجاوز الحد الأقصى المسموح (10MB)`
          );
          continue;
        }
        validFiles.push(file);
      }

      if (validFiles.length === 0) return;

      const batchType = selectedType;
      const shouldPromoteFirst = setAsMainOnUpload;

      const queueItems: UploadQueueItem[] = validFiles.map((file, idx) => ({
        localId: `${Date.now()}-${idx}-${file.name}`,
        fileName: file.name,
        type: batchType,
        progress: 0,
        status: "queued",
      }));

      setUploadQueue(queueItems);
      setIsUploading(true);

      let latestImages = [...images];
      let latestMain = mainImageUrl;
      let successCount = 0;

      for (let i = 0; i < validFiles.length; i++) {
        const file = validFiles[i];
        const qItem = queueItems[i];
        const markMain = i === 0 && shouldPromoteFirst;

        setUploadQueue((prev) =>
          prev.map((item) =>
            item.localId === qItem.localId
              ? { ...item, status: "uploading", progress: 6 }
              : item
          )
        );

        try {
          const data = await uploadImageWithProgress(
            productId,
            file,
            batchType,
            markMain,
            (pct) => {
              setUploadQueue((prev) =>
                prev.map((item) =>
                  item.localId === qItem.localId
                    ? { ...item, progress: pct }
                    : item
                )
              );
            }
          );

          successCount += 1;

          if (data.image) {
            const newItem: StudioProductImage = {
              id: data.image.id,
              url: data.image.url,
              type: normalizeType(data.image.type),
              sortOrder: data.image.sortOrder,
              createdAt: data.image.createdAt,
            };
            latestImages = [...latestImages.filter((x) => x.url !== newItem.url), newItem].sort(
              (a, b) => a.sortOrder - b.sortOrder
            );
          }

          if (data.mainImageUrl !== undefined) {
            latestMain = data.mainImageUrl;
          } else if (data.imageUrl && (!latestMain || markMain)) {
            latestMain = data.imageUrl;
          }

          setImages(latestImages);
          setMainImageUrl(latestMain);
          notifyParent(latestMain, latestImages);

          setUploadQueue((prev) =>
            prev.map((item) =>
              item.localId === qItem.localId
                ? { ...item, status: "done", progress: 100 }
                : item
            )
          );

          if (data.autoPublished) {
            toast.success("تم رفع الصورة ونشر المنتج تلقائياً");
          }
        } catch (err: unknown) {
          const message =
            err instanceof Error ? err.message : "فشل رفع الصورة";
          setUploadQueue((prev) =>
            prev.map((item) =>
              item.localId === qItem.localId
                ? { ...item, status: "error", error: message }
                : item
            )
          );
          toast.error(`${file.name}: ${message}`);
        }
      }

      setIsUploading(false);
      setSetAsMainOnUpload(false);

      if (successCount > 0) {
        toast.success(
          successCount === 1
            ? "تم رفع وضغط الصورة بنجاح"
            : `تم رفع وضغط ${successCount} صور بنجاح`
        );
      }
    },
    [
      images,
      isUploading,
      mainImageUrl,
      notifyParent,
      productId,
      selectedType,
      setAsMainOnUpload,
    ]
  );

  // Support Ctrl + V paste directly while modal is open
  useEffect(() => {
    if (!isOpen) return;
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const pastedFiles: File[] = [];
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) pastedFiles.push(file);
        }
      }
      if (pastedFiles.length > 0) {
        e.preventDefault();
        handleFilesSelected(pastedFiles);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [isOpen, handleFilesSelected]);

  const handleSetAsMain = async (img: StudioProductImage) => {
    if (img.url === mainImageUrl || busyImageKey) return;
    setBusyImageKey(img.id);
    try {
      const res = await fetch(`/api/v1/admin/products/${productId}/image`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(img.isLegacyMainOnly ? {} : { imageId: img.id }),
          imageUrl: img.url,
          setAsMain: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "تعذّر تعيين الصورة الرئيسية");
      }

      const nextMain: string | null = data.mainImageUrl ?? img.url;
      const nextList = data.images
        ? buildDisplayImages(data.images, nextMain)
        : images;

      setMainImageUrl(nextMain);
      setImages(nextList);
      notifyParent(nextMain, nextList);
      toast.success("تم تعيين الصورة كصورة رئيسية");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "فشل تحديث الصورة");
    } finally {
      setBusyImageKey(null);
    }
  };

  const handleToggleType = async (img: StudioProductImage) => {
    if (busyImageKey) return;
    const nextType: ProductImageType =
      img.type === "STUDIO_WHITE" ? "LIFESTYLE" : "STUDIO_WHITE";

    setBusyImageKey(img.id);
    try {
      const res = await fetch(`/api/v1/admin/products/${productId}/image`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(img.isLegacyMainOnly ? {} : { imageId: img.id }),
          imageUrl: img.url,
          type: nextType,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "تعذّر تغيير تصنيف الصورة");
      }

      const nextMain: string | null = data.mainImageUrl ?? mainImageUrl;
      const nextList = data.images
        ? buildDisplayImages(data.images, nextMain)
        : images.map((item) =>
            item.id === img.id ? { ...item, type: nextType } : item
          );

      setMainImageUrl(nextMain);
      setImages(nextList);
      toast.success(
        nextType === "STUDIO_WHITE"
          ? "تم التصنيف: صورة استوديو (خلفية بيضاء)"
          : "تم التصنيف: صورة استخدام (LIFESTYLE)"
      );
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "فشل تغيير النوع");
    } finally {
      setBusyImageKey(null);
    }
  };

  const handleReorder = async (index: number, direction: -1 | 1) => {
    if (busyImageKey) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= images.length) return;

    const currentImg = images[index];
    const swapImg = images[targetIndex];
    if (currentImg.isLegacyMainOnly || swapImg.isLegacyMainOnly) return;

    // Guarantee distinct sortOrder values even if legacy rows shared sortOrder = 0
    const nextCurrentOrder = targetIndex;
    const nextSwapOrder = index;

    setBusyImageKey(currentImg.id);
    try {
      const [res1, res2] = await Promise.all([
        fetch(`/api/v1/admin/products/${productId}/image`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageId: currentImg.id,
            imageUrl: currentImg.url,
            sortOrder: nextCurrentOrder,
          }),
        }),
        fetch(`/api/v1/admin/products/${productId}/image`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageId: swapImg.id,
            imageUrl: swapImg.url,
            sortOrder: nextSwapOrder,
          }),
        }),
      ]);

      if (!res1.ok || !res2.ok) {
        throw new Error("تعذّر تحديث ترتيب الصور");
      }

      const reordered = [...images];
      reordered[index] = { ...swapImg, sortOrder: nextSwapOrder };
      reordered[targetIndex] = { ...currentImg, sortOrder: nextCurrentOrder };
      reordered.sort((a, b) => a.sortOrder - b.sortOrder);
      setImages(reordered);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "فشل تغيير الترتيب");
    } finally {
      setBusyImageKey(null);
    }
  };

  const handleDelete = async (img: StudioProductImage) => {
    if (busyImageKey) return;

    setBusyImageKey(img.id);
    try {
      const res = await fetch(`/api/v1/admin/products/${productId}/image`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(img.isLegacyMainOnly ? {} : { imageId: img.id }),
          imageUrl: img.url,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "فشل حذف الصورة");
      }

      const nextList = images.filter((item) => item.url !== img.url);
      const nextMain: string | null =
        data.mainImageUrl !== undefined
          ? data.mainImageUrl
          : mainImageUrl === img.url
          ? nextList[0]?.url ?? null
          : mainImageUrl;

      setImages(nextList);
      setMainImageUrl(nextMain);
      setPendingDeleteImage(null);
      notifyParent(nextMain, nextList);
      toast.success("تم حذف الصورة بنجاح");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "فشل حذف الصورة");
    } finally {
      setBusyImageKey(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`استوديو المصوّر السريع — ${productName}`}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/60 backdrop-blur-[2px]"
      onClick={() => {
        if (!isUploading) onClose();
      }}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] bg-white rounded-xl border border-[#EAE4DC] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-[#FAF6F2] border-b border-[#EAE4DC] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#5C4033] text-white flex items-center justify-center shrink-0">
              <Camera className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-bold text-[#1C1917]">
                  استوديو المصوّر السريع
                </h2>
                <span className="font-mono text-[11px] bg-white border border-[#EAE4DC] text-slate-600 px-1.5 py-0.5 rounded-[4px] tabular-nums">
                  #{matCode}
                </span>
                <span className="text-[11px] font-semibold bg-[#5C4033]/10 text-[#5C4033] px-2 py-0.5 rounded-full tabular-nums">
                  {images.length} صورة
                </span>
              </div>
              <p className="text-xs text-slate-500 truncate mt-0.5">
                {productName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isUploading}
            aria-label="إغلاق الاستوديو"
            className="p-1.5 rounded-md text-slate-500 hover:text-[#1C1917] hover:bg-white border border-transparent hover:border-[#EAE4DC] transition-colors cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {/* Upload Section */}
          <div className="rounded-lg border border-[#EAE4DC] bg-[#FAF7F2]/70 p-3.5 sm:p-4 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <span className="text-xs font-bold text-[#1C1917]">
                1. اختر تصنيف الصور قبل الرفع:
              </span>

              <div
                role="radiogroup"
                aria-label="نوع الصورة قبل الرفع"
                className="inline-flex rounded-lg bg-white border border-[#EAE4DC] p-1 gap-1 self-start"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={selectedType === "STUDIO_WHITE"}
                  disabled={isUploading}
                  onClick={() => setSelectedType("STUDIO_WHITE")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                    selectedType === "STUDIO_WHITE"
                      ? "bg-[#5C4033] text-white shadow-xs"
                      : "text-slate-600 hover:bg-[#FAF6F2]"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>خلفية بيضاء (استوديو)</span>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={selectedType === "LIFESTYLE"}
                  disabled={isUploading}
                  onClick={() => setSelectedType("LIFESTYLE")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                    selectedType === "LIFESTYLE"
                      ? "bg-[#B87333] text-white shadow-xs"
                      : "text-slate-600 hover:bg-[#FAF6F2]"
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>صورة استخدام</span>
                </button>
              </div>
            </div>

            {/* Multi-File Dropzone */}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
              className="hidden"
              disabled={isUploading}
              onChange={(e) => {
                const files = Array.from(e.target.files || []);
                if (files.length > 0) handleFilesSelected(files);
                e.target.value = "";
              }}
            />

            <div
              role="button"
              tabIndex={0}
              onClick={() => !isUploading && fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  if (!isUploading) fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                if (!isUploading) setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragging(false);
                if (isUploading) return;
                const files = Array.from(e.dataTransfer.files || []);
                if (files.length > 0) handleFilesSelected(files);
              }}
              className={`rounded-lg border-2 border-dashed p-5 text-center transition-colors cursor-pointer outline-none focus:ring-2 focus:ring-[#5C4033]/30 ${
                isDragging
                  ? "border-[#B87333] bg-[#B87333]/10"
                  : "border-[#D6CCC2] bg-white hover:border-[#5C4033]"
              } ${isUploading ? "opacity-60 pointer-events-none" : ""}`}
            >
              <div className="flex flex-col items-center gap-1.5">
                {isUploading ? (
                  <Loader2 className="w-6 h-6 text-[#5C4033] animate-spin" />
                ) : (
                  <UploadCloud className="w-6 h-6 text-[#B87333]" />
                )}
                <p className="text-xs sm:text-sm font-bold text-[#1C1917]">
                  {isUploading
                    ? "جاري رفع وضغط الصور إلى WebP..."
                    : "اسحب عدة صور وأفلتها هنا، أو انقر للاختيار، أو الصق بـ Ctrl+V"}
                </p>
                <p className="text-[11px] text-slate-500">
                  دعم الرفع المتعدد • ضغط تلقائي إلى WebP (1200×1200) • حد أقصى 10MB لكل صورة
                </p>
              </div>
            </div>

            {images.length > 0 && (
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={setAsMainOnUpload}
                  disabled={isUploading}
                  onChange={(e) => setSetAsMainOnUpload(e.target.checked)}
                  className="w-3.5 h-3.5 rounded accent-[#5C4033]"
                />
                <span>تعيين أول صورة مرفوعة كصورة رئيسية للمنتج</span>
              </label>
            )}

            {/* Per-File Progress List */}
            {uploadQueue.length > 0 && (
              <div className="space-y-2 pt-1">
                {uploadQueue.map((item) => (
                  <div
                    key={item.localId}
                    className="bg-white rounded-md border border-[#EAE4DC] p-2.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {item.status === "done" ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        ) : item.status === "error" ? (
                          <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                        ) : item.status === "uploading" ? (
                          <Loader2 className="w-3.5 h-3.5 text-[#5C4033] animate-spin shrink-0" />
                        ) : (
                          <UploadCloud className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        )}
                        <span className="font-medium text-[#1C1917] truncate">
                          {item.fileName}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#FAF6F2] border border-[#EAE4DC] text-slate-600 shrink-0">
                          {item.type === "STUDIO_WHITE"
                            ? "استوديو"
                            : "في الاستخدام"}
                        </span>
                      </div>

                      <span className="text-[11px] font-mono tabular-nums text-slate-600 shrink-0">
                        {item.status === "error"
                          ? "فشل"
                          : item.status === "done"
                          ? "100%"
                          : `${item.progress}%`}
                      </span>
                    </div>

                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-200 rounded-full ${
                          item.status === "error"
                            ? "bg-red-500"
                            : item.status === "done"
                            ? "bg-emerald-500"
                            : "bg-[#B87333]"
                        }`}
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>

                    {item.error && (
                      <p className="text-[11px] text-red-600">{item.error}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Current Product Images Grid */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#1C1917]">
                <Images className="w-4 h-4 text-[#5C4033]" />
                <span>صور المنتج الحالية ({images.length})</span>
              </div>
              {images.length > 1 && (
                <span className="text-[11px] text-slate-500">
                  مرتّبة حسب الظهور في صفحة المنتج
                </span>
              )}
            </div>

            {loadingImages ? (
              <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-400">
                <Loader2 className="w-5 h-5 animate-spin text-[#5C4033]" />
                <span className="text-xs">جاري تحميل صور المنتج...</span>
              </div>
            ) : images.length === 0 ? (
              <div className="py-10 rounded-lg border border-dashed border-[#EAE4DC] bg-[#FAF7F2]/40 text-center space-y-1">
                <Camera className="w-6 h-6 text-slate-300 mx-auto" />
                <p className="text-xs font-semibold text-slate-500">
                  لا توجد صور لهذا المنتج حالياً
                </p>
                <p className="text-[11px] text-slate-400">
                  ارفع صورة أو أكثر من الأعلى ليتم ضغطها وتصنيفها تلقائياً
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {images.map((img, index) => {
                  const isMain = img.url === mainImageUrl;
                  const isBusy = busyImageKey === img.id;
                  const isStudio = img.type === "STUDIO_WHITE";

                  return (
                    <div
                      key={img.id}
                      className={`rounded-lg border overflow-hidden bg-white flex flex-col transition-all ${
                        isMain
                          ? "border-[#B87333] ring-1 ring-[#B87333]/30"
                          : "border-[#EAE4DC]"
                      }`}
                    >
                      {/* Thumbnail Preview */}
                      <div className="relative aspect-square bg-[#FAF6F2] overflow-hidden flex items-center justify-center">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={img.url}
                          alt={`${productName} - ${index + 1}`}
                          className={`w-full h-full ${
                            isStudio ? "object-contain p-2" : "object-cover"
                          }`}
                        />

                        {/* Top-Right: Main Star Badge */}
                        {isMain && (
                          <span className="absolute top-2 right-2 inline-flex items-center gap-1 bg-[#5C4033] text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-xs">
                            <Star className="w-2.5 h-2.5 fill-[#E5B887] text-[#E5B887]" />
                            <span>رئيسية</span>
                          </span>
                        )}

                        {/* Top-Left: Type Badge */}
                        <span
                          className={`absolute top-2 left-2 inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full shadow-xs border ${
                            isStudio
                              ? "bg-white/95 text-[#5C4033] border-[#EAE4DC]"
                              : "bg-[#B87333] text-white border-[#B87333]"
                          }`}
                        >
                          {isStudio ? (
                            <Sparkles className="w-2.5 h-2.5" />
                          ) : (
                            <Sun className="w-2.5 h-2.5" />
                          )}
                          <span>{isStudio ? "استوديو" : "في الاستخدام"}</span>
                        </span>

                        {/* Bottom-Right: Position Pill */}
                        <span className="absolute bottom-1.5 right-1.5 bg-slate-950/60 text-white text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded">
                          #{index + 1}
                        </span>

                        {isBusy && (
                          <div className="absolute inset-0 bg-white/75 flex items-center justify-center">
                            <Loader2 className="w-5 h-5 text-[#5C4033] animate-spin" />
                          </div>
                        )}
                      </div>

                      {/* Instant Action Controls */}
                      <div className="p-2 border-t border-[#EAE4DC] bg-white space-y-1.5">
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            disabled={isMain || Boolean(busyImageKey) || isUploading}
                            onClick={() => handleSetAsMain(img)}
                            title="تعيين كصورة رئيسية"
                            className={`inline-flex items-center justify-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border transition-colors cursor-pointer disabled:cursor-default ${
                              isMain
                                ? "bg-[#FAF6F2] border-[#B87333]/40 text-[#B87333]"
                                : "bg-white border-[#EAE4DC] text-slate-700 hover:border-[#B87333] hover:text-[#5C4033] disabled:opacity-50"
                            }`}
                          >
                            <Star
                              className={`w-3 h-3 ${
                                isMain ? "fill-[#B87333] text-[#B87333]" : ""
                              }`}
                            />
                            <span>{isMain ? "الرئيسية" : "تعيين رئيسية"}</span>
                          </button>

                          <button
                            type="button"
                            disabled={Boolean(busyImageKey) || isUploading}
                            onClick={() => handleToggleType(img)}
                            title="تبديل النوع بين خلفية بيضاء وصورة استخدام"
                            className="inline-flex items-center justify-center gap-1 px-2 py-1 rounded text-[11px] font-semibold bg-white border border-[#EAE4DC] text-slate-700 hover:border-[#5C4033] hover:text-[#5C4033] transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <ArrowLeftRight className="w-3 h-3" />
                            <span>تبديل النوع</span>
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-1.5">
                          {images.length > 1 && !img.isLegacyMainOnly ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                disabled={
                                  index === 0 ||
                                  Boolean(busyImageKey) ||
                                  isUploading
                                }
                                onClick={() => handleReorder(index, -1)}
                                title="تقديم الترتيب"
                                aria-label="تقديم الترتيب"
                                className="p-1 rounded border border-[#EAE4DC] text-slate-600 hover:bg-[#FAF6F2] hover:text-[#5C4033] disabled:opacity-35 cursor-pointer"
                              >
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={
                                  index === images.length - 1 ||
                                  Boolean(busyImageKey) ||
                                  isUploading
                                }
                                onClick={() => handleReorder(index, 1)}
                                title="تأخير الترتيب"
                                aria-label="تأخير الترتيب"
                                className="p-1 rounded border border-[#EAE4DC] text-slate-600 hover:bg-[#FAF6F2] hover:text-[#5C4033] disabled:opacity-35 cursor-pointer"
                              >
                                <ChevronLeft className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <span />
                          )}

                          <button
                            type="button"
                            disabled={Boolean(busyImageKey) || isUploading}
                            onClick={() => setPendingDeleteImage(img)}
                            title="حذف الصورة"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold bg-white border border-red-200 text-red-600 hover:bg-red-600 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>حذف</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-4 sm:px-5 py-3 bg-[#FAF6F2] border-t border-[#EAE4DC] flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-500">
            تُحفظ جميع التغييرات تلقائياً وتُحدَّث صفحة المنتج فوراً.
          </span>
          <button
            type="button"
            onClick={onClose}
            disabled={isUploading}
            className="px-4 py-1.5 rounded-md bg-[#5C4033] hover:bg-[#4a3328] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
          >
            إغلاق
          </button>
        </div>
      </div>

      <ConfirmDialog
        isOpen={pendingDeleteImage !== null}
        title="تأكيد حذف الصورة"
        message="هل أنت متأكد من حذف هذه الصورة نهائياً من السحابة؟ لا يمكن التراجع عن هذا الإجراء."
        confirmLabel="حذف نهائياً"
        cancelLabel="إلغاء"
        variant="danger"
        isLoading={
          pendingDeleteImage !== null && busyImageKey === pendingDeleteImage.id
        }
        onConfirm={() => {
          if (pendingDeleteImage) return handleDelete(pendingDeleteImage);
        }}
        onCancel={() => setPendingDeleteImage(null)}
      />
    </div>
  );
}
