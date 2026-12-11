"use client";

import Link from "next/link";
import {
  Camera,
  Check,
  ImageOff,
  Package,
  Pencil,
} from "lucide-react";
import ProductImage from "@/components/ui/ProductImage";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import type { AdminProductsViewLevel } from "@/hooks/useViewDensity";

export interface AdminGridProductItem {
  id: number;
  matCode: string;
  barcode?: string | null;
  nameAr: string;
  mainImageUrl?: string | null;
  price?: number | null;
  compareAtPrice?: number | null;
  stockQuantity?: number | null;
  isActive?: boolean | null;
  category?: {
    id: number;
    codePrefix: string;
    nameAr: string;
  } | null;
  _count?: {
    images?: number;
  };
}

interface AdminProductsPhotoGridProps {
  products: AdminGridProductItem[];
  density: Exclude<AdminProductsViewLevel, "table">;
  isPhotographer: boolean;
  canManagePhotos: boolean;
  selectedIds: Set<number>;
  onToggleSelect: (id: number) => void;
  onOpenStudio: (product: {
    id: number;
    nameAr: string;
    matCode: string;
    mainImageUrl: string | null;
  }) => void;
}

function getGridClass(density: Exclude<AdminProductsViewLevel, "table">): string {
  switch (density) {
    case "grid-3":
      return "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4";
    case "grid-6":
      return "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-3";
    case "grid-4":
    default:
      return "grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5";
  }
}

