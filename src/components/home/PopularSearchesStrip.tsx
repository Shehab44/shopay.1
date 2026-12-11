"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import type { HomeSectionData } from "./types";

interface PopularSearchesStripProps {
  section: HomeSectionData;
}

const DEFAULT_POPULAR_SEARCHES = [
  "أدوات المطبخ",
  "تنظيم وتخزين",
  "أكواب وترمس",
  "إكسسوارات المنزل",
  "ألعاب أطفال",
  "ديكور وهدايا",
  "أدوات كهربائية",
  "أواني التقديم",
];

export default function PopularSearchesStrip({
  section,
}: PopularSearchesStripProps) {
  const configuredTerms =
    section.config.popularSearches && section.config.popularSearches.length > 0
      ? section.config.popularSearches
      : section.config.terms && section.config.terms.length > 0
        ? section.config.terms
        : DEFAULT_POPULAR_SEARCHES;

  const terms = configuredTerms
    .map((t) => t.trim())
    .filter((t) => t.length > 0);

  if (terms.length === 0) return null;

  const title = section.titleAr?.trim() || "عمليات البحث الأكثر شيوعاً";

  return (
    <section aria-label={title} className="w-full">
      <div className="max-w-7xl mx-auto px-4">
        <div className="mb-4">
          <h2 className="text-lg font-extrabold text-[#5C4033]">{title}</h2>
          {section.subtitleAr && (
            <p className="text-xs text-[#5C4033]/70 mt-0.5">
              {section.subtitleAr}
            </p>
          )}
        </div>

        <div className="flex flex-wrap lg:flex-nowrap lg:overflow-x-auto no-scrollbar gap-2.5 pb-1">
          {terms.map((term, idx) => (
            <Link
              key={`${term}-${idx}`}
              href={`/search?q=${encodeURIComponent(term)}`}
              className="group inline-flex items-center gap-1.5 rounded-full bg-[#F3EFEA] border border-[#E7E0D8] px-4 py-2 text-xs font-bold text-[#5C4033] shrink-0 transition-colors duration-[180ms] ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-[#5C4033] hover:text-white hover:border-[#5C4033]"
            >
              <Check className="w-3.5 h-3.5 text-[#B87333] group-hover:text-white transition-colors duration-[180ms] shrink-0" />
              <span>{term}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
