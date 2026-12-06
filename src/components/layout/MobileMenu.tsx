"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  Menu,
  X,
  User,
  Heart,
  Truck,
  Home,
  Sparkles,
  Tag,
  MapPin,
  Info,
  Layers,
  ChevronLeft,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import { SocialLinks } from "./SocialIcons";
import { useStoreSettings } from "@/components/providers/StoreSettingsProvider";

export interface NavCategoryItem {
  id: number;
  codePrefix: string;
  nameAr: string;
  imageUrl?: string | null;
  previewImageUrl?: string | null;
}

const emptySubscribe = () => () => {};

export default function MobileMenu({
  categories,
  hasOffers = false,
}: {
  categories: NavCategoryItem[];
  hasOffers?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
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

  const drawerContent = (
    <div className="lg:hidden" dir="rtl">
      {/* Darkened Backdrop */}
      <div
        onClick={() => setIsOpen(false)}
        aria-hidden="true"
        className={`fixed inset-0 z-[90] bg-black/50 transition-opacity duration-200 ${
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      />

      {/* Full-Height Mobile Drawer */}
      <aside
        role="dialog"
        aria-modal={isOpen}
        aria-label="قائمة التنقل"
        className={`fixed inset-y-0 right-0 z-[100] w-[82%] max-w-[320px] h-dvh bg-white overflow-y-auto shadow-2xl transform transition-transform duration-300 ease-out flex flex-col ${
          isOpen ? "translate-x-0" : "translate-x-full pointer-events-none"
        }`}
      >
        {/* Drawer Header */}
        <div className="sticky top-0 z-10 bg-white px-4 py-3.5 flex items-center justify-between border-b border-stone-100">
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
            className="p-2 rounded-full text-[#1C1917] hover:bg-[#F7F3EF] hover:text-[#5C4033] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Primary Quick Links */}
        <div className="p-4 flex flex-col gap-1">
          <Link
            onClick={() => setIsOpen(false)}
            href="/"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-[#1C1917] hover:bg-[#F7F3EF] hover:text-[#5C4033] font-bold text-sm transition-colors"
          >
            <Home className="w-4 h-4 text-[#5C4033]" />
            <span>الرئيسية</span>
          </Link>
          <Link
            onClick={() => setIsOpen(false)}
            href="/category/all?sort=newest"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-[#1C1917] hover:bg-[#F7F3EF] hover:text-[#5C4033] font-bold text-sm transition-colors"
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

        {/* Categories List */}
        <div className="px-4 py-2 border-t border-stone-100">
          <div className="flex items-center justify-between px-2 py-2">
            <span className="text-xs font-extrabold text-stone-400 tracking-wide">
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
              return (
                <Link
                  key={cat.id}
                  onClick={() => setIsOpen(false)}
                  href={`/category/${cat.codePrefix}`}
                  className="flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-[#1C1917] hover:bg-[#F7F3EF] hover:text-[#5C4033] transition-colors"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-full bg-[#F7F3EF] border border-stone-200/80 overflow-hidden flex items-center justify-center shrink-0">
                      {thumb ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={thumb}
                          alt={cat.nameAr}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <Layers className="w-3.5 h-3.5 text-[#5C4033]/70" />
                      )}
                    </span>
                    <span className="text-sm font-semibold truncate">{cat.nameAr}</span>
                  </span>
                  <ChevronLeft className="w-4 h-4 text-stone-300 shrink-0" />
                </Link>
              );
            })}
          </div>
        </div>

        {/* Account & Store Pages */}
        <div className="mt-auto p-4 border-t border-stone-100 bg-[#FAF7F2]/60 flex flex-col gap-1">
          <Link
            onClick={() => setIsOpen(false)}
            href="/account"
            className="flex items-center gap-3 px-3 py-2 rounded-xl text-[#1C1917] hover:bg-white hover:text-[#5C4033] text-sm font-semibold transition-colors"
          >
            <User className="w-4 h-4 text-[#5C4033]" />
            <span>حسابي</span>
          </Link>
          <Link
            onClick={() => setIsOpen(false)}
            href="/account/wishlist"
            className="flex items-center gap-3 px-3 py-2 rounded-xl text-[#1C1917] hover:bg-white hover:text-[#5C4033] text-sm font-semibold transition-colors"
          >
            <Heart className="w-4 h-4 text-[#5C4033]" />
            <span>المفضلة</span>
          </Link>
          <Link
            onClick={() => setIsOpen(false)}
            href="/track-order"
            className="flex items-center gap-3 px-3 py-2 rounded-xl text-[#1C1917] hover:bg-white hover:text-[#5C4033] text-sm font-semibold transition-colors"
          >
            <Truck className="w-4 h-4 text-[#5C4033]" />
            <span>تتبع طلبك</span>
          </Link>
          <Link
            onClick={() => setIsOpen(false)}
            href="/about"
            className="flex items-center gap-3 px-3 py-2 rounded-xl text-[#1C1917] hover:bg-white hover:text-[#5C4033] text-sm font-semibold transition-colors"
          >
            <Info className="w-4 h-4 text-[#5C4033]" />
            <span>من نحن</span>
          </Link>
          <Link
            onClick={() => setIsOpen(false)}
            href="/contact"
            className="flex items-center gap-3 px-3 py-2 rounded-xl text-[#1C1917] hover:bg-white hover:text-[#5C4033] text-sm font-semibold transition-colors"
          >
            <MapPin className="w-4 h-4 text-[#B87333]" />
            <span>تواصل معنا وموقع المتجر</span>
          </Link>

          <div className="pt-3 mt-2 border-t border-stone-200/70 px-2">
            <span className="block text-[11px] font-bold text-stone-400 mb-2.5">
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
        className="lg:hidden inline-flex items-center justify-center p-2 -mr-1.5 rounded-full text-[#1C1917] hover:bg-[#F7F3EF] hover:text-[#5C4033] transition-colors cursor-pointer"
        aria-label="فتح القائمة"
        aria-expanded={isOpen}
      >
        <Menu className="w-6 h-6" />
      </button>

      {isClient ? createPortal(drawerContent, document.body) : null}
    </>
  );
}
