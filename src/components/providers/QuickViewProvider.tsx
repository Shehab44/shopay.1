"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import dynamic from "next/dynamic";
import type { QuickViewProductData } from "@/components/product/QuickViewModal";

const QuickViewModal = dynamic(
  () => import("@/components/product/QuickViewModal"),
  { ssr: false }
);

const QUICK_VIEW_CACHE_MAX_ENTRIES = 50;
const QUICK_VIEW_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

interface QuickViewCacheEntry {
  data: QuickViewProductData;
  expiresAt: number;
}

function readQuickViewCache(
  cache: Map<string, QuickViewCacheEntry>,
  key: string
): QuickViewProductData | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  // Refresh LRU recency order
  cache.delete(key);
  cache.set(key, entry);
  return entry.data;
}

function writeQuickViewCache(
  cache: Map<string, QuickViewCacheEntry>,
  key: string,
  data: QuickViewProductData
) {
  if (cache.has(key)) {
    cache.delete(key);
  } else if (cache.size >= QUICK_VIEW_CACHE_MAX_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) {
      cache.delete(oldestKey);
    }
  }
  cache.set(key, {
    data,
    expiresAt: Date.now() + QUICK_VIEW_CACHE_TTL_MS,
  });
}

interface QuickViewContextValue {
  openQuickView: (idOrSlug: number | string) => void;
  closeQuickView: () => void;
}

const QuickViewContext = createContext<QuickViewContextValue>({
  openQuickView: () => {},
  closeQuickView: () => {},
});

export function useQuickView(): QuickViewContextValue {
  return useContext(QuickViewContext);
}

export function QuickViewProvider({ children }: { children: ReactNode }) {
  const cacheRef = useRef<Map<string, QuickViewCacheEntry>>(new Map());
  const activeKeyRef = useRef<string | null>(null);
  const requestSeqRef = useRef(0);

  const [hasOpened, setHasOpened] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [product, setProduct] = useState<QuickViewProductData | null>(null);

  const loadProduct = useCallback(async (rawKey: string, bypassCache = false) => {
    const key = rawKey.trim();
    if (!key) return;

    activeKeyRef.current = key;
    setHasOpened(true);

    if (!bypassCache) {
      const cached = readQuickViewCache(cacheRef.current, key);
      if (cached) {
        setError(null);
        setIsLoading(false);
        setProduct(cached);
        setIsOpen(true);
        return;
      }
    }

    const seq = ++requestSeqRef.current;
    setIsOpen(true);
    setError(null);
    setIsLoading(true);
    setProduct(null);

    try {
      const res = await fetch(
        `/api/v1/products/${encodeURIComponent(key)}/quick-view`,
        {
          headers: { Accept: "application/json" },
        }
      );

      const data: {
        success?: boolean;
        product?: QuickViewProductData;
        error?: string;
      } = await res.json().catch(() => ({}));

      if (seq !== requestSeqRef.current) return;

      if (!res.ok || !data.success || !data.product) {
        setError(data.error || "تعذّر تحميل بيانات الصنف");
        setIsLoading(false);
        return;
      }

      // Cache with LRU cap (50 entries) + 5-min TTL under both numeric id and slug
      writeQuickViewCache(cacheRef.current, String(data.product.id), data.product);
      if (data.product.slug && data.product.slug !== String(data.product.id)) {
        writeQuickViewCache(cacheRef.current, data.product.slug, data.product);
      }

      setProduct(data.product);
      setIsLoading(false);
    } catch {
      if (seq !== requestSeqRef.current) return;
      setError("حدث خطأ في الاتصال. يرجى المحاولة مرة أخرى.");
      setIsLoading(false);
    }
  }, []);

  const openQuickView = useCallback(
    (idOrSlug: number | string) => {
      void loadProduct(String(idOrSlug), false);
    },
    [loadProduct]
  );

  const closeQuickView = useCallback(() => {
    requestSeqRef.current += 1;
    setIsOpen(false);
  }, []);

  const handleRetry = useCallback(() => {
    if (activeKeyRef.current) {
      void loadProduct(activeKeyRef.current, true);
    }
  }, [loadProduct]);

  return (
    <QuickViewContext.Provider value={{ openQuickView, closeQuickView }}>
      {children}
      {hasOpened && (
        <QuickViewModal
          isOpen={isOpen}
          isLoading={isLoading}
          error={error}
          product={product}
          onClose={closeQuickView}
          onRetry={handleRetry}
        />
      )}
    </QuickViewContext.Provider>
  );
}
