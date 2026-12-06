import { Prisma } from "@prisma/client";
import prisma from "@/lib/db";
import {
  countStorefrontProducts,
  findStorefrontProductsStockFirst,
} from "@/lib/storefront-stock";
import InfiniteProductGrid from "@/components/product/InfiniteProductGrid";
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
      <div className="container mx-auto px-4 py-16 sm:py-24">
        <div className="max-w-lg mx-auto rounded-2xl bg-white border border-stone-200/80 p-8 sm:p-10 text-center flex flex-col items-center shadow-[0_2px_12px_rgba(28,25,23,0.03)]">
          <div className="w-16 h-16 rounded-2xl bg-[#FAF6F2] border border-stone-200/80 flex items-center justify-center mb-4">
            <SearchIcon className="w-8 h-8 text-[#B87333]" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#1C1917] mb-2">
            البحث عن المنتجات
          </h1>
          <p className="text-sm text-[#57534E] leading-relaxed mb-6">
            أدخل اسم المنتج أو رمز المادة في شريط البحث العلوي للوصول الفوري إلى ما تبحث عنه.
          </p>
          <Link
            href="/category/all"
            className="alnoor-btn-primary px-6 py-2.5 text-sm"
          >
            تصفح جميع المنتجات
          </Link>
        </div>
      </div>
    );
  }

  const page =
    typeof resolvedParams.page === "string" ? parseInt(resolvedParams.page, 10) : 1;
  const categoryFilter =
    typeof resolvedParams.category === "string"
      ? parseInt(resolvedParams.category, 10)
      : undefined;
  const minPrice =
    typeof resolvedParams.minPrice === "string"
      ? parseFloat(resolvedParams.minPrice)
      : undefined;
  const maxPrice =
    typeof resolvedParams.maxPrice === "string"
      ? parseFloat(resolvedParams.maxPrice)
      : undefined;
  const sort =
    typeof resolvedParams.sort === "string" ? resolvedParams.sort : "newest";

  const limit = 24;
  const skip = (Math.max(1, page) - 1) * limit;

  const words = q.split(/\s+/).filter((word) => word.length > 0);
  const extraAnd: Prisma.ProductWhereInput[] = words.map((word) => ({
    OR: [
      { nameAr: { contains: word } },
      { matCode: { contains: word } },
      { description: { contains: word } },
    ],
  }));

  if (categoryFilter && !isNaN(categoryFilter)) {
    extraAnd.push({ categoryId: categoryFilter });
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    const priceFilter: Prisma.FloatFilter = { gt: 0 };
    if (minPrice !== undefined && !isNaN(minPrice) && minPrice > 0) {
      priceFilter.gte = minPrice;
    }
    if (maxPrice !== undefined && !isNaN(maxPrice)) {
      priceFilter.lte = maxPrice;
    }
    extraAnd.push({ price: priceFilter });
  }

  const extraWhere: Prisma.ProductWhereInput = { AND: extraAnd };

  let orderBy:
    | Prisma.ProductOrderByWithRelationInput
    | Prisma.ProductOrderByWithRelationInput[] = [
    { createdAt: "desc" },
    { id: "desc" },
  ];
  if (sort === "price_asc") {
    orderBy = { price: "asc" };
  } else if (sort === "price_desc") {
    orderBy = { price: "desc" };
  }

  const [products, totalCount, categories] = await Promise.all([
    findStorefrontProductsStockFirst({
      extraWhere,
      orderBy,
      skip,
      take: limit,
    }),
    countStorefrontProducts(extraWhere),
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: "asc" },
    }),
  ]);

  const buildUrl = (
    paramsToUpdate: Record<string, string | number | undefined>
  ) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);

    const newCategory =
      "category" in paramsToUpdate ? paramsToUpdate.category : categoryFilter;
    if (newCategory) params.set("category", newCategory.toString());

    const newSort =
      "sort" in paramsToUpdate ? paramsToUpdate.sort : sort;
    if (newSort && newSort !== "newest") params.set("sort", newSort.toString());

    const newPage =
      "page" in paramsToUpdate ? paramsToUpdate.page : page;
    const newPageNum = Number(newPage);
    if (newPageNum && newPageNum > 1)
      params.set("page", newPageNum.toString());

    return `/search?${params.toString()}`;
  };

  const sortOptions = [
    { value: "newest", label: "الأحدث" },
    { value: "price_asc", label: "السعر: الأقل أولاً" },
    { value: "price_desc", label: "السعر: الأعلى أولاً" },
  ];

  return (
    <div className="min-h-[75vh] py-6 sm:py-8 md:py-10 w-full overflow-x-clip">
      <div className="container mx-auto px-4">
        {/* Clean Search Header & Breadcrumb */}
        <div className="rounded-2xl bg-white border border-stone-200/80 p-5 sm:p-6 mb-6 shadow-[0_2px_12px_rgba(28,25,23,0.03)]">
          <nav
            aria-label="مسار التنقل"
            className="text-xs sm:text-sm text-[#57534E] mb-3 flex flex-wrap items-center gap-1.5"
          >
            <Link
              href="/"
              className="hover:text-[#5C4033] font-semibold transition-colors"
            >
              الرئيسية
            </Link>
            <ChevronLeft className="w-3.5 h-3.5 text-stone-300" />
            <span className="text-[#1C1917] font-bold">نتائج البحث</span>
          </nav>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-[#1C1917] break-words">
              نتائج البحث عن:{" "}
              <span className="text-[#B87333]">&quot;{q}&quot;</span>
            </h1>
            <span className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-[#FAF6F2] border border-stone-200/80 text-xs sm:text-sm font-bold text-[#5C4033] tabular-nums">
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
          <div className="lg:hidden mt-4 pt-4 border-t border-stone-100 space-y-2.5">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
              {sortOptions.map((opt) => (
                <Link
                  key={opt.value}
                  href={buildUrl({ sort: opt.value, page: 1 })}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                    sort === opt.value
                      ? "bg-[#B87333] text-white border-[#B87333]"
                      : "bg-white text-[#57534E] border-stone-200"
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
                  !categoryFilter
                    ? "bg-[#5C4033] text-white border-[#5C4033]"
                    : "bg-white text-[#57534E] border-stone-200"
                }`}
              >
                كل الأقسام
              </Link>
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={buildUrl({ category: cat.id, page: 1 })}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                    categoryFilter === cat.id
                      ? "bg-[#5C4033] text-white border-[#5C4033]"
                      : "bg-white text-[#57534E] border-stone-200"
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
          <aside className="hidden lg:flex w-64 shrink-0 flex-col gap-5 sticky top-28">
            <div className="rounded-2xl bg-white border border-stone-200/80 p-5 shadow-[0_2px_12px_rgba(28,25,23,0.03)]">
              <h3 className="font-extrabold text-[#1C1917] text-sm mb-3.5 pb-2.5 border-b border-stone-100 flex items-center gap-2">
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
                        : "bg-[#FAF6F2]/70 text-[#1C1917] hover:bg-[#FAF6F2] hover:text-[#5C4033]"
                    }`}
                  >
                    {opt.label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-stone-200/80 p-5 shadow-[0_2px_12px_rgba(28,25,23,0.03)]">
              <h3 className="font-extrabold text-[#1C1917] text-sm mb-3.5 pb-2.5 border-b border-stone-100 flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#B87333]" />
                <span>التصنيفات</span>
              </h3>
              <div className="flex flex-col gap-1 max-h-[380px] overflow-y-auto pl-1">
                <Link
                  href={buildUrl({ category: undefined, page: 1 })}
                  className={`px-3 py-2 text-xs sm:text-sm rounded-xl font-bold transition-colors ${
                    !categoryFilter
                      ? "bg-[#5C4033] text-white"
                      : "text-[#57534E] hover:bg-[#FAF6F2] hover:text-[#5C4033]"
                  }`}
                >
                  جميع الأقسام
                </Link>
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={buildUrl({ category: cat.id, page: 1 })}
                    className={`px-3 py-2 text-xs sm:text-sm rounded-xl font-semibold transition-colors ${
                      categoryFilter === cat.id
                        ? "bg-[#5C4033] text-white font-bold"
                        : "text-[#57534E] hover:bg-[#FAF6F2] hover:text-[#5C4033]"
                    }`}
                  >
                    {cat.nameAr}
                  </Link>
                ))}
              </div>
            </div>
          </aside>

          {/* Results Grid */}
          <div className="flex-1 min-w-0 w-full">
            {products.length > 0 ? (
              <InfiniteProductGrid
                initialProducts={products}
                totalCount={totalCount}
                limit={limit}
                gridColsClass="grid-cols-2 md:grid-cols-3 xl:grid-cols-4"
                searchParams={{
                  q,
                  categoryFilter,
                  minPrice,
                  maxPrice,
                  sort,
                }}
              />
            ) : (
              <div className="rounded-2xl bg-white border border-stone-200/80 py-16 px-6 text-center flex flex-col items-center">
                <div className="w-16 h-16 rounded-2xl bg-[#FAF6F2] border border-stone-200/80 flex items-center justify-center mb-4">
                  <SearchIcon className="w-8 h-8 text-[#B87333]" />
                </div>
                <h2 className="text-lg font-extrabold text-[#1C1917] mb-1.5">
                  لا توجد نتائج مطابقة لبحثك
                </h2>
                <p className="text-sm text-[#57534E] mb-6 max-w-md">
                  جرّب إزالة فلاتر القسم أو البحث بكلمات أخرى أو رمز المادة.
                </p>
                <Link
                  href="/category/all"
                  className="alnoor-btn-primary px-6 py-2.5 text-sm"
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
