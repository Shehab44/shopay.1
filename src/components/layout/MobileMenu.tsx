/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Menu, X, User, Heart, Truck } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

export default function MobileMenu({ categories }: { categories: any[] }) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  return (
    <>
      <button onClick={() => setIsOpen(true)} className="lg:hidden text-[#1C1917]" aria-label="القائمة">
        <Menu className="w-6 h-6" />
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 bg-[#1C1917]/50 z-50 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      <div
        className={`fixed top-0 right-0 h-full w-64 bg-white border-l border-[#EAE4DC] z-50 transform transition-transform duration-300 ease-in-out lg:hidden overflow-y-auto ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="p-4 flex items-center justify-between border-b border-[#EAE4DC]">
          <Link
            onClick={() => setIsOpen(false)}
            href="/"
            className="inline-flex items-center group"
            aria-label="ALNOOR STORE"
          >
            <BrandLogo size="sm" theme="light" />
          </Link>
          <button onClick={() => setIsOpen(false)} className="text-[#1C1917] hover:text-[#5C4033]">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 flex flex-col gap-3.5">
          <Link onClick={() => setIsOpen(false)} href="/" className="text-[#1C1917] hover:text-[#5C4033] font-bold text-sm">
            الرئيسية
          </Link>
          <Link onClick={() => setIsOpen(false)} href="/category/all" className="text-[#1C1917] hover:text-[#5C4033] font-bold text-sm">
            كل المنتجات
          </Link>

          <div className="h-px w-full bg-[#EAE4DC] my-1"></div>

          {categories.map((cat: any) => (
            <Link
              key={cat.id}
              onClick={() => setIsOpen(false)}
              href={`/category/${cat.codePrefix}`}
              className="text-[#57534E] hover:text-[#5C4033] text-sm transition-colors"
            >
              {cat.nameAr}
            </Link>
          ))}

          <div className="h-px w-full bg-[#EAE4DC] my-1"></div>

          <Link onClick={() => setIsOpen(false)} href="/track-order" className="flex items-center gap-2 text-[#1C1917] hover:text-[#5C4033] transition-colors font-semibold text-sm">
            <Truck className="w-4 h-4 text-[#5C4033]" />
            تتبع طلبك
          </Link>
          <Link onClick={() => setIsOpen(false)} href="/account" className="flex items-center gap-2 text-[#1C1917] hover:text-[#5C4033] transition-colors text-sm">
            <User className="w-4 h-4 text-[#5C4033]" />
            حسابي
          </Link>
          <Link onClick={() => setIsOpen(false)} href="/account/wishlist" className="flex items-center gap-2 text-[#1C1917] hover:text-[#5C4033] transition-colors text-sm">
            <Heart className="w-4 h-4 text-[#5C4033]" />
            المفضلة
          </Link>
        </div>
      </div>
    </>
  );
}
