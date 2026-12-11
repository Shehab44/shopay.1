"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import QuickViewModal, {
  type QuickViewProductData,
} from "@/components/product/QuickViewModal";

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
  const cacheRef = useRef<Map<string, QuickViewProductData>>(new Map());
  const activeKeyRef = useRef<string | null>(null);
  const requestSeqRef = useRef(0);

  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [product, setProduct] = useState<QuickViewProductData | null>(null);

  const loadProduct = useCallback(async (rawKey: string, bypassCache = false) => {
    const key = rawKey.trim();
    if (!key) return;

    activeKeyRef.current = key;

    if (!bypassCache) {
      const cached = cacheRef.current.get(key);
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

      // Cache by both numeric id and slug/matCode for instant repeat lookups
      cacheRef.current.set(String(data.product.id), data.product);
      cacheRef.current.set(data.product.slug, data.product);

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
      <QuickViewModal
        isOpen={isOpen}
        isLoading={isLoading}
        error={error}
        product={product}
        onClose={closeQuickView}
        onRetry={handleRetry}
      />
    </QuickViewContext.Provider>
  );
}
