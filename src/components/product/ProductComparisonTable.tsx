"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowLeft, Package, ShoppingBag } from "lucide-react";
import ProductImage from "@/components/ui/ProductImage";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import { parseProductSpecifications } from "@/lib/home-sections";

export interface ComparisonProductItem {
  id: number;
  slug: string;
  matCode: string;
  sku: string;
  nameAr: string;
  price: number;
  compareAtPrice: number | null;
  stockQuantity: number;
  allowOutOfStockOrder?: boolean;
  mainImageUrl: string | null;
  specificationsJson: string | null;
  category: {
    nameAr: string;
    slug: string;
  } | null;
}

interface ProductComparisonTableProps {
  currentProduct: ComparisonProductItem;
  similarProducts: ComparisonProductItem[];
  onAddCurrentToCart?: () => void;
  embedded?: boolean;
  highlightCurrent?: boolean;
  onRemoveItem?: (productId: number) => void;
}

export default function ProductComparisonTable({
  currentProduct,
  similarProducts,
  onAddCurrentToCart,
  embedded = false,
  highlightCurrent = true,
  onRemoveItem,
}: ProductComparisonTableProps) {
  const columns = useMemo(
    () => [currentProduct, ...similarProducts.slice(0, 3)],
    [currentProduct, similarProducts]
  );

  // Extract up to 2 dynamic specification labels present across compared items
  const dynamicSpecRows = useMemo(() => {
    const parsedByProduct = columns.map((item) => {
      const map = new Map<string, string>();
      for (const spec of parseProductSpecifications(item.specificationsJson)) {
        if (!map.has(spec.label)) {
          map.set(spec.label, spec.value);
        }
      }
      return map;
    });

    const labelFreq = new Map<string, number>();
    for (const map of parsedByProduct) {
      for (const label of map.keys()) {
        labelFreq.set(label, (labelFreq.get(label) ?? 0) + 1);
      }
    }

    const topLabels = Array.from(labelFreq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([label]) => label);

    return topLabels.map((label) => ({
      label,
      values: parsedByProduct.map((map) => map.get(label) || "—"),
    }));
  }, [columns]);

  if (similarProducts.length === 0) return null;

  const tableContent = (
    <div className="overflow-x-auto rounded-2xl border border-[#E7E0D8] bg-white shadow-2xs">
      <table className="w-full min-w-[680px] table-fixed border-collapse text-right">
        <colgroup>
          <col className="w-36" />
          {columns.map((col) => (
            <col key={col.id} />
          ))}
        </colgroup>

        <thead>
          <tr className="border-b border-[#E7E0D8]">
            <th className="p-4 align-bottom text-xs font-extrabold text-[#5C4033]/60 bg-[#FAF6F2]/40 border-l border-[#E7E0D8]">
              المقارنة
            </th>

            {columns.map((item, idx) => {
              const isCurrent = highlightCurrent && idx === 0;
              const isOutOfStock =
                item.stockQuantity <= 0 && !item.allowOutOfStockOrder;

              return (
                <th
                  key={item.id}
                  className={`p-4 align-top font-normal border-l last:border-l-0 border-[#E7E0D8] ${
                    isCurrent ? "bg-[#FAF6F2]/80" : "bg-white"
                  }`}
                >
                  <div className="flex flex-col items-center text-center gap-2.5">
                    <div className="h-6 flex items-center justify-center">
                      {isCurrent ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#5C4033] text-white text-[10.5px] font-bold">
                          الصنف الحالي
                        </span>
                      ) : onRemoveItem ? (
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.id)}
                          className="text-[11px] font-bold text-[#5C4033]/55 hover:text-[#B87333] transition-colors cursor-pointer"
                        >
                          إزالة ×
                        </button>
                      ) : null}
                    </div>

                      <Link
                        href={`/product/${item.slug}`}
                        className="relative w-full aspect-square max-w-[140px] mx-auto rounded-xl bg-[#FAF6F2] border border-[#E7E0D8]/70 overflow-hidden block group"
                      >
                        <ProductImage
                          matCode={item.matCode}
                          databaseImageUrl={item.mainImageUrl}
                          alt={item.nameAr}
                          fill
                          sizes="140px"
                          className="object-contain p-2 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04] motion-reduce:transform-none"
                          fallbackIcon={
                            <Package className="w-7 h-7 text-[#5C4033]/30" />
                          }
                        />
                      </Link>

                      <Link
                        href={`/product/${item.slug}`}
                        className="text-xs font-bold text-[#5C4033] hover:text-[#B87333] line-clamp-2 min-h-[2.25rem] leading-snug transition-colors"
                      >
                        {item.nameAr}
                      </Link>

                      {isCurrent ? (
                        !isOutOfStock && onAddCurrentToCart ? (
                          <button
                            type="button"
                            onClick={onAddCurrentToCart}
                            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#5C4033] hover:bg-[#4A3328] text-white px-4 py-1.5 text-[11px] font-bold transition-colors cursor-pointer"
                          >
                            <ShoppingBag className="w-3 h-3" />
                            <span>أضف إلى السلة</span>
                          </button>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-[#F3EFEA] text-[#5C4033]/75 px-4 py-1.5 text-[11px] font-bold">
                            أنت هنا
                          </span>
                        )
                      ) : (
                        <Link
                          href={`/product/${item.slug}`}
                          className="inline-flex items-center justify-center gap-1 rounded-full bg-[#FAF6F2] hover:bg-[#5C4033] text-[#5C4033] hover:text-white border border-[#E7E0D8] px-4 py-1.5 text-[11px] font-bold transition-colors"
                        >
                          <span>عرض التفاصيل</span>
                          <ArrowLeft className="w-3 h-3" />
                        </Link>
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-[#E7E0D8] text-xs sm:text-sm">
            {/* Row 1: Price */}
            <tr>
              <td className="p-3.5 font-bold text-[#5C4033]/75 bg-[#FAF6F2]/40 border-l border-[#E7E0D8]">
                السعر
              </td>
              {columns.map((item, idx) => {
                const isCurrent = idx === 0;
                const hasDiscount =
                  item.compareAtPrice !== null &&
                  item.compareAtPrice > item.price;
                const discountPct =
                  hasDiscount && item.compareAtPrice
                    ? Math.round(
                        ((item.compareAtPrice - item.price) /
                          item.compareAtPrice) *
                          100
                      )
                    : 0;

                return (
                  <td
                    key={`price-${item.id}`}
                    className={`p-3.5 text-center border-l last:border-l-0 border-[#E7E0D8] ${
                      highlightCurrent && isCurrent ? "bg-[#FAF6F2]/80" : ""
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-center gap-1.5 tabular-nums">
                      <span
                        dir="ltr"
                        className={`font-extrabold ${
                          hasDiscount ? "text-[#B87333]" : "text-[#5C4033]"
                        }`}
                      >
                        {CURRENCY_SYMBOL}
                        {item.price.toFixed(2)}
                      </span>
                      {hasDiscount && item.compareAtPrice !== null && (
                        <>
                          <span
                            dir="ltr"
                            className="text-xs text-[#5C4033]/45 line-through"
                          >
                            {CURRENCY_SYMBOL}
                            {item.compareAtPrice.toFixed(2)}
                          </span>
                          {discountPct > 0 && (
                            <span
                              dir="ltr"
                              className="text-[10px] font-bold bg-[#B87333] text-white px-1.5 py-0.5 rounded-full"
                            >
                              -{discountPct}%
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                );
              })}
            </tr>

            {/* Row 2: Category */}
            <tr>
              <td className="p-3.5 font-bold text-[#5C4033]/75 bg-[#FAF6F2]/40 border-l border-[#E7E0D8]">
                القسم
              </td>
              {columns.map((item, idx) => (
                <td
                  key={`cat-${item.id}`}
                  className={`p-3.5 text-center border-l last:border-l-0 border-[#E7E0D8] ${
                    highlightCurrent && idx === 0 ? "bg-[#FAF6F2]/80" : ""
                  }`}
                >
                  {item.category ? (
                    <Link
                      href={`/category/${item.category.slug}`}
                      className="text-xs font-semibold text-[#5C4033] hover:text-[#B87333] hover:underline"
                    >
                      {item.category.nameAr}
                    </Link>
                  ) : (
                    <span className="text-xs text-[#5C4033]/50">—</span>
                  )}
                </td>
              ))}
            </tr>

            {/* Row 3: Availability */}
            <tr>
              <td className="p-3.5 font-bold text-[#5C4033]/75 bg-[#FAF6F2]/40 border-l border-[#E7E0D8]">
                التوفر
              </td>
              {columns.map((item, idx) => {
                const isOutOfStock =
                  item.stockQuantity <= 0 && !item.allowOutOfStockOrder;
                const isLimited =
                  !item.allowOutOfStockOrder &&
                  item.stockQuantity >= 1 &&
                  item.stockQuantity <= 5;

                return (
                  <td
                    key={`stock-${item.id}`}
                    className={`p-3.5 text-center border-l last:border-l-0 border-[#E7E0D8] ${
                      idx === 0 ? "bg-[#FAF6F2]/80" : ""
                    }`}
                  >
                    {isOutOfStock ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#5C4033] text-white text-[11px] font-bold">
                        نفدت الكمية
                      </span>
                    ) : isLimited ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#B87333]/12 text-[#B87333] text-[11px] font-bold">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#B87333]" />
                        كمية محدودة
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#2E7D32]/10 text-[#2E7D32] text-[11px] font-bold">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#2E7D32]" />
                        متوفر
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>

            {/* Row 4: SKU */}
            <tr>
              <td className="p-3.5 font-bold text-[#5C4033]/75 bg-[#FAF6F2]/40 border-l border-[#E7E0D8]">
                رمز الصنف
              </td>
              {columns.map((item, idx) => (
                <td
                  key={`sku-${item.id}`}
                  className={`p-3.5 text-center font-mono text-xs text-[#5C4033]/80 tabular-nums border-l last:border-l-0 border-[#E7E0D8] ${
                    highlightCurrent && idx === 0 ? "bg-[#FAF6F2]/80" : ""
                  }`}
                >
                  <span dir="ltr">{item.sku}</span>
                </td>
              ))}
            </tr>

            {/* Optional Dynamic Specification Rows (up to 2) */}
            {dynamicSpecRows.map((row) => (
              <tr key={row.label}>
                <td className="p-3.5 font-bold text-[#5C4033]/75 bg-[#FAF6F2]/40 border-l border-[#E7E0D8]">
                  {row.label}
                </td>
                {row.values.map((val, colIdx) => (
                  <td
                    key={`${row.label}-${columns[colIdx].id}`}
                    className={`p-3.5 text-center text-xs font-semibold text-[#5C4033] border-l last:border-l-0 border-[#E7E0D8] ${
                      highlightCurrent && colIdx === 0 ? "bg-[#FAF6F2]/80" : ""
                    }`}
                  >
                    {val}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
  );

  if (embedded) {
    return tableContent;
  }

  return (
    <section
      aria-label="قارن مع أصناف مشابهة"
      className="max-w-7xl mx-auto px-4 mt-14"
    >
      <h2 className="text-xl sm:text-2xl font-extrabold text-[#5C4033] mb-6">
        قارن مع أصناف مشابهة
      </h2>
      {tableContent}
    </section>
  );
}
