"use client";

import {
  useState,
  useEffect,
  useRef,
  useCallback,
  useSyncExternalStore,
} from "react";

export const STOREFRONT_VIEW_LEVELS = [
  "grid-2",
  "grid-4",
  "grid-6",
  "list",
] as const;

export type StorefrontViewLevel = (typeof STOREFRONT_VIEW_LEVELS)[number];

export const STOREFRONT_VIEW_STORAGE_KEY = "alnoor_storefront_view";

export const STOREFRONT_VIEW_LABELS: Record<StorefrontViewLevel, string> = {
  "grid-2": "عرض شبكة: عمودان كبيران",
  "grid-4": "عرض شبكة: 4 أعمدة",
  "grid-6": "عرض شبكة: 6 أعمدة مضغوطة",
  list: "عرض قائمة تفصيلية",
};

export const ADMIN_PRODUCTS_VIEW_LEVELS = [
  "grid-3",
  "grid-4",
  "grid-6",
  "table",
] as const;

export type AdminProductsViewLevel = (typeof ADMIN_PRODUCTS_VIEW_LEVELS)[number];

export const ADMIN_PRODUCTS_VIEW_STORAGE_KEY = "alnoor_admin_products_view";

export const ADMIN_PRODUCTS_VIEW_LABELS: Record<AdminProductsViewLevel, string> = {
  "grid-3": "عرض شبكة صور: 3 أعمدة",
  "grid-4": "عرض شبكة صور: 4 أعمدة",
  "grid-6": "عرض شبكة صور: 6 أعمدة",
  table: "عرض جدول البيانات",
};

export interface UseViewDensityOptions<T extends string> {
  storageKey: string;
  levels: readonly T[];
  defaultLevel: T;
  labels: Record<T, string>;
  throttleMs?: number;
  hudDurationMs?: number;
}

// Per-key subscriber registry + in-memory fallback (for restricted/private storage)
const memoryFallback = new Map<string, string>();
const listenersByKey = new Map<string, Set<() => void>>();

function subscribeKey(storageKey: string, callback: () => void): () => void {
  let set = listenersByKey.get(storageKey);
  if (!set) {
    set = new Set();
    listenersByKey.set(storageKey, set);
  }
  set.add(callback);

  const handleStorage = (e: StorageEvent) => {
    if (e.key === storageKey) {
      callback();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }

  return () => {
    set?.delete(callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function writeStorageKey(storageKey: string, value: string): void {
  memoryFallback.set(storageKey, value);
  try {
    window.localStorage.setItem(storageKey, value);
  } catch {
    // Ignore storage write errors (private browsing / restricted storage)
  }
  const set = listenersByKey.get(storageKey);
  if (set) {
    for (const listener of set) {
      listener();
    }
  }
}

function readStorageKey(storageKey: string): string | null {
  try {
    const stored = window.localStorage.getItem(storageKey);
    if (stored !== null) return stored;
  } catch {
    // Fallback to in-memory store
  }
  return memoryFallback.get(storageKey) ?? null;
}

export function useViewDensity<T extends string>({
  storageKey,
  levels,
  defaultLevel,
  labels,
  throttleMs = 120,
  hudDurationMs = 900,
}: UseViewDensityOptions<T>) {
  const [hudVisible, setHudVisible] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const lastWheelAtRef = useRef<number>(0);
  const hudTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const levelsRef = useRef(levels);

  useEffect(() => {
    levelsRef.current = levels;
  }, [levels]);

  // Hydration-safe store: getServerSnapshot always returns defaultLevel during SSR
  // and initial hydration, then client snapshot reads persisted localStorage value.
  const level = useSyncExternalStore<T>(
    useCallback(
      (onStoreChange) => subscribeKey(storageKey, onStoreChange),
      [storageKey]
    ),
    () => {
      const saved = readStorageKey(storageKey);
      if (saved && levels.includes(saved as T)) {
        return saved as T;
      }
      return defaultLevel;
    },
    () => defaultLevel
  );

  const levelRef = useRef<T>(level);
  useEffect(() => {
    levelRef.current = level;
  }, [level]);

  const triggerHud = useCallback(() => {
    setHudVisible(true);
    if (hudTimerRef.current) {
      clearTimeout(hudTimerRef.current);
    }
    hudTimerRef.current = setTimeout(() => {
      setHudVisible(false);
    }, hudDurationMs);
  }, [hudDurationMs]);

  useEffect(() => {
    return () => {
      if (hudTimerRef.current) {
        clearTimeout(hudTimerRef.current);
      }
    };
  }, []);

  const setLevel = useCallback(
    (next: T, showHud = true) => {
      if (!levelsRef.current.includes(next)) return;
      levelRef.current = next;
      writeStorageKey(storageKey, next);
      if (showHud) {
        triggerHud();
      }
    },
    [storageKey, triggerHud]
  );

  // Native wheel listener with { passive: false } so Ctrl/Meta + Wheel smoothly switches density
  // without triggering browser page zoom.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();

      if (Math.abs(e.deltaY) < 2) return;

      const now = performance.now();
      if (now - lastWheelAtRef.current < throttleMs) return;
      lastWheelAtRef.current = now;

      const currentLevels = levelsRef.current;
      const currentIdx = currentLevels.indexOf(levelRef.current);
      if (currentIdx === -1) return;

      // deltaY > 0 (zoom out / scroll down) => denser grid -> list/table
      // deltaY < 0 (zoom in / scroll up) => larger cards
      const direction = e.deltaY > 0 ? 1 : -1;
      const nextIdx = Math.max(
        0,
        Math.min(currentLevels.length - 1, currentIdx + direction)
      );
      const nextLevel = currentLevels[nextIdx];

      if (nextLevel !== levelRef.current) {
        levelRef.current = nextLevel;
        writeStorageKey(storageKey, nextLevel);
      }
      triggerHud();
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", handleWheel);
    };
  }, [storageKey, throttleMs, triggerHud]);

  return {
    level,
    setLevel,
    containerRef,
    hudVisible,
    hudLabel: labels[level] ?? String(level),
    levels,
    labels,
  };
}
