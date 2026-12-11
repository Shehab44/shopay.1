"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Loader2 } from "lucide-react";
import ProductCard from "@/components/product/ProductCard";
import ProductListRow, {
  type CatalogProductItem,
} from "@/components/product/ProductListRow";
import { getMoreSearchResults } from "@/app/actions/searchActions";
import type { StorefrontViewLevel } from "@/hooks/useViewDensity";
import type { CatalogAvailabilityFilter } from "@/lib/storefront-catalog";

export type InfiniteSearchParams = {
  q?: string;
  categoryFilter?: number;
  categoryIds?: number[];
  subCategoryLabel?: string;
  availability?: CatalogAvailabilityFilter;
  offers?: boolean;
  minPrice?: number;
  maxPrice?: number;
  sort: string;
};

interface InfiniteProductGridProps {
  initialProducts: CatalogProductItem[];
  totalCount: number;
  limit: number;
  searchParams: InfiniteSearchParams;
  disableInfinite?: boolean;
  viewMode?: StorefrontViewLevel;
  gridColsClass?: string;
  containerRef?: React.RefObject<HTMLDivElement | null>;
  compareMode?: boolean;
  comparedIds?: Set<number>;
  onToggleCompare?: (product: CatalogProductItem) => void;
}

function resolveGridColsClass(
  viewMode: StorefrontViewLevel | undefined,
  fallbackClass: string
): string {
  switch (viewMode) {
    case "grid-2":
      return "grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6";
    case "grid-4":
      return "grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5";
    case "grid-6":
      return "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3.5";
    default:
      return `${fallbackClass} gap-3 sm:gap-4 md:gap-5`;
  }
}

export default function InfiniteProductGrid({
  initialProducts,
  totalCount,
  limit,
  searchParams,
  disableInfinite = false,
  viewMode,
  gridColsClass = "grid-cols-2 md:grid-cols-3 lg:grid-cols-4",
  containerRef,
  compareMode = false,
  comparedIds,
  onToggleCompare,
}: InfiniteProductGridProps) {
  const [products, setProducts] = useState<CatalogProductItem[]>(initialProducts);
  const [prevInitial, setPrevInitial] = useState(initialProducts);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(
    !disableInfinite && initialProducts.length < totalCount
  );
  const loadMoreRef = useRef<HTMLDivElement>(null);

  if (initialProducts !== prevInitial) {
    setPrevInitial(initialProducts);
    setProducts(initialProducts);
    setPage(1);
    setHasMore(!disableInfinite && initialProducts.length < totalCount);
  }

  const loadMore = useCallback(async () => {
    if (loading || !hasMore || disableInfinite) return;

    setLoading(true);
    try {
      const nextPage = page + 1;
      const newProducts = await getMoreSearchResults({
        ...searchParams,
        page: nextPage,
        limit,
      });

      if (newProducts.length > 0) {
        setProducts((prev) => {
          const existingIds = new Set(prev.map((p) => p.id));
          const unique = newProducts.filter((np) => !existingIds.has(np.id));
          const combined = [...prev, ...unique];
          if (combined.length >= totalCount || unique.length === 0) {
            setHasMore(false);
          }
          return combined;
        });
        setPage(nextPage);
      } else {
        setHasMore(false);
      }
    } catch (error) {
      console.error("Failed to fetch more products", error);
    } finally {
      setLoading(false);
    }
  }, [loading, hasMore, disableInfinite, page, searchParams, limit, totalCount]);

  useEffect(() => {
    if (!hasMore || disableInfinite) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          loadMore();
        }
      },
      { threshold: 0.1, rootMargin: "160px" }
    );

    const node = loadMoreRef.current;
    if (node) {
      observer.observe(node);
    }

    return () => {
      observer.disconnect();
    };
  }, [hasMore, disableInfinite, loadMore]);

  const isListView = viewMode === "list";

  return (
    <div ref={containerRef} className="w-full min-w-0">
      {isListView ? (
        <div className="flex flex-col gap-3.5">
          {products.map((product) => (
            <ProductListRow
              key={product.id}
              product={product}
              compareMode={compareMode}
              isCompared={comparedIds?.has(product.id) ?? false}
              onToggleCompare={
                onToggleCompare ? () => onToggleCompare(product) : undefined
              }
            />
          ))}
        </div>
      ) : (
        <div className={`grid ${resolveGridColsClass(viewMode, gridColsClass)}`}>
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              compareMode={compareMode}
              isCompared={comparedIds?.has(product.id) ?? false}
              onToggleCompare={
                onToggleCompare ? () => onToggleCompare(product) : undefined
              }
            />
          ))}
        </div>
      )}

      {hasMore && (
        <div
          ref={loadMoreRef}
          className="py-8 flex justify-center items-center w-full"
        >
          {loading && (
            <div className="flex flex-col items-center text-[#5C4033]/75 gap-2">
              <Loader2 className="w-7 h-7 animate-spin text-[#5C4033]" />
              <span className="text-xs sm:text-sm font-semibold">
                جاري تحميل المزيد...
              </span>
            </div>
          )}
        </div>
      )}

      {!hasMore && products.length > 0 && (
        <div className="py-10 text-center text-[#5C4033]/50 text-xs sm:text-sm font-semibold">
          تم عرض جميع النتائج المتاحة ({products.length.toLocaleString("en-US")})
        </div>
      )}
    </div>
  );
}