export default function AdminProductsPhotoGrid({
  products,
  density,
  isPhotographer,
  canManagePhotos,
  selectedIds,
  onToggleSelect,
  onOpenStudio,
}: AdminProductsPhotoGridProps) {
  const isCompact = density === "grid-6";

  return (
    <div className="p-4 bg-[#FAF6F2]/40">
      <div className={`grid ${getGridClass(density)}`}>
        {products.map((product) => {
          const isSelected = selectedIds.has(product.id);
          const hasImage = Boolean(
            product.mainImageUrl && product.mainImageUrl.trim()
          );
          const imagesCount = product._count?.images ?? (hasImage ? 1 : 0);
          const isActive = product.isActive !== false;
          const stockQty = Number(product.stockQuantity ?? 0);
          const price = Number(product.price ?? 0);

          return (
            <article
              key={product.id}
              className={`group rounded-2xl bg-white border overflow-hidden flex flex-col transition-[border-color,box-shadow] duration-200 ${
                isSelected
                  ? "border-[#B87333] ring-2 ring-[#B87333]/25"
                  : "border-[#EAE4DC] hover:border-[#B87333]/60 hover:shadow-md hover:shadow-[#5C4033]/6"
              }`}
            >
              {/* Square Photo Area */}
              <div className="relative aspect-square w-full bg-[#FAF6F2] border-b border-[#EAE4DC]/80 overflow-hidden">
                {/* Bulk Selection Checkbox (Top-Right RTL) */}
                <button
                  type="button"
                  onClick={() => onToggleSelect(product.id)}
                  aria-pressed={isSelected}
                  aria-label={`تحديد ${product.nameAr}`}
                  className={`absolute top-2 right-2 z-20 w-6 h-6 rounded-md border flex items-center justify-center shadow-xs transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-[#5C4033] border-[#5C4033] text-white"
                      : "bg-white/95 border-[#EAE4DC] text-transparent hover:border-[#B87333]"
                  }`}
                >
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </button>

                {/* Status Badges (Top-Left RTL) */}
                <div className="absolute top-2 left-2 z-20 flex flex-col items-end gap-1">
                  {!isPhotographer && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold shadow-2xs ${
                        isActive
                          ? "bg-[#2E7D32] text-white"
                          : "bg-slate-600 text-white"
                      }`}
                    >
                      {isActive ? "نشط" : "مسودة"}
                    </span>
                  )}
                  {!hasImage && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#B87333] text-white text-[10px] font-bold shadow-2xs">
                      <ImageOff className="w-2.5 h-2.5" />
                      <span>بدون صورة</span>
                    </span>
                  )}
                </div>

                {/* Image or Click-to-Studio */}
                {canManagePhotos ? (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenStudio({
                        id: product.id,
                        nameAr: product.nameAr,
                        matCode: product.matCode,
                        mainImageUrl: product.mainImageUrl || null,
                      })
                    }
                    className="relative w-full h-full block cursor-pointer"
                    title="فتح استوديو الصور السريع"
                  >
                    <ProductImage
                      matCode={product.matCode}
                      databaseImageUrl={product.mainImageUrl}
                      alt={product.nameAr}
                      fill
                      sizes={
                        isCompact
                          ? "(max-width: 768px) 50vw, 16vw"
                          : "(max-width: 768px) 50vw, 25vw"
                      }
                      className="object-contain p-2.5 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04] motion-reduce:transform-none"
                      fallbackIcon={
                        <Package className="w-9 h-9 text-[#5C4033]/25" />
                      }
                    />
                    <div className="absolute inset-0 bg-[#5C4033]/45 opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex items-center justify-center">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#5C4033] px-3 py-1.5 text-[11px] font-bold shadow-md">
                        <Camera className="w-3.5 h-3.5 text-[#B87333]" />
                        <span>استوديو ({imagesCount})</span>
                      </span>
                    </div>
                  </button>
                ) : (
                  <div className="relative w-full h-full">
                    <ProductImage
                      matCode={product.matCode}
                      databaseImageUrl={product.mainImageUrl}
                      alt={product.nameAr}
                      fill
                      sizes="(max-width: 768px) 50vw, 25vw"
                      className="object-contain p-2.5"
                      fallbackIcon={
                        <Package className="w-9 h-9 text-[#5C4033]/25" />
                      }
                    />
                  </div>
                )}
              </div>

              {/* Card Body */}
              <div className={`${isCompact ? "p-2.5" : "p-3"} flex flex-col flex-1 gap-1.5`}>
                <h3
                  className={`${
                    isCompact ? "text-xs" : "text-xs sm:text-sm"
                  } font-bold text-[#5C4033] line-clamp-2 leading-snug min-h-[2.25rem]`}
                  title={product.nameAr}
                >
                  {product.nameAr}
                </h3>

                <div className="flex items-center justify-between gap-1 text-[11px] text-slate-500">
                  <span
                    dir="ltr"
                    className="font-mono bg-[#F3EFEA] text-[#5C4033]/80 px-1.5 py-0.5 rounded-[5px] truncate"
                  >
                    {product.matCode}
                  </span>
                  {imagesCount > 0 && (
                    <span className="inline-flex items-center gap-0.5 text-[10.5px] font-semibold text-[#5C4033]/70 tabular-nums shrink-0">
                      <Camera className="w-3 h-3 text-[#B87333]" />
                      {imagesCount}
                    </span>
                  )}
                </div>

                {/* Price & Stock — Strictly Hidden for PHOTOGRAPHER Role */}
                {!isPhotographer && (
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#EAE4DC]/70 tabular-nums">
                    <span
                      dir="ltr"
                      className={`font-extrabold ${
                        isCompact ? "text-xs" : "text-sm"
                      } ${price > 0 ? "text-[#5C4033]" : "text-amber-600"}`}
                    >
                      {CURRENCY_SYMBOL}
                      {price.toFixed(2)}
                    </span>

                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                        stockQty > 0
                          ? "bg-[#2E7D32]/10 text-[#2E7D32]"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      مخزون: {stockQty.toLocaleString("en-US")}
                    </span>
                  </div>
                )}

                {/* Quick Action Row */}
                <div className="mt-auto pt-2 flex items-center gap-1.5">
                  {canManagePhotos && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenStudio({
                          id: product.id,
                          nameAr: product.nameAr,
                          matCode: product.matCode,
                          mainImageUrl: product.mainImageUrl || null,
                        })
                      }
                      className="flex-1 h-8 rounded-lg bg-[#FAF6F2] hover:bg-[#5C4033] text-[#5C4033] hover:text-white border border-[#EAE4DC] hover:border-[#5C4033] text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>تصوير</span>
                    </button>
                  )}

                  {!isPhotographer && (
                    <Link
                      href={`/admin/products/${product.id}/edit`}
                      className="flex-1 h-8 rounded-lg bg-white hover:bg-[#FAF6F2] text-[#5C4033] border border-[#EAE4DC] hover:border-[#B87333]/60 text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>تعديل</span>
                    </Link>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
