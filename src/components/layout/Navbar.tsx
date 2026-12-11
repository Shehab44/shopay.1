"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";

interface NavbarProps {
  hasOffers?: boolean;
  isCollapsed?: boolean;
  megaMenuOpen: boolean;
  onMegaMenuToggle: () => void;
  onMegaMenuTriggerEnter: () => void;
  onMegaMenuTriggerLeave: () => void;
  onNavigate?: () => void;
}

export default function Navbar({
  hasOffers = false,
  isCollapsed = false,
  megaMenuOpen,
  onMegaMenuToggle,
  onMegaMenuTriggerEnter,
  onMegaMenuTriggerLeave,
  onNavigate,
}: NavbarProps) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="التنقل الرئيسي"
      aria-hidden={isCollapsed}
      className={`hidden lg:block absolute top-full inset-x-0 z-30 h-11 bg-white border-b border-[#E7E0D8] transition-[transform,opacity] duration-[220ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
        isCollapsed
          ? "-translate-y-full opacity-0 pointer-events-none"
          : "translate-y-0 opacity-100 pointer-events-auto"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 h-full">
        <div className="h-full flex items-center justify-center gap-7 text-sm font-semibold text-[#5C4033]">
          <Link
            href="/"
            tabIndex={isCollapsed ? -1 : 0}
            onClick={onNavigate}
            className={`transition-colors duration-150 hover:text-[#B87333] ${
              pathname === "/" ? "font-bold text-[#5C4033]" : ""
            }`}
          >
            الرئيسية
          </Link>

          <button
            type="button"
            tabIndex={isCollapsed ? -1 : 0}
            aria-expanded={megaMenuOpen}
            aria-haspopup="true"
            onClick={onMegaMenuToggle}
            onMouseEnter={onMegaMenuTriggerEnter}
            onMouseLeave={onMegaMenuTriggerLeave}
            className={`inline-flex items-center gap-1.5 h-full transition-colors duration-150 hover:text-[#B87333] cursor-pointer ${
              megaMenuOpen ? "text-[#B87333] font-bold" : "text-[#5C4033]"
            }`}
          >
            <span>جميع الأقسام</span>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                megaMenuOpen ? "rotate-180 text-[#B87333]" : "text-[#5C4033]/70"
              }`}
            />
          </button>

          <Link
            href="/category/all?sort=popular"
            tabIndex={isCollapsed ? -1 : 0}
            onClick={onNavigate}
            className="transition-colors duration-150 hover:text-[#B87333]"
          >
            الأكثر مبيعاً
          </Link>

          <Link
            href="/category/all?maxPrice=10"
            tabIndex={isCollapsed ? -1 : 0}
            onClick={onNavigate}
            className="text-[#B87333] hover:text-[#9A5F28] font-bold transition-colors duration-150"
          >
            أقل من $10
          </Link>

          <Link
            href="/category/all?sort=newest"
            tabIndex={isCollapsed ? -1 : 0}
            onClick={onNavigate}
            className="transition-colors duration-150 hover:text-[#B87333]"
          >
            وصل حديثاً
          </Link>

          {hasOffers && (
            <Link
              href="/category/all?offers=1"
              tabIndex={isCollapsed ? -1 : 0}
              onClick={onNavigate}
              className="inline-flex items-center gap-1.5 text-[#5C4033] hover:text-[#B87333] font-semibold transition-colors duration-150"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#B87333]" />
              <span>العروض</span>
            </Link>
          )}

          <Link
            href="/about"
            tabIndex={isCollapsed ? -1 : 0}
            onClick={onNavigate}
            className={`transition-colors duration-150 hover:text-[#B87333] ${
              pathname === "/about" ? "font-bold text-[#B87333]" : ""
            }`}
          >
            من نحن
          </Link>

          <Link
            href="/contact"
            tabIndex={isCollapsed ? -1 : 0}
            onClick={onNavigate}
            className={`transition-colors duration-150 hover:text-[#B87333] ${
              pathname === "/contact" ? "font-bold text-[#B87333]" : ""
            }`}
          >
            تواصل معنا
          </Link>

          <Link
            href="/faq"
            tabIndex={isCollapsed ? -1 : 0}
            onClick={onNavigate}
            className={`transition-colors duration-150 hover:text-[#B87333] ${
              pathname === "/faq" ? "font-bold text-[#B87333]" : ""
            }`}
          >
            الأسئلة الشائعة
          </Link>
        </div>
      </div>
    </nav>
  );
}
