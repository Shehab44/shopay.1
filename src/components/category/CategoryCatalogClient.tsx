"use client";

import { useState, useMemo, useCallback } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Grid2X2,
  Grid3X3,
  Layers,
  LayoutGrid,
  List,
  PackageOpen,
  RotateCcw,
  Scale,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import ProductImage from "@/components/ui/ProductImage";
import ViewDensityHud from "@/components/ui/ViewDensityHud";
import InfiniteProductGrid, {
  type InfiniteSearchParams,
} from "@/components/product/InfiniteProductGrid";
import type { CatalogProductItem } from "@/components/product/ProductListRow";
import CategoryFiltersSidebar, {
  type CategoryFilterOption,
  type CategoryFiltersState,
} from "@/components/category/CategoryFiltersSidebar";
import { CompareTray } from "@/components/category/CompareTray";
import SubCategoryChips from "@/components/category/SubCategoryChips";

const CategoryCompareModal = dynamic(
  () => import("@/components/category/CategoryCompareModal"),
  { ssr: false }
);
import {
  STOREFRONT_VIEW_LABELS,
  STOREFRONT_VIEW_LEVELS,
  STOREFRONT_VIEW_STORAGE_KEY,
  type StorefrontViewLevel,
  useViewDensity,
} from "@/hooks/useViewDensity";
import type { CatalogSortOption } from "@/lib/storefront-catalog";

export interface CategoryCircleShortcut {
  id: number;
  codePrefix: string;
  nameAr: string;
  imageUrl: string | null;
  previewImageUrl: string | null;
  count: number;
}

interface CategoryCatalogClientProps {
  slug: string;
  isAll: boolean;
  categoryTitle: string;
  categoryDescription: string;
  parentCategory: { codePrefix: string; nameAr: string } | null;
  bannerImageUrl: string | null;
  bannerFallbackMatCode: string | null;
  circleCategories: CategoryCircleShortcut[];
  legacySubCategories: string[];
  subCategoryOptions: CategoryFilterOption[];
  subCategorySectionTitle: string;
  filters: CategoryFiltersState;
  sort: CatalogSortOption;
  inStockCount: number;
  outOfStockCount: number;
  totalProducts: number;
  initialProducts: CatalogProductItem[];
  limit: number;
  infiniteSearchParams: InfiniteSearchParams;
}

const VIEW_BUTTONS: Array<{
  level: StorefrontViewLevel;
  shortLabel: string;
  ariaLabel: string;
  icon: "grid-2" | "grid-4" | "grid-6" | "list";
}> = [
  { level: "grid-2", shortLabel: "2", ariaLabel: "عرض عمودين", icon: "grid-2" },
  { level: "grid-4", shortLabel: "4", ariaLabel: "عرض 4 أعمدة", icon: "grid-4" },
  { level: "grid-6", shortLabel: "6", ariaLabel: "عرض 6 أعمدة", icon: "grid-6" },
  { level: "list", shortLabel: "قائمة", ariaLabel: "عرض قائمة تفصيلية", icon: "list" },
];

