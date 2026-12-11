"use client";

import { useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Layers } from "lucide-react";
import ProductImage from "@/components/ui/ProductImage";
import type { HomeCategoryNode } from "./types";

interface CategoryCirclesStripProps {
  categories: HomeCategoryNode[];
  maxItems?: number;
}

export default function CategoryCirclesStrip({
  categories,
  maxItems = 14,
}: CategoryCirclesStripProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const visibleCategories = categories.slice(0, Math.max(4, maxItems));

  if (visibleCategories.length === 0) return null;

  const scrollByAmount = (delta: number) => {
    scrollRef.current?.scrollBy({ left: delta, behavior: "smooth" });
  };

  return (
    <section aria-label="تصفح الأقسام" className="w-full bg-white">
      <div className="max-w-7xl mx-auto px-4 py-5 relative">
        {/* Desktop Scroll Arrows */}
        <button
          type="button"
          onClick={() => scrollByAmount(320)}
          aria-label="التمرير لليمين"
          className="hidden lg:inline-flex items-center justify-center absolute right-2 top-[52px] z-10 w-9 h-9 rounded-full bg-white border border-[#E7E0D8] text-[#5C4033] hover:bg-[#5C4033] hover:text-white shadow-sm transition-colors duration-150 cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => scrollByAmount(-320)}
          aria-label="التمرير لليسار"
          className="hidden lg:inline-flex items-center justify-center absolute left-2 top-[52px] z-10 w-9 h-9 rounded-full bg-white border border-[#E7E0D8] text-[#5C4033] hover:bg-[#5C4033] hover:text-white shadow-sm transition-colors duration-150 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div
          ref={scrollRef}
          className="overflow-x-auto no-scrollbar scroll-smooth flex items-start gap-5 py-1 lg:px-8"
        >
          {visibleCategories.map((cat) => {
            const bubbleImage =
              cat.imageUrl ||
              cat.previewImageUrl ||
              cat.featuredProducts[0]?.mainImageUrl ||
              null;

            return (
              <Link
                key={cat.id}
                href={`/category/${cat.codePrefix}`}
                className="w-[104px] shrink-0 group text-center focus:outline-none"
              >
                <div className="relative w-24 h-24 mx-auto rounded-full bg-[#F3EFEA] border border-[#E7E0D8]/60 group-hover:border-[#B87333]/60 overflow-hidden flex items-center justify-center transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04] motion-reduce:transform-none">
                  <ProductImage
                    databaseImageUrl={bubbleImage}
                    alt={cat.nameAr}
                    fill
                    sizes="96px"
                    className="object-cover"
                    fallbackIcon={
                      <Layers className="w-7 h-7 text-[#5C4033]/55 group-hover:text-[#B87333] transition-colors" />
                    }
                  />
                </div>

                <div className="mt-2 flex items-center justify-center gap-0.5 px-0.5">
                  <span className="text-xs font-semibold text-[#5C4033] group-hover:text-[#B87333] line-clamp-2 leading-snug transition-colors duration-150">
                    {cat.nameAr}
                  </span>
                  <ChevronLeft className="w-3 h-3 shrink-0 text-[#B87333] opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-[transform,opacity] duration-[180ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
