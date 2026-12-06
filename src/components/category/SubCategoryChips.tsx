"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";

interface SubCategoryChipsProps {
  subCategories: string[];
  activeSubCategory?: string | null;
}

export default function SubCategoryChips({
  subCategories,
  activeSubCategory,
}: SubCategoryChipsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  if (!subCategories || subCategories.length === 0) {
    return null;
  }

  const handleSelect = (categoryName: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page");

    if (!categoryName || categoryName === "all") {
      params.delete("subCategory");
    } else {
      params.set("subCategory", categoryName);
    }

    const queryString = params.toString();
    router.push(`${pathname}${queryString ? `?${queryString}` : ""}`, {
      scroll: false,
    });
  };

  const isAllActive = !activeSubCategory || activeSubCategory === "all";

  return (
    <div className="w-full overflow-hidden">
      <div className="flex items-center gap-2 overflow-x-auto pb-1.5 pt-0.5 no-scrollbar scroll-smooth">
        <button
          type="button"
          onClick={() => handleSelect(null)}
          className={`shrink-0 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer border ${
            isAllActive
              ? "bg-[#5C4033] text-white border-[#5C4033] shadow-xs"
              : "bg-white text-[#57534E] border-stone-200 hover:border-[#B87333] hover:text-[#5C4033]"
          }`}
        >
          الكل
        </button>

        {subCategories.map((subCat) => {
          const isActive = activeSubCategory === subCat;
          return (
            <button
              key={subCat}
              type="button"
              onClick={() => handleSelect(subCat)}
              className={`shrink-0 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer border ${
                isActive
                  ? "bg-[#5C4033] text-white border-[#5C4033] shadow-xs"
                  : "bg-white text-[#57534E] border-stone-200 hover:border-[#B87333] hover:text-[#5C4033]"
              }`}
            >
              {subCat}
            </button>
          );
        })}
      </div>
    </div>
  );
}
