"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MapPin, Menu, User, X } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import CartIcon from "./CartIcon";
import MobileMenu from "./MobileMenu";
import Navbar from "./Navbar";
import MegaMenu from "./MegaMenu";
import SearchBar from "./SearchBar";
import { SocialLinks } from "./SocialIcons";
import type { StorefrontCategoryTreeNode } from "@/lib/storefront-stock";
import type { PublicStoreSettings } from "@/lib/store-settings";

interface HeaderClientProps {
  categories: StorefrontCategoryTreeNode[];
  hasOffers: boolean;
  announcementBadge: string;
  announcementRest: string;
  settings?: PublicStoreSettings;
}

export default function HeaderClient({
  categories,
  hasOffers,
  announcementBadge,
  announcementRest,
  settings,
}: HeaderClientProps) {
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);

  const isScrolledRef = useRef(false);
  const openedByHoverRef = useRef(false);
  const headerRef = useRef<HTMLElement>(null);
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearHoverTimers = useCallback(() => {
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const closeMegaMenu = useCallback(() => {
    clearHoverTimers();
    openedByHoverRef.current = false;
    setMegaMenuOpen(false);
  }, [clearHoverTimers]);

  // Hysteresis Scroll-Linked Collapsing Header (collapse > 120px, expand < 40px)
  useEffect(() => {
    const syncScroll = () => {
      const y = window.scrollY;
      if (!isScrolledRef.current && y > 120) {
        isScrolledRef.current = true;
        setIsScrolled(true);
        if (openedByHoverRef.current) {
          openedByHoverRef.current = false;
          setMegaMenuOpen(false);
        }
      } else if (isScrolledRef.current && y < 40) {
        isScrolledRef.current = false;
        setIsScrolled(false);
      }
    };

    syncScroll();
    window.addEventListener("scroll", syncScroll, { passive: true });
    return () => window.removeEventListener("scroll", syncScroll);
  }, []);

  // Close Mega-Menu on Escape or outside click
  useEffect(() => {
    if (!megaMenuOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeMegaMenu();
      }
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        closeMegaMenu();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleMouseDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleMouseDown);
    };
  }, [megaMenuOpen, closeMegaMenu]);

  // Close Mega-Menu when pathname changes
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    if (megaMenuOpen) {
      setMegaMenuOpen(false);
    }
  }

  useEffect(() => {
    return () => clearHoverTimers();
  }, [clearHoverTimers]);

  const handleTriggerEnter = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (megaMenuOpen) return;
    openTimerRef.current = setTimeout(() => {
      openedByHoverRef.current = true;
      setMegaMenuOpen(true);
    }, 60);
  };

  const handleMenuMouseEnter = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const handleMenuMouseLeave = () => {
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    closeTimerRef.current = setTimeout(() => {
      openedByHoverRef.current = false;
      setMegaMenuOpen(false);
    }, 150);
  };

  const handleToggleClick = () => {
    clearHoverTimers();
    openedByHoverRef.current = false;
    setMegaMenuOpen((prev) => !prev);
  };

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-50 w-full h-[156px] lg:h-[152px] pointer-events-none"
    >
      {/* GPU-Only Sliding Stack: slides up 36px (h-9) on collapse without reflowing page */}
      <div
        className={`w-full transition-transform duration-[220ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
          isScrolled ? "-translate-y-9" : "translate-y-0"
        }`}
      >
        {/* 1. Top Announcement Bar (36px / h-9) */}
        <div
          aria-hidden={isScrolled}
          className={`w-full h-9 bg-[#5C4033] text-white text-xs transition-opacity duration-[220ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
            isScrolled
              ? "opacity-0 pointer-events-none"
              : "opacity-100 pointer-events-auto"
          }`}
        >
          <div className="max-w-7xl mx-auto px-4 h-full flex items-center justify-between gap-3">
            {/* Spacer on desktop to balance left social icons so announcement sits cleanly centered/right */}
            <div className="hidden lg:block w-24 shrink-0" aria-hidden="true" />

            <div className="flex items-center justify-center gap-2 min-w-0 flex-1 sm:flex-initial">
              <span className="bg-white text-[#5C4033] rounded-full px-3 py-0.5 text-[11px] font-bold shrink-0 leading-tight">
                {announcementBadge}
              </span>
              {announcementRest && (
                <p className="truncate text-[11px] sm:text-xs font-medium text-white/95">
                  {announcementRest}
                </p>
              )}
            </div>

            <SocialLinks
              variant="announcement"
              whatsappNumber={settings?.whatsappNumber}
              instagramUrl={settings?.instagramUrl}
              tiktokUrl={settings?.tiktokUrl}
              facebookUrl={settings?.facebookUrl}
              className="hidden sm:flex shrink-0"
            />
          </div>
        </div>

        {/* 2. Main Header + Collapsible Nav Row + Dual-Column Mega-Menu Anchor */}
        <div className="relative w-full">
          {/* Primary Bar (z-50 so SearchBar dropdown floats above Mega-Menu z-40 & Nav Row z-30) */}
          <div
            className={`relative z-50 pointer-events-auto w-full bg-white border-b border-[#E7E0D8]/80 transition-shadow duration-[220ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
              isScrolled ? "shadow-sm shadow-[#5C4033]/8" : "shadow-none"
            }`}
          >
            <div className="max-w-7xl mx-auto px-4">
              <div
                className={`flex items-center justify-between gap-4 ${
                  isScrolled ? "h-[60px]" : "h-16 lg:h-[72px]"
                }`}
              >
                {/* Right (RTL Start): Mobile Drawer Trigger + Desktop Collapsed ☰ Button + Logo */}
                <div className="flex items-center shrink-0 min-w-0">
                  <div className="lg:hidden ml-2">
                    <MobileMenu categories={categories} hasOffers={hasOffers} />
                  </div>

                  {/* Desktop ☰ Toggle Button — appears smoothly ONLY when collapsed */}
                  <button
                    type="button"
                    onClick={handleToggleClick}
                    aria-label={megaMenuOpen ? "إغلاق قائمة الأقسام" : "فتح قائمة الأقسام"}
                    aria-expanded={megaMenuOpen}
                    aria-hidden={!isScrolled}
                    tabIndex={isScrolled ? 0 : -1}
                    className={`hidden lg:inline-flex items-center justify-center rounded-full border border-[#E7E0D8] text-[#5C4033] hover:bg-[#FAF6F2] hover:border-[#B87333]/60 transition-[transform,opacity] duration-[220ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none cursor-pointer ${
                      isScrolled
                        ? "w-9 h-9 ml-2.5 opacity-100 scale-100 pointer-events-auto"
                        : "w-0 h-9 ml-0 border-0 opacity-0 scale-90 pointer-events-none overflow-hidden"
                    }`}
                  >
                    {megaMenuOpen ? (
                      <X className="w-4 h-4 text-[#B87333]" />
                    ) : (
                      <Menu className="w-4 h-4" />
                    )}
                  </button>

                  <Link
                    href="/"
                    onClick={closeMegaMenu}
                    className="inline-flex items-center shrink-0"
                    aria-label="ALNOOR STORE"
                  >
                    <BrandLogo size="md" theme="light" />
                  </Link>
                </div>

                {/* Center: Wide Pill Search Bar (Desktop) */}
                <div className="hidden lg:block flex-1 max-w-xl">
                  <SearchBar />
                </div>

                {/* Left (RTL End): Store Location + Account + Cart (gap 16-20px) */}
                <div className="flex items-center gap-4 sm:gap-5 shrink-0">
                  <Link
                    href="/contact"
                    onClick={closeMegaMenu}
                    className="hidden md:inline-flex items-center gap-1.5 text-sm font-medium text-[#5C4033] hover:text-[#B87333] transition-colors duration-150"
                  >
                    <MapPin className="w-[18px] h-[18px] shrink-0" />
                    <span>موقع المعرض</span>
                  </Link>

                  <Link
                    href="/account"
                    onClick={closeMegaMenu}
                    aria-label="حسابي"
                    title="حسابي"
                    className="inline-flex items-center justify-center p-1.5 rounded-full text-[#5C4033] hover:text-[#B87333] hover:bg-[#FAF6F2] transition-colors duration-150"
                  >
                    <User className="w-5 h-5" />
                  </Link>

                  <CartIcon />
                </div>
              </div>

              {/* Mobile Pill Search Row */}
              <div className="lg:hidden h-14 flex items-center pb-2">
                <SearchBar />
              </div>
            </div>
          </div>

          {/* 3. Desktop Navigation Row (z-30, tucks behind Primary Bar z-50 when collapsed) */}
          <Navbar
            hasOffers={hasOffers}
            isCollapsed={isScrolled}
            megaMenuOpen={megaMenuOpen}
            onMegaMenuToggle={handleToggleClick}
            onMegaMenuTriggerEnter={handleTriggerEnter}
            onMegaMenuTriggerLeave={handleMenuMouseLeave}
            onNavigate={closeMegaMenu}
          />

          {/* 4. Interactive Dual-Column Mega-Menu (z-40, directly below Header/Nav) */}
          <MegaMenu
            isOpen={megaMenuOpen}
            isScrolled={isScrolled}
            categories={categories}
            onClose={closeMegaMenu}
            onMouseEnter={handleMenuMouseEnter}
            onMouseLeave={handleMenuMouseLeave}
          />
        </div>
      </div>
    </header>
  );
}
