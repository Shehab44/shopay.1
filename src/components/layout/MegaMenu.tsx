"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, Layers, Package } from "lucide-react";
import ProductImage from "@/components/ui/ProductImage";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import type { StorefrontCategoryTreeNode } from "@/lib/storefront-stock";

interface MegaMenuProps {
  isOpen: boolean;
  isScrolled: boolean;
  categories: StorefrontCategoryTreeNode[];
  onClose: () => void;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}

export default function MegaMenu({
  isOpen,
  isScrolled,
  categories,
  onClose,
  onMouseEnter,
  onMouseLeave,
}: MegaMenuProps) {
  const [activeCategoryId, setActiveCategoryId] = useState<number | null>(
    categories[0]?.id ?? null
  );
  const [isCrossfading, setIsCrossfading] = useState(false);

  const hoverIntentTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fadeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (hoverIntentTimerRef.current) clearTimeout(hoverIntentTimerRef.current);
      if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
    };
  }, []);

  const activeCategory =
    categories.find((cat) => cat.id === activeCategoryId) ?? categories[0] ?? null;

  const activateCategory = (nextId: number, immediate = false) => {
    if (hoverIntentTimerRef.current) {
      clearTimeout(hoverIntentTimerRef.current);
      hoverIntentTimerRef.current = null;
    }

    if (nextId === activeCategory?.id) return;

    const commitSwitch = () => {
      setIsCrossfading(true);
      if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
      setActiveCategoryId(nextId);
      fadeTimerRef.current = setTimeout(() => {
        setIsCrossfading(false);
      }, 25);
    };

    if (immediate) {
      commitSwitch();
    } else {
      hoverIntentTimerRef.current = setTimeout(commitSwitch, 60);
    }
  };

  if (categories.length === 0) return null;

  const subcategories = activeCategory?.children.slice(0, 8) ?? [];
  const hasSubcategories = subcategories.length > 0;
  const fallbackProducts = !hasSubcategories
    ? (activeCategory?.featuredProducts.slice(0, 8) ?? [])
    : [];

  return (
    <div
      role="region"
      aria-label="قائمة الأقسام التفاعلية"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={`hidden lg:block absolute inset-x-0 z-40 transition-[transform,opacity] duration-[220ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
        isScrolled ? "top-full" : "top-[calc(100%+44px)]"
      } ${
        isOpen
          ? "opacity-100 translate-y-0 pointer-events-auto"
          : "opacity-0 -translate-y-1.5 pointer-events-none"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4">
        <div className="bg-white rounded-b-2xl border border-t-0 border-[#E7E0D8] shadow-xl shadow-[#5C4033]/10 overflow-hidden flex">
          {/* Right Column (Master): Parent Categories */}
          <div className="w-[265px] shrink-0 bg-[#FAF6F2]/70 border-l border-[#E7E0D8] max-h-[440px] flex flex-col">
            <ul
              role="menu"
              aria-label="الأقسام الرئيسية"
              className="flex-1 overflow-y-auto py-3 space-y-0.5"
            >
              {categories.map((cat) => {
                const isActive = activeCategory?.id === cat.id;
                return (
                  <li key={cat.id} role="none">
                    <Link
                      role="menuitem"
                      href={`/category/${cat.codePrefix}`}
                      onMouseEnter={() => activateCategory(cat.id, false)}
                      onFocus={() => activateCategory(cat.id, true)}
                      onClick={() => {
                        activateCategory(cat.id, true);
                        onClose();
                      }}
                      className={`group flex items-center justify-between gap-2 px-4 py-2.5 text-sm transition-colors duration-150 border-r-[3px] ${
                        isActive
                          ? "bg-white text-[#5C4033] font-bold border-[#B87333]"
                          : "text-[#5C4033]/85 font-medium border-transparent hover:bg-white/60 hover:text-[#5C4033]"
                      }`}
                    >
                      <span className="truncate">{cat.nameAr}</span>
                      <ChevronLeft
                        className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
                          isActive
                            ? "text-[#B87333] -translate-x-0.5"
                            : "text-[#5C4033]/40 group-hover:text-[#5C4033]/70"
                        }`}
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="p-3 border-t border-[#E7E0D8]/80 bg-[#FAF6F2]">
              <Link
                href="/category/all"
                onClick={onClose}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-white border border-[#E7E0D8] hover:border-[#B87333] text-xs font-bold text-[#5C4033] hover:text-[#B87333] transition-colors duration-150"
              >
                <span>استعراض جميع الأقسام</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Left Column (Detail): Subcategories OR Smart Product Fallback */}
          {activeCategory && (
            <div
              className={`flex-1 p-6 bg-white max-h-[440px] overflow-y-auto transition-opacity duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                isCrossfading ? "opacity-40" : "opacity-100"
              }`}
            >
              {/* Detail Header */}
              <div className="flex items-center justify-between gap-4 pb-4 mb-5 border-b border-[#E7E0D8]/80">
                <div className="flex items-center gap-2.5 min-w-0">
                  <h3 className="text-lg font-bold text-[#5C4033] truncate">
                    {activeCategory.nameAr}
                  </h3>
                  {activeCategory.productCount > 0 && (
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F3EFEA] text-[#5C4033] tabular-nums shrink-0">
                      {activeCategory.productCount.toLocaleString("en-US")} صنف
                    </span>
                  )}
                </div>

                <Link
                  href={`/category/${activeCategory.codePrefix}`}
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B87333] hover:text-[#9A5F28] transition-colors shrink-0"
                >
                  <span>عرض جميع أصناف {activeCategory.nameAr}</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </Link>
              </div>

              {/* Detail Grid: Subcategories if present, else Smart Fallback Products, else Explore Card */}
              {hasSubcategories ? (
                <div className="grid grid-cols-4 gap-4">
                  {subcategories.map((sub) => {
                    const thumb = sub.imageUrl || sub.previewImageUrl;
                    return (
                      <Link
                        key={sub.id}
                        href={`/category/${sub.codePrefix}`}
                        onClick={onClose}
                        className="group block focus:outline-none"
                      >
                        <div className="relative aspect-[16/10] rounded-xl bg-[#FAF6F2] border border-[#E7E0D8]/70 group-hover:border-[#B87333]/60 overflow-hidden transition-colors duration-150">
                          <ProductImage
                            databaseImageUrl={thumb}
                            alt={sub.nameAr}
                            fill
                            sizes="(min-width: 1280px) 220px, 180px"
                            className="object-cover transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03] motion-reduce:transform-none"
                            fallbackIcon={
                              <Layers className="w-6 h-6 text-[#5C4033]/35" />
                            }
                          />
                        </div>
                        <p className="mt-2 text-xs font-semibold text-[#5C4033] group-hover:text-[#B87333] line-clamp-1 transition-colors">
                          {sub.nameAr}
                        </p>
                      </Link>
                    );
                  })}
                </div>
              ) : fallbackProducts.length > 0 ? (
                <div className="grid grid-cols-4 gap-4">
                  {fallbackProducts.map((product) => (
                    <Link
                      key={product.id}
                      href={`/product/${product.matCode}`}
                      onClick={onClose}
                      className="group block focus:outline-none"
                    >
                      <div className="relative aspect-[16/10] rounded-xl bg-[#FAF6F2] border border-[#E7E0D8]/70 group-hover:border-[#B87333]/60 overflow-hidden transition-colors duration-150">
                        <ProductImage
                          matCode={product.matCode}
                          databaseImageUrl={product.mainImageUrl}
                          alt={product.nameAr}
                          fill
                          sizes="(min-width: 1280px) 220px, 180px"
                          className="object-contain p-2 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04] motion-reduce:transform-none"
                          fallbackIcon={
                            <Package className="w-6 h-6 text-[#5C4033]/35" />
                          }
                        />
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[#5C4033] group-hover:text-[#B87333] line-clamp-1 transition-colors min-w-0">
                          {product.nameAr}
                        </p>
                        <span className="text-xs font-extrabold text-[#B87333] tabular-nums shrink-0">
                          {CURRENCY_SYMBOL}
                          {product.price}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl bg-[#FAF6F2] border border-[#E7E0D8] p-8 flex items-center justify-between gap-6">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="relative w-20 h-20 rounded-2xl bg-white border border-[#E7E0D8] overflow-hidden shrink-0">
                      <ProductImage
                        databaseImageUrl={
                          activeCategory.bannerImageUrl ||
                          activeCategory.imageUrl ||
                          activeCategory.previewImageUrl
                        }
                        alt={activeCategory.nameAr}
                        fill
                        sizes="80px"
                        className="object-cover"
                        fallbackIcon={
                          <Layers className="w-7 h-7 text-[#5C4033]/40" />
                        }
                      />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-base font-bold text-[#5C4033]">
                        استكشف قسم {activeCategory.nameAr}
                      </h4>
                      <p className="text-xs text-[#57534E] mt-1">
                        {activeCategory.productCount > 0
                          ? `يتوفر حالياً ${activeCategory.productCount.toLocaleString("en-US")} صنف في هذا القسم بتشكيلة متجددة.`
                          : "تصفّح أحدث المنتجات والتشكيلات المضافة إلى هذا القسم."}
                      </p>
                    </div>
                  </div>

                  <Link
                    href={`/category/${activeCategory.codePrefix}`}
                    onClick={onClose}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#5C4033] hover:bg-[#4A3328] text-white text-xs font-bold transition-colors shrink-0"
                  >
                    <span>تصفّح القسم</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
