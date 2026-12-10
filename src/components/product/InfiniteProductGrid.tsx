"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import ProductCard from "@/components/product/ProductCard";
import { Loader2 } from "lucide-react";
import { getMoreSearchResults } from "@/app/actions/searchActions";
import type { Product } from "@prisma/client";

type GridProduct = Pick<
  Product,
  | "id"
  | "nameAr"
  | "matCode"
  | "price"
  | "mainImageUrl"
  | "stockQuantity"
  | "allowOutOfStockOrder"
> & {
  compareAtPrice?: number | null;
  images?: Array<{
    url: string;
    type?: string | null;
    sortOrder?: number | null;
  }>;
};

interface InfiniteProductGridProps {
  initialProducts: GridProduct[];
  totalCount: number;
  limit: number;
  searchParams: {
    q?: string;
    categoryFilter?: number;
    subCategoryLabel?: string;
    minPrice?: number;
    maxPrice?: number;
    sort: string;
  };
  disableInfinite?: boolean;
  gridColsClass?: string;
}

export default function InfiniteProductGrid({
  initialProducts,
  totalCount,
  limit,
  searchParams,
  disableInfinite = false,
  gridColsClass = "grid-cols-2 md:grid-cols-3 lg:grid-cols-4",
}: InfiniteProductGridProps) {
  const [products, setProducts] = useState<GridProduct[]>(initialProducts);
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
      const newProducts = (await getMoreSearchResults({
        ...searchParams,
        page: nextPage,
        limit,
      })) as GridProduct[];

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
      { threshold: 0.1, rootMargin: "120px" }
    );

    const node = loadMoreRef.current;
    if (node) {
      observer.observe(node);
    }

    return () => {
      observer.disconnect();
    };
  }, [hasMore, disableInfinite, loadMore]);

  return (
    <div className="w-full min-w-0">
      <div className={`grid ${gridColsClass} gap-3 sm:gap-4 md:gap-5`}>
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>

      {hasMore && (
        <div
          ref={loadMoreRef}
          className="py-8 flex justify-center items-center w-full"
        >
          {loading && (
            <div className="flex flex-col items-center text-[#57534E] gap-2">
              <Loader2 className="w-7 h-7 animate-spin text-[#5C4033]" />
              <span className="text-xs sm:text-sm font-semibold">
                جاري تحميل المزيد...
              </span>
            </div>
          )}
        </div>
      )}

      {!hasMore && products.length > 0 && (
        <div className="py-10 text-center text-stone-400 text-xs sm:text-sm font-semibold">
          تم عرض جميع النتائج المتاحة ({products.length.toLocaleString("en-US")})
        </div>
      )}
    </div>
  );
}