export default function CategoryCatalogClient({
  slug,
  isAll,
  categoryTitle,
  categoryDescription,
  parentCategory,
  bannerImageUrl,
  bannerFallbackMatCode,
  circleCategories,
  legacySubCategories,
  subCategoryOptions,
  subCategorySectionTitle,
  filters,
  sort,
  inStockCount,
  outOfStockCount,
  totalProducts,
  initialProducts,
  limit,
  infiniteSearchParams,
}: CategoryCatalogClientProps) {
  const router = useRouter();

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [desktopFiltersVisible, setDesktopFiltersVisible] = useState(true);
  const [compareMode, setCompareMode] = useState(false);
  const [comparedProducts, setComparedProducts] = useState<CatalogProductItem[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [infoExpanded, setInfoExpanded] = useState(false);

  const { level, setLevel, containerRef, hudVisible, hudLabel } = useViewDensity({
    storageKey: STOREFRONT_VIEW_STORAGE_KEY,
    levels: STOREFRONT_VIEW_LEVELS,
    defaultLevel: "grid-4",
    labels: STOREFRONT_VIEW_LABELS,
  });

  const comparedIds = useMemo(
    () => new Set(comparedProducts.map((p) => p.id)),
    [comparedProducts]
  );

  const navigateWithState = useCallback(
    (nextFilters: CategoryFiltersState, nextSort: CatalogSortOption) => {
      const params = new URLSearchParams();
      if (nextFilters.availability !== "all") {
        params.set("availability", nextFilters.availability);
      }
      if (nextFilters.minPrice !== undefined) {
        params.set("minPrice", String(nextFilters.minPrice));
      }
      if (nextFilters.maxPrice !== undefined) {
        params.set("maxPrice", String(nextFilters.maxPrice));
      }
      if (nextFilters.offers) {
        params.set("offers", "1");
      }
      if (nextFilters.selectedSubs.length > 0) {
        params.set("sub", nextFilters.selectedSubs.join(","));
      }
      if (nextFilters.subCategoryLabel) {
        params.set("subCategory", nextFilters.subCategoryLabel);
      }
      if (nextSort && nextSort !== "popular") {
        params.set("sort", nextSort);
      }

      const qs = params.toString();
      router.push(qs ? `/category/${slug}?${qs}` : `/category/${slug}`, {
        scroll: false,
      });
    },
    [router, slug]
  );

  const handleUpdateFilters = useCallback(
    (patch: Partial<CategoryFiltersState>) => {
      const merged: CategoryFiltersState = {
        ...filters,
        ...patch,
      };
      navigateWithState(merged, sort);
    },
    [filters, sort, navigateWithState]
  );

  const handleResetFilters = useCallback(() => {
    navigateWithState(
      {
        availability: "all",
        minPrice: undefined,
        maxPrice: undefined,
        offers: false,
        selectedSubs: [],
        subCategoryLabel: undefined,
      },
      "popular"
    );
  }, [navigateWithState]);

  const handleSortChange = useCallback(
    (nextSort: CatalogSortOption) => {
      navigateWithState(filters, nextSort);
    },
    [filters, navigateWithState]
  );

  const handleToggleCompareMode = () => {
    setCompareMode((prev) => {
      const next = !prev;
      if (next) {
        toast.info("وضع المقارنة مفعّل — اختر حتى 4 أصناف للمقارنة");
      } else {
        setCompareModalOpen(false);
      }
      return next;
    });
  };

  const handleToggleCompareProduct = useCallback((product: CatalogProductItem) => {
    setComparedProducts((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      if (exists) {
        return prev.filter((p) => p.id !== product.id);
      }
      if (prev.length >= 4) {
        toast.error("يمكنك مقارنة 4 أصناف كحد أقصى في الوقت نفسه");
        return prev;
      }
      return [...prev, product];
    });
  }, []);

  const handleRemoveCompared = useCallback((productId: number) => {
    setComparedProducts((prev) => prev.filter((p) => p.id !== productId));
  }, []);

  const handleClearCompared = useCallback(() => {
    setComparedProducts([]);
    setCompareModalOpen(false);
  }, []);

  // Build active filter chips for quick removal
  const activeFilterChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; onRemove: () => void }> = [];

    if (filters.availability === "in_stock") {
      chips.push({
        key: "avail-in",
        label: "التوفر: متوفر فقط",
        onRemove: () => handleUpdateFilters({ availability: "all" }),
      });
    } else if (filters.availability === "out_of_stock") {
      chips.push({
        key: "avail-out",
        label: "التوفر: غير متوفر",
        onRemove: () => handleUpdateFilters({ availability: "all" }),
      });
    }

    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      let priceLabel = "السعر: ";
      if (filters.minPrice !== undefined && filters.maxPrice !== undefined) {
        priceLabel += `$${filters.minPrice} - $${filters.maxPrice}`;
      } else if (filters.maxPrice !== undefined) {
        priceLabel += `أقل من $${filters.maxPrice}`;
      } else if (filters.minPrice !== undefined) {
        priceLabel += `من $${filters.minPrice} فأكثر`;
      }
      chips.push({
        key: "price",
        label: priceLabel,
        onRemove: () =>
          handleUpdateFilters({ minPrice: undefined, maxPrice: undefined }),
      });
    }

    if (filters.offers) {
      chips.push({
        key: "offers",
        label: "العروض المخفّضة فقط",
        onRemove: () => handleUpdateFilters({ offers: false }),
      });
    }

    if (filters.subCategoryLabel) {
      chips.push({
        key: "sub-label",
        label: `التصنيف: ${filters.subCategoryLabel}`,
        onRemove: () => handleUpdateFilters({ subCategoryLabel: undefined }),
      });
    }

    const subMap = new Map(subCategoryOptions.map((c) => [c.codePrefix, c.nameAr]));
    for (const subCode of filters.selectedSubs) {
      chips.push({
        key: `sub-${subCode}`,
        label: subMap.get(subCode) ?? subCode,
        onRemove: () =>
          handleUpdateFilters({
            selectedSubs: filters.selectedSubs.filter((s) => s !== subCode),
          }),
      });
    }

    return chips;
  }, [filters, subCategoryOptions, handleUpdateFilters]);

  const activeFilterCount = activeFilterChips.length;

  return (
    <div
      className={`min-h-[75vh] py-6 sm:py-8 w-full overflow-x-clip ${
        comparedProducts.length > 0 ? "pb-28" : "pb-14"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4">
        {/* 1. Split 50/50 Category Hero Banner */}
        <section
          aria-label={categoryTitle}
          className="rounded-3xl overflow-hidden border border-[#E7E0D8] grid grid-cols-1 lg:grid-cols-2 mb-6 bg-white shadow-2xs"
        >
          {/* Right Half (RTL): Breadcrumbs, Title, Count, Description */}
          <div className="bg-[#FAF6F2] p-6 sm:p-8 lg:p-10 flex flex-col justify-center">
            <nav
              aria-label="مسار التنقل"
              className="text-xs text-[#5C4033]/65 mb-3 flex flex-wrap items-center gap-1.5"
            >
              <Link
                href="/"
                className="hover:text-[#B87333] font-semibold transition-colors"
              >
                الرئيسية
              </Link>
              <ChevronLeft className="w-3.5 h-3.5 text-[#5C4033]/35" />
              <Link
                href="/collections"
                className="hover:text-[#B87333] font-semibold transition-colors"
              >
                الأقسام
              </Link>
              {parentCategory && (
                <>
                  <ChevronLeft className="w-3.5 h-3.5 text-[#5C4033]/35" />
                  <Link
                    href={`/category/${parentCategory.codePrefix}`}
                    className="hover:text-[#B87333] font-semibold transition-colors"
                  >
                    {parentCategory.nameAr}
                  </Link>
                </>
              )}
              <ChevronLeft className="w-3.5 h-3.5 text-[#5C4033]/35" />
              <span className="text-[#5C4033] font-bold">{categoryTitle}</span>
            </nav>

            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#5C4033] leading-tight">
                {categoryTitle}
              </h1>
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-white border border-[#E7E0D8] text-xs font-bold text-[#B87333] tabular-nums">
                {totalProducts.toLocaleString("en-US")} صنف
              </span>
            </div>

            <p className="mt-3 text-sm text-[#5C4033]/75 leading-relaxed max-w-xl">
              {categoryDescription}
            </p>
          </div>

          {/* Left Half (RTL): Category Banner Image or Architectural Gradient Fallback */}
          <div className="relative min-h-[190px] sm:min-h-[220px] lg:min-h-[260px] bg-gradient-to-br from-[#5C4033] via-[#6E4D3E] to-[#B87333]/85 overflow-hidden">
            {bannerImageUrl ? (
              <>
                <ProductImage
                  matCode={bannerFallbackMatCode || slug}
                  databaseImageUrl={bannerImageUrl}
                  alt={categoryTitle}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#5C4033]/35 via-transparent to-transparent pointer-events-none" />
              </>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-white">
                <div
                  className="absolute inset-0 opacity-15 pointer-events-none"
                  style={{
                    backgroundImage:
                      "radial-gradient(circle at 20% 25%, #FFFFFF 1.5px, transparent 1.5px), radial-gradient(circle at 80% 75%, #FFFFFF 1.5px, transparent 1.5px)",
                    backgroundSize: "28px 28px",
                  }}
                />
                <span className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-xs border border-white/25 flex items-center justify-center mb-3">
                  <Sparkles className="w-7 h-7 text-white" />
                </span>
                <p className="text-base font-extrabold tracking-wide">
                  متجر النور • عنجر
                </p>
                <p className="text-xs text-white/80 mt-1">
                  تشكيلة مختارة بعناية وتوصيل سريع لكافة المناطق اللبنانية
                </p>
              </div>
            )}
          </div>
        </section>

        {/* 2. Subcategory / Root Category Circles Strip */}
        {circleCategories.length > 0 && (
          <section aria-label="الأقسام الفرعية" className="mb-6">
            <div className="flex items-start gap-4 overflow-x-auto no-scrollbar pb-2">
              {circleCategories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/category/${cat.codePrefix}`}
                  className="group w-[92px] shrink-0 text-center"
                >
                  <div className="relative w-20 h-20 mx-auto rounded-full bg-[#F3EFEA] border border-[#E7E0D8] overflow-hidden flex items-center justify-center transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05] group-hover:border-[#B87333]/60 motion-reduce:transform-none">
                    <ProductImage
                      matCode={cat.codePrefix}
                      databaseImageUrl={cat.imageUrl || cat.previewImageUrl}
                      alt={cat.nameAr}
                      fill
                      sizes="80px"
                      className="object-cover"
                      fallbackIcon={
                        <Layers className="w-6 h-6 text-[#5C4033]/40" />
                      }
                    />
                  </div>
                  <p className="mt-2 text-xs font-bold text-[#5C4033] group-hover:text-[#B87333] line-clamp-2 leading-snug transition-colors">
                    {cat.nameAr}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Legacy SubCategoryLabel Chips (if present on this category) */}
        {!isAll && legacySubCategories.length > 0 && (
          <div className="mb-5">
            <SubCategoryChips
              subCategories={legacySubCategories}
              activeSubCategory={filters.subCategoryLabel}
            />
          </div>
        )}

        {/* 3. Category Toolbar (Filters Toggle, Compare Toggle, Sort, Grid/List Switcher) */}
        <div className="rounded-2xl bg-white border border-[#E7E0D8] px-3.5 py-3 mb-5 flex flex-wrap items-center justify-between gap-3">
          {/* Right group: Filters toggle + Compare toggle */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Mobile Filter Drawer Trigger */}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden h-9 px-3.5 rounded-full bg-[#FAF6F2] border border-[#E7E0D8] text-xs font-bold text-[#5C4033] inline-flex items-center gap-2 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#B87333]" />
              <span>تصفية</span>
              {activeFilterCount > 0 && (
                <span className="w-5 h-5 rounded-full bg-[#B87333] text-white text-[10px] font-bold inline-flex items-center justify-center tabular-nums">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {/* Desktop Sidebar Collapse Toggle */}
            <button
              type="button"
              onClick={() => setDesktopFiltersVisible((v) => !v)}
              className={`hidden lg:inline-flex h-9 px-3.5 rounded-full border text-xs font-bold items-center gap-2 transition-colors cursor-pointer ${
                desktopFiltersVisible
                  ? "bg-[#5C4033] text-white border-[#5C4033]"
                  : "bg-[#FAF6F2] text-[#5C4033] border-[#E7E0D8] hover:border-[#B87333]"
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{desktopFiltersVisible ? "إخفاء الفلاتر" : "إظهار الفلاتر"}</span>
              {activeFilterCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#B87333] text-white text-[10px] tabular-nums leading-none">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {/* Compare Mode Switch */}
            <button
              type="button"
              role="switch"
              aria-checked={compareMode}
              onClick={handleToggleCompareMode}
              className={`h-9 px-3.5 rounded-full border text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                compareMode
                  ? "bg-[#B87333] text-white border-[#B87333]"
                  : "bg-[#FAF6F2] text-[#5C4033] border-[#E7E0D8] hover:border-[#B87333]"
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              <span>مقارنة</span>
              {comparedProducts.length > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums leading-none ${
                    compareMode
                      ? "bg-white/25 text-white"
                      : "bg-[#5C4033] text-white"
                  }`}
                >
                  {comparedProducts.length}/4
                </span>
              )}
            </button>
          </div>

          {/* Left group: Sort Dropdown + View Density Switcher + Ctrl+Scroll Hint */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="cat-sort-select"
                className="text-xs font-bold text-[#5C4033]/70 hidden sm:inline"
              >
                الترتيب حسب:
              </label>
              <select
                id="cat-sort-select"
                value={sort}
                onChange={(e) =>
                  handleSortChange(e.target.value as CatalogSortOption)
                }
                className="h-9 px-3 rounded-full bg-[#FAF6F2] border border-[#E7E0D8] text-xs font-bold text-[#5C4033] focus:outline-none focus:border-[#B87333] cursor-pointer"
              >
                <option value="popular">الأكثر طلباً</option>
                <option value="newest">الأحدث</option>
                <option value="price_asc">السعر: من الأقل للأعلى</option>
                <option value="price_desc">السعر: من الأعلى للأقل</option>
              </select>
            </div>

            {/* Density View Toggle Buttons */}
            <div
              role="group"
              aria-label="تغيير كثافة العرض"
              className="inline-flex items-center p-1 rounded-full bg-[#F3EFEA] border border-[#E7E0D8]"
            >
              {VIEW_BUTTONS.map((btn) => {
                const active = level === btn.level;
                return (
                  <button
                    key={btn.level}
                    type="button"
                    onClick={() => setLevel(btn.level, true)}
                    aria-label={btn.ariaLabel}
                    aria-pressed={active}
                    title={btn.ariaLabel}
                    className={`h-7 px-2.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                      active
                        ? "bg-[#5C4033] text-white shadow-2xs"
                        : "text-[#5C4033]/75 hover:text-[#5C4033]"
                    }`}
                  >
                    {btn.icon === "grid-2" && <Grid2X2 className="w-3.5 h-3.5" />}
                    {btn.icon === "grid-4" && (
                      <LayoutGrid className="w-3.5 h-3.5" />
                    )}
                    {btn.icon === "grid-6" && <Grid3X3 className="w-3.5 h-3.5" />}
                    {btn.icon === "list" && <List className="w-3.5 h-3.5" />}
                    <span className="hidden sm:inline">{btn.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            <span
              dir="ltr"
              className="hidden xl:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FAF6F2] border border-[#E7E0D8]/80 text-[10.5px] font-semibold text-[#5C4033]/65"
              title="اضغط Ctrl مع عجلة الماوس فوق المنتجات لتغيير عدد الأعمدة أو التحويل لقائمة"
            >
              Ctrl + تمرير الماوس
            </span>
          </div>
        </div>

        {/* 4. Active Filter Chips Bar */}
        {activeFilterChips.length > 0 && (
          <div className="mb-5 flex flex-wrap items-center gap-2">
            {activeFilterChips.map((chip) => (
              <span
                key={chip.key}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF6F2] border border-[#B87333]/40 px-3 py-1 text-xs font-bold text-[#5C4033]"
              >
                <span>{chip.label}</span>
                <button
                  type="button"
                  onClick={chip.onRemove}
                  aria-label={`إزالة فلتر ${chip.label}`}
                  className="w-4 h-4 rounded-full hover:bg-[#5C4033] hover:text-white inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}

            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#B87333] hover:underline px-2 py-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>مسح جميع الفلاتر</span>
            </button>
          </div>
        )}

        {/* 5. Main Layout: Sidebar + Products Grid / List */}
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          <CategoryFiltersSidebar
            filters={filters}
            inStockCount={inStockCount}
            outOfStockCount={outOfStockCount}
            subCategoryOptions={subCategoryOptions}
            subCategorySectionTitle={subCategorySectionTitle}
            onUpdateFilters={handleUpdateFilters}
            onResetFilters={handleResetFilters}
            mobileOpen={mobileFiltersOpen}
            onCloseMobile={() => setMobileFiltersOpen(false)}
            desktopVisible={desktopFiltersVisible}
          />

          <div className="flex-1 min-w-0 w-full">
            {initialProducts.length > 0 ? (
              <InfiniteProductGrid
                initialProducts={initialProducts}
                totalCount={totalProducts}
                limit={limit}
                viewMode={level}
                containerRef={containerRef}
                searchParams={infiniteSearchParams}
                compareMode={compareMode}
                comparedIds={comparedIds}
                onToggleCompare={handleToggleCompareProduct}
              />
            ) : (
              <div className="rounded-2xl bg-white border border-[#E7E0D8] py-16 px-6 text-center flex flex-col items-center">
                <div className="w-16 h-16 rounded-2xl bg-[#FAF6F2] border border-[#E7E0D8] flex items-center justify-center mb-4">
                  <PackageOpen className="w-8 h-8 text-[#B87333]" />
                </div>
                <h2 className="text-lg font-extrabold text-[#5C4033] mb-1.5">
                  لا توجد أصناف مطابقة للفلاتر المختارة
                </h2>
                <p className="text-sm text-[#5C4033]/70 mb-6 max-w-md">
                  جرّب تخفيف معايير السعر أو التوفر أو مسح الفلاتر لاستعراض جميع الأصناف المتوفرة.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  {activeFilterCount > 0 && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="rounded-full bg-[#5C4033] hover:bg-[#B87333] text-white px-6 py-2.5 text-sm font-bold transition-colors cursor-pointer"
                    >
                      مسح جميع الفلاتر
                    </button>
                  )}
                  <Link
                    href="/collections"
                    className="rounded-full bg-[#FAF6F2] border border-[#E7E0D8] hover:border-[#B87333] text-[#5C4033] px-6 py-2.5 text-sm font-bold transition-colors"
                  >
                    استعراض جميع الأقسام
                  </Link>
                </div>
              </div>
            )}

            {/* 6. Expandable Category Info Box */}
            <section
              aria-label="معلومات القسم والتوصيل"
              className="mt-10 rounded-2xl bg-[#FAF6F2] border border-[#E7E0D8] p-5 sm:p-6"
            >
              <h2 className="text-base font-extrabold text-[#5C4033] mb-2">
                عن قسم {categoryTitle} في متجر النور
              </h2>
              <p
                className={`text-xs sm:text-sm text-[#5C4033]/80 leading-relaxed ${
                  infoExpanded ? "" : "line-clamp-2"
                }`}
              >
                يوفّر متجر النور في عنجر تشكيلة واسعة ومحدّثة باستمرار ضمن قسم{" "}
                {categoryTitle} بأسعار مفرق واضحة ومنافسة بالدولار الأمريكي. جميع
                الأصناف تخضع لمراجعة دورية للتوفر في المخزون، مع خيار التوصيل
                السريع إلى كافة المناطق اللبنانية والدفع عند الاستلام، أو الاستلام
                المباشر من معرضنا في عنجر. يمكنك استخدام فلاتر التوفر والسعر أو وضع
                المقارنة لاختيار الأنسب لمنزلك بكل سهولة.
              </p>
              <button
                type="button"
                onClick={() => setInfoExpanded((prev) => !prev)}
                className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#B87333] hover:text-[#5C4033] transition-colors cursor-pointer"
              >
                <span>{infoExpanded ? "عرض أقل" : "اقرأ المزيد"}</span>
                {infoExpanded ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </section>
          </div>
        </div>
      </div>

      {/* Floating View Density HUD */}
      <ViewDensityHud visible={hudVisible} level={level} label={hudLabel} />

      {/* Floating Compare Tray & Visual Compare Modal */}
      <CompareTray
        items={comparedProducts}
        onRemove={handleRemoveCompared}
        onClear={handleClearCompared}
        onOpenModal={() => setCompareModalOpen(true)}
      />

      {compareModalOpen && (
        <CategoryCompareModal
          open={compareModalOpen}
          items={comparedProducts}
          onClose={() => setCompareModalOpen(false)}
          onRemoveItem={handleRemoveCompared}
          onClearAll={handleClearCompared}
        />
      )}
    </div>
  );
}
