"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  Menu,
  X,
  User,
  Truck,
  Home,
  Sparkles,
  Tag,
  MapPin,
  Info,
  Layers,
  ChevronLeft,
  ChevronDown,
  Flame,
  BadgeDollarSign,
  HelpCircle,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import ProductImage from "@/components/ui/ProductImage";
import { SocialLinks } from "./SocialIcons";
import { useStoreSettings } from "@/components/providers/StoreSettingsProvider";
import type { StorefrontCategoryTreeNode } from "@/lib/storefront-stock";

export interface NavCategoryItem {
  id: number;
  codePrefix: string;
  nameAr: string;
  imageUrl?: string | null;
  previewImageUrl?: string | null;
  children?: NavCategoryItem[];
}

const emptySubscribe = () => () => {};

export default function MobileMenu({
  categories,
  hasOffers = false,
}: {
  categories: StorefrontCategoryTreeNode[] | NavCategoryItem[];
  hasOffers?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [expandedCategoryIds, setExpandedCategoryIds] = useState<number[]>([]);
  const settings = useStoreSettings();
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const toggleCategoryExpand = (catId: number) => {
    setExpandedCategoryIds((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const drawerContent = (
    <div className="lg:hidden" dir="rtl">
      {/* Darkened Backdrop */}
      <div
        onClick={() => setIsOpen(false)}
        aria-hidden="true"
        className={`fixed inset-0 z-[90] bg-black/50 transition-opacity duration-[220ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
          isOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
      />

      {/* Full-Height Mobile Drawer */}
      <aside
        role="dialog"
        aria-modal={isOpen}
        aria-label="قائمة التنقل"
        className={`fixed inset-y-0 right-0 z-[100] w-[84%] max-w-[330px] h-dvh bg-white overflow-y-auto shadow-2xl transform transition-transform duration-[260ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none flex flex-col ${
          isOpen ? "translate-x-0" : "translate-x-full pointer-events-none"
        }`}
      >
        {/* Drawer Header */}
        <div className="sticky top-0 z-10 bg-white px-4 py-3.5 flex items-center justify-between border-b border-[#E7E0D8]">
          <Link
            onClick={() => setIsOpen(false)}
            href="/"
            className="inline-flex items-center"
            aria-label="ALNOOR STORE"
          >
            <BrandLogo size="sm" theme="light" />
          </Link>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="إغلاق القائمة"
            className="p-2 rounded-full text-[#5C4033] hover:bg-[#FAF6F2] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Primary Quick Links */}
        <div className="p-4 flex flex-col gap-1">
          <Link
            onClick={() => setIsOpen(false)}
            href="/"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-[#5C4033] hover:bg-[#FAF6F2] font-bold text-sm transition-colors"
          >
            <Home className="w-4 h-4 text-[#5C4033]" />
            <span>الرئيسية</span>
          </Link>

          <Link
            onClick={() => setIsOpen(false)}
            href="/category/all?sort=popular"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-[#5C4033] hover:bg-[#FAF6F2] font-bold text-sm transition-colors"
          >
            <Flame className="w-4 h-4 text-[#B87333]" />
            <span>الأكثر مبيعاً</span>
          </Link>

          <Link
            onClick={() => setIsOpen(false)}
            href="/category/all?maxPrice=10"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-[#B87333] bg-[#FAF6F2] hover:bg-[#F3EFEA] font-bold text-sm transition-colors"
          >
            <BadgeDollarSign className="w-4 h-4 text-[#B87333]" />
            <span>أقل من $10</span>
          </Link>

          <Link
            onClick={() => setIsOpen(false)}
            href="/category/all?sort=newest"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-[#5C4033] hover:bg-[#FAF6F2] font-bold text-sm transition-colors"
          >
            <Sparkles className="w-4 h-4 text-[#5C4033]" />
            <span>وصل حديثاً</span>
          </Link>

          {hasOffers && (
            <Link
              onClick={() => setIsOpen(false)}
              href="/category/all?offers=1"
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-[#B87333] bg-[#B87333]/8 hover:bg-[#B87333]/15 font-extrabold text-sm transition-colors"
            >
              <Tag className="w-4 h-4 text-[#B87333]" />
              <span>العروض</span>
            </Link>
          )}
        </div>

        {/* Hierarchical Categories Tree (Parent -> Collapsible Children) */}
        <div className="px-4 py-2 border-t border-[#E7E0D8]">
          <div className="flex items-center justify-between px-2 py-2">
            <span className="text-xs font-extrabold text-[#57534E] tracking-wide">
              جميع الأقسام
            </span>
            <Link
              onClick={() => setIsOpen(false)}
              href="/category/all"
              className="text-xs font-bold text-[#B87333] hover:underline"
            >
              عرض الكل
            </Link>
          </div>

          <div className="flex flex-col gap-1 pb-2">
            {categories.map((cat) => {
              const thumb = cat.imageUrl || cat.previewImageUrl;
              const children = cat.children ?? [];
              const hasChildren = children.length > 0;
              const isExpanded = expandedCategoryIds.includes(cat.id);

              return (
                <div key={cat.id} className="rounded-xl overflow-hidden">
                  <div className="flex items-center justify-between gap-1 px-2 py-1.5 rounded-xl hover:bg-[#FAF6F2] transition-colors">
                    <Link
                      onClick={() => setIsOpen(false)}
                      href={`/category/${cat.codePrefix}`}
                      className="flex items-center gap-2.5 min-w-0 flex-1 py-0.5 text-[#5C4033]"
                    >
                      <span className="relative w-8 h-8 rounded-full bg-[#F3EFEA] border border-[#E7E0D8] overflow-hidden flex items-center justify-center shrink-0">
                        <ProductImage
                          databaseImageUrl={thumb}
                          alt={cat.nameAr}
                          fill
                          sizes="32px"
                          className="object-cover"
                          fallbackIcon={
                            <Layers className="w-3.5 h-3.5 text-[#5C4033]/65" />
                          }
                        />
                      </span>
                      <span className="text-sm font-semibold truncate">
                        {cat.nameAr}
                      </span>
                    </Link>

                    {hasChildren ? (
                      <button
                        type="button"
                        onClick={() => toggleCategoryExpand(cat.id)}
                        aria-expanded={isExpanded}
                        aria-label={`عرض أقسام ${cat.nameAr} الفرعية`}
                        className="p-2 rounded-lg text-[#5C4033] hover:bg-[#F3EFEA] transition-colors cursor-pointer shrink-0"
                      >
                        <ChevronDown
                          className={`w-4 h-4 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                            isExpanded ? "rotate-180 text-[#B87333]" : ""
                          }`}
                        />
                      </button>
                    ) : (
                      <Link
                        onClick={() => setIsOpen(false)}
                        href={`/category/${cat.codePrefix}`}
                        aria-label={cat.nameAr}
                        className="p-1.5 text-[#5C4033]/40 shrink-0"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </Link>
                    )}
                  </div>

                  {hasChildren && isExpanded && (
                    <div className="mr-6 pr-3 border-r border-[#E7E0D8] mt-0.5 mb-1.5 space-y-0.5">
                      {children.map((child) => (
                        <Link
                          key={child.id}
                          onClick={() => setIsOpen(false)}
                          href={`/category/${child.codePrefix}`}
                          className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-semibold text-[#5C4033]/90 hover:bg-[#FAF6F2] hover:text-[#B87333] transition-colors"
                        >
                          <span className="truncate">{child.nameAr}</span>
                          <ChevronLeft className="w-3.5 h-3.5 text-[#5C4033]/35 shrink-0" />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Account & Store Pages (wishlist intentionally excluded per Task 8) */}
        <div className="mt-auto p-4 border-t border-[#E7E0D8] bg-[#FAF6F2]/70 flex flex-col gap-1">
          <Link
            onClick={() => setIsOpen(false)}
            href="/account"
            className="flex items-center gap-3 px-3 py-2 rounded-xl text-[#5C4033] hover:bg-white text-sm font-semibold transition-colors"
          >
            <User className="w-4 h-4 text-[#5C4033]" />
            <span>حسابي</span>
          </Link>
          <Link
            onClick={() => setIsOpen(false)}
            href="/track-order"
            className="flex items-center gap-3 px-3 py-2 rounded-xl text-[#5C4033] hover:bg-white text-sm font-semibold transition-colors"
          >
            <Truck className="w-4 h-4 text-[#5C4033]" />
            <span>تتبع طلبك</span>
          </Link>
          <Link
            onClick={() => setIsOpen(false)}
            href="/about"
            className="flex items-center gap-3 px-3 py-2 rounded-xl text-[#5C4033] hover:bg-white text-sm font-semibold transition-colors"
          >
            <Info className="w-4 h-4 text-[#5C4033]" />
            <span>من نحن</span>
          </Link>
          <Link
            onClick={() => setIsOpen(false)}
            href="/contact"
            className="flex items-center gap-3 px-3 py-2 rounded-xl text-[#5C4033] hover:bg-white text-sm font-semibold transition-colors"
          >
            <MapPin className="w-4 h-4 text-[#B87333]" />
            <span>تواصل معنا وموقع المعرض</span>
          </Link>
          <Link
            onClick={() => setIsOpen(false)}
            href="/faq"
            className="flex items-center gap-3 px-3 py-2 rounded-xl text-[#5C4033] hover:bg-white text-sm font-semibold transition-colors"
          >
            <HelpCircle className="w-4 h-4 text-[#5C4033]" />
            <span>الأسئلة الشائعة</span>
          </Link>

          <div className="pt-3 mt-2 border-t border-[#E7E0D8] px-2">
            <span className="block text-[11px] font-bold text-[#57534E] mb-2.5">
              تابعنا وتواصل معنا
            </span>
            <SocialLinks
              variant="mobile"
              whatsappNumber={settings.whatsappNumber}
              instagramUrl={settings.instagramUrl}
              tiktokUrl={settings.tiktokUrl}
              facebookUrl={settings.facebookUrl}
            />
          </div>
        </div>
      </aside>
    </div>
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="lg:hidden inline-flex items-center justify-center p-2 -mr-1.5 rounded-full text-[#5C4033] hover:bg-[#FAF6F2] transition-colors cursor-pointer"
        aria-label="فتح القائمة"
        aria-expanded={isOpen}
      >
        <Menu className="w-6 h-6" />
      </button>

      {isClient ? createPortal(drawerContent, document.body) : null}
    </>
  );
}
