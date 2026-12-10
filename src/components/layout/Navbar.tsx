"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Layers, ArrowLeft } from "lucide-react";
import ProductImage from "@/components/ui/ProductImage";
import type { NavCategoryItem } from "./MobileMenu";

export default function Navbar({
  categories,
  hasOffers = false,
}: {
  categories: NavCategoryItem[];
  hasOffers?: boolean;
}) {
  const pathname = usePathname();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <nav
      aria-label="التنقل الرئيسي"
      className="hidden lg:block relative z-50 w-full border-t border-stone-100/90 bg-white/80"
    >
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-center gap-8 h-11 text-[13.5px] font-semibold text-[#1C1917]">
          <Link
            href="/"
            className={`transition-colors hover:text-[#5C4033] ${
              pathname === "/" ? "text-[#5C4033] font-bold" : ""
            }`}
          >
            الرئيسية
          </Link>

          {/* Organized Pictured Categories Dropdown */}
          <div
            ref={dropdownRef}
            className="relative"
            onMouseEnter={() => setDropdownOpen(true)}
            onMouseLeave={() => setDropdownOpen(false)}
          >
            <button
              type="button"
              onClick={() => setDropdownOpen((prev) => !prev)}
              aria-expanded={dropdownOpen}
              className={`inline-flex items-center gap-1 py-2 transition-colors hover:text-[#5C4033] cursor-pointer ${
                dropdownOpen ? "text-[#5C4033] font-bold" : ""
              }`}
            >
              <span>جميع الأقسام</span>
              <ChevronDown
                className={`w-4 h-4 text-stone-400 transition-transform duration-200 ${
                  dropdownOpen ? "rotate-180 text-[#5C4033]" : ""
                }`}
              />
            </button>

            {dropdownOpen && (
              <div className="absolute top-full right-1/2 translate-x-1/2 pt-1.5 z-[100] w-[620px] max-w-[90vw]">
                <div className="bg-white rounded-2xl shadow-xl border border-stone-200/80 p-4">
                  <div className="grid grid-cols-3 gap-2">
                    {categories.map((cat) => {
                      const thumb = cat.imageUrl || cat.previewImageUrl;
                      return (
                        <Link
                          key={cat.id}
                          href={`/category/${cat.codePrefix}`}
                          onClick={() => setDropdownOpen(false)}
                          className="group flex items-center gap-2.5 p-2 rounded-xl hover:bg-[#F7F3EF] transition-colors"
                        >
                          <span className="relative w-9 h-9 rounded-full bg-[#F7F3EF] border border-stone-200/80 group-hover:border-[#B87333]/60 overflow-hidden flex items-center justify-center shrink-0 transition-colors">
                            {thumb ? (
                              <ProductImage
                                databaseImageUrl={thumb}
                                alt={cat.nameAr}
                                fill
                                sizes="36px"
                                className="object-cover"
                                fallbackIcon={
                                  <Layers className="w-4 h-4 text-[#5C4033]/70" />
                                }
                              />
                            ) : (
                              <Layers className="w-4 h-4 text-[#5C4033]/70" />
                            )}
                          </span>
                          <span className="text-xs font-bold text-[#1C1917] group-hover:text-[#5C4033] leading-snug line-clamp-2">
                            {cat.nameAr}
                          </span>
                        </Link>
                      );
                    })}
                  </div>

                  <div className="mt-3 pt-3 border-t border-stone-100 flex items-center justify-between">
                    <Link
                      href="/category/all"
                      onClick={() => setDropdownOpen(false)}
                      className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#5C4033] hover:text-[#B87333] transition-colors"
                    >
                      <span>استعراض جميع المنتجات</span>
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </Link>

                    {hasOffers && (
                      <Link
                        href="/category/all?offers=1"
                        onClick={() => setDropdownOpen(false)}
                        className="text-xs font-extrabold text-[#B87333] hover:underline"
                      >
                        تصفّح العروض
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          <Link
            href="/category/all?sort=newest"
            className="transition-colors hover:text-[#5C4033]"
          >
            وصل حديثاً
          </Link>

          {hasOffers && (
            <Link
              href="/category/all?offers=1"
              className="inline-flex items-center gap-1.5 text-[#B87333] hover:text-[#9A5F28] font-extrabold transition-colors"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#B87333]" />
              <span>العروض</span>
            </Link>
          )}

          <Link
            href="/about"
            className={`transition-colors hover:text-[#5C4033] ${
              pathname === "/about" ? "text-[#5C4033] font-bold" : ""
            }`}
          >
            من نحن
          </Link>

          <Link
            href="/contact"
            className={`transition-colors hover:text-[#5C4033] ${
              pathname === "/contact" ? "text-[#5C4033] font-bold" : ""
            }`}
          >
            تواصل معنا
          </Link>
        </div>
      </div>
    </nav>
  );
}
