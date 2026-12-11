import prisma from "@/lib/db";
import {
  normalizeCatalogSort,
  queryStorefrontCatalog,
} from "@/lib/storefront-catalog";
import SearchResultsClient from "@/components/search/SearchResultsClient";
import {
  Search as SearchIcon,
  SlidersHorizontal,
  ChevronLeft,
  Layers,
} from "lucide-react";
import Link from "next/link";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const q = typeof resolvedParams.q === "string" ? resolvedParams.q.trim() : "";

  if (!q) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 sm:py-24">
        <div className="max-w-lg mx-auto rounded-2xl bg-white border border-[#E7E0D8] p-8 sm:p-10 text-center flex flex-col items-center shadow-2xs">
          <div className="w-16 h-16 rounded-2xl bg-[#FAF6F2] border border-[#E7E0D8] flex items-center justify-center mb-4">
            <SearchIcon className="w-8 h-8 text-[#B87333]" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#5C4033] mb-2">
            البحث عن المنتجات
          </h1>
          <p className="text-sm text-[#5C4033]/75 leading-relaxed mb-6">
            أدخل اسم المنتج أو رمز المادة في شريط البحث العلوي للوصول الفوري إلى ما تبحث عنه.
          </p>
          <Link
            href="/category/all"
            className="rounded-full bg-[#5C4033] hover:bg-[#B87333] text-white px-6 py-2.5 text-sm font-bold transition-colors"
          >
            تصفح جميع المنتجات
          </Link>
        </div>
      </div>
    );
  }

  const page =
    typeof resolvedParams.page === "string"
      ? parseInt(resolvedParams.page, 10)
      : 1;
  const categoryFilter =
    typeof resolvedParams.category === "string"
      ? parseInt(resolvedParams.category, 10)
      : undefined;
  const validCategoryFilter =
    categoryFilter && !Number.isNaN(categoryFilter) ? categoryFilter : undefined;

  const minPrice =
    typeof resolvedParams.minPrice === "string"
      ? parseFloat(resolvedParams.minPrice)
      : undefined;
  const maxPrice =
    typeof resolvedParams.maxPrice === "string"
      ? parseFloat(resolvedParams.maxPrice)
      : undefined;
  const sort = normalizeCatalogSort(
    typeof resolvedParams.sort === "string" ? resolvedParams.sort : "popular"
  );

  const limit = 24;
  const skip = (Math.max(1, Number.isNaN(page) ? 1 : page) - 1) * limit;

  const [catalogResult, categories] = await Promise.all([
    queryStorefrontCatalog({
      q,
      categoryIds: validCategoryFilter ? [validCategoryFilter] : undefined,
      minPrice: minPrice !== undefined && !Number.isNaN(minPrice) ? minPrice : undefined,
      maxPrice: maxPrice !== undefined && !Number.isNaN(maxPrice) ? maxPrice : undefined,
      sort,
      skip,
      take: limit,
    }),
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
      select: { id: true, nameAr: true },
    }),
  ]);

  const products = catalogResult.items;
  const totalCount = catalogResult.total;

  const buildUrl = (
    paramsToUpdate: Record<string, string | number | undefined>
  ) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);

    const newCategory =
      "category" in paramsToUpdate
        ? paramsToUpdate.category
        : validCategoryFilter;
    if (newCategory) params.set("category", newCategory.toString());

    const newSort = "sort" in paramsToUpdate ? paramsToUpdate.sort : sort;
    if (newSort && newSort !== "popular") params.set("sort", newSort.toString());

    const newPage = "page" in paramsToUpdate ? paramsToUpdate.page : page;
    const newPageNum = Number(newPage);
    if (newPageNum && newPageNum > 1) params.set("page", newPageNum.toString());

    return `/search?${params.toString()}`;
  };

  const sortOptions = [
    { value: "popular", label: "الأكثر طلباً" },
    { value: "newest", label: "الأحدث" },
    { value: "price_asc", label: "السعر: الأقل أولاً" },
    { value: "price_desc", label: "السعر: الأعلى أولاً" },
  ];

  return (
    <div className="min-h-[75vh] py-6 sm:py-8 md:py-10 w-full overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4">
        {/* Clean Search Header & Breadcrumb */}
        <div className="rounded-2xl bg-white border border-[#E7E0D8] p-5 sm:p-6 mb-6 shadow-2xs">
          <nav
            aria-label="مسار التنقل"
            className="text-xs sm:text-sm text-[#5C4033]/65 mb-3 flex flex-wrap items-center gap-1.5"
          >
            <Link
              href="/"
              className="hover:text-[#B87333] font-semibold transition-colors"
            >
              الرئيسية
            </Link>
            <ChevronLeft className="w-3.5 h-3.5 text-[#5C4033]/35" />
            <span className="text-[#5C4033] font-bold">نتائج البحث</span>
          </nav>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-[#5C4033] break-words">
              نتائج البحث عن:{" "}
              <span className="text-[#B87333]">&quot;{q}&quot;</span>
            </h1>
            <span className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-[#FAF6F2] border border-[#E7E0D8] text-xs sm:text-sm font-bold text-[#5C4033] tabular-nums">
              {totalCount.toLocaleString("en-US")}{" "}
              {totalCount === 1
                ? "نتيجة"
                : totalCount === 2
                  ? "نتيجتان"
                  : totalCount <= 10
                    ? "نتائج"
                    : "نتيجة"}
            </span>
          </div>

          {/* Mobile Quick Sort & Category Chips */}
          <div className="lg:hidden mt-4 pt-4 border-t border-[#E7E0D8]/70 space-y-2.5">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
              {sortOptions.map((opt) => (
                <Link
                  key={opt.value}
                  href={buildUrl({ sort: opt.value, page: 1 })}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                    sort === opt.value
                      ? "bg-[#B87333] text-white border-[#B87333]"
                      : "bg-white text-[#5C4033] border-[#E7E0D8]"
                  }`}
                >
                  {opt.label}
                </Link>
              ))}
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
              <Link
                href={buildUrl({ category: undefined, page: 1 })}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                  !validCategoryFilter
                    ? "bg-[#5C4033] text-white border-[#5C4033]"
                    : "bg-white text-[#5C4033] border-[#E7E0D8]"
                }`}
              >
                كل الأقسام
              </Link>
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={buildUrl({ category: cat.id, page: 1 })}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                    validCategoryFilter === cat.id
                      ? "bg-[#5C4033] text-white border-[#5C4033]"
                      : "bg-white text-[#5C4033] border-[#E7E0D8]"
                  }`}
                >
                  {cat.nameAr}
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
          {/* Desktop Sidebar Filters */}
          <aside className="hidden lg:flex w-64 shrink-0 flex-col gap-5 sticky top-24">
            <div className="rounded-2xl bg-white border border-[#E7E0D8] p-5 shadow-2xs">
              <h3 className="font-extrabold text-[#5C4033] text-sm mb-3.5 pb-2.5 border-b border-[#E7E0D8]/70 flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#B87333]" />
                <span>الترتيب حسب</span>
              </h3>
              <div className="flex flex-col gap-1.5">
                {sortOptions.map((opt) => (
                  <Link
                    key={opt.value}
                    href={buildUrl({ sort: opt.value, page: 1 })}
                    className={`px-3.5 py-2.5 text-xs sm:text-sm rounded-xl font-bold transition-colors ${
                      sort === opt.value
                        ? "bg-[#5C4033] text-white"
                        : "bg-[#FAF6F2]/70 text-[#5C4033] hover:bg-[#FAF6F2]"
                    }`}
                  >
                    {opt.label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-[#E7E0D8] p-5 shadow-2xs">
              <h3 className="font-extrabold text-[#5C4033] text-sm mb-3.5 pb-2.5 border-b border-[#E7E0D8]/70 flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#B87333]" />
                <span>التصنيفات</span>
              </h3>
              <div className="flex flex-col gap-1 max-h-[380px] overflow-y-auto pl-1">
                <Link
                  href={buildUrl({ category: undefined, page: 1 })}
                  className={`px-3 py-2 text-xs sm:text-sm rounded-xl font-bold transition-colors ${
                    !validCategoryFilter
                      ? "bg-[#5C4033] text-white"
                      : "text-[#5C4033]/80 hover:bg-[#FAF6F2] hover:text-[#5C4033]"
                  }`}
                >
                  جميع الأقسام
                </Link>
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={buildUrl({ category: cat.id, page: 1 })}
                    className={`px-3 py-2 text-xs sm:text-sm rounded-xl font-semibold transition-colors ${
                      validCategoryFilter === cat.id
                        ? "bg-[#5C4033] text-white font-bold"
                        : "text-[#5C4033]/80 hover:bg-[#FAF6F2] hover:text-[#5C4033]"
                    }`}
                  >
                    {cat.nameAr}
                  </Link>
                ))}
              </div>
            </div>
          </aside>

          {/* Results Grid with Unified View Density Engine */}
          <div className="flex-1 min-w-0 w-full">
            {products.length > 0 ? (
              <SearchResultsClient
                initialProducts={products}
                totalCount={totalCount}
                limit={limit}
                searchParams={{
                  q,
                  categoryIds: validCategoryFilter
                    ? [validCategoryFilter]
                    : undefined,
                  minPrice:
                    minPrice !== undefined && !Number.isNaN(minPrice)
                      ? minPrice
                      : undefined,
                  maxPrice:
                    maxPrice !== undefined && !Number.isNaN(maxPrice)
                      ? maxPrice
                      : undefined,
                  sort,
                }}
              />
            ) : (
              <div className="rounded-2xl bg-white border border-[#E7E0D8] py-16 px-6 text-center flex flex-col items-center">
                <div className="w-16 h-16 rounded-2xl bg-[#FAF6F2] border border-[#E7E0D8] flex items-center justify-center mb-4">
                  <SearchIcon className="w-8 h-8 text-[#B87333]" />
                </div>
                <h2 className="text-lg font-extrabold text-[#5C4033] mb-1.5">
                  لا توجد نتائج مطابقة لبحثك
                </h2>
                <p className="text-sm text-[#5C4033]/70 mb-6 max-w-md">
                  جرّب إزالة فلاتر القسم أو البحث بكلمات أخرى أو رمز المادة.
                </p>
                <Link
                  href="/category/all"
                  className="rounded-full bg-[#5C4033] hover:bg-[#B87333] text-white px-6 py-2.5 text-sm font-bold transition-colors"
                >
                  تصفح جميع المنتجات
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
