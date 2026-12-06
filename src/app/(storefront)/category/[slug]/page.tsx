import Link from "next/link";
import { notFound } from "next/navigation";
import { Prisma } from "@prisma/client";
import { ChevronLeft, PackageOpen } from "lucide-react";
import prisma from "@/lib/db";
import {
  STOREFRONT_VISIBLE_WHERE,
  countStorefrontProducts,
  findStorefrontOfferProducts,
  findStorefrontProductsStockFirst,
} from "@/lib/storefront-stock";
import InfiniteProductGrid from "@/components/product/InfiniteProductGrid";
import CategoryFilters from "@/components/category/CategoryFilters";
import SubCategoryChips from "@/components/category/SubCategoryChips";

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { slug } = await params;
  const resolvedSearchParams = await searchParams;
  const isAll = slug === "all";
  let category = null;

  if (!isAll) {
    category = await prisma.category.findUnique({
      where: { codePrefix: slug },
    });

    if (!category || !category.isActive) {
      notFound();
    }
  }

  const subCategory =
    typeof resolvedSearchParams.subCategory === "string" &&
    resolvedSearchParams.subCategory.trim() !== ""
      ? resolvedSearchParams.subCategory.trim()
      : undefined;

  let subCategories: string[] = [];
  if (!isAll && category) {
    const distinctSubCategories = await prisma.product.findMany({
      where: {
        AND: [
          STOREFRONT_VISIBLE_WHERE,
          {
            categoryId: category.id,
            subCategoryLabel: { not: null },
          },
        ],
      },
      select: {
        subCategoryLabel: true,
      },
      distinct: ["subCategoryLabel"],
    });

    subCategories = distinctSubCategories
      .map((p) => p.subCategoryLabel!)
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b, "ar"));
  }

  const minPrice = resolvedSearchParams.min
    ? parseFloat(resolvedSearchParams.min as string)
    : undefined;
  const maxPrice = resolvedSearchParams.max
    ? parseFloat(resolvedSearchParams.max as string)
    : undefined;
  const isOffers = resolvedSearchParams.offers === "1";
  const sort = (resolvedSearchParams.sort as string) || "newest";
  const isExplicitNewest = resolvedSearchParams.sort === "newest";

  const categoryName = isAll
    ? isOffers
      ? "العروض والتخفيضات"
      : isExplicitNewest
      ? "وصل حديثاً"
      : "جميع المنتجات"
    : category?.nameAr;

  const extraAnd: Prisma.ProductWhereInput[] = [];

  if (!isAll && category) {
    extraAnd.push({ categoryId: category.id });
  }

  if (subCategory && subCategory !== "all") {
    extraAnd.push({ subCategoryLabel: subCategory });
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

  const extraWhere: Prisma.ProductWhereInput | undefined =
    extraAnd.length > 0 ? { AND: extraAnd } : undefined;

  let orderBy:
    | Prisma.ProductOrderByWithRelationInput
    | Prisma.ProductOrderByWithRelationInput[] = [
    { createdAt: "desc" },
    { id: "desc" },
  ];
  if (sort === "price_asc") orderBy = { price: "asc" };
  else if (sort === "price_desc") orderBy = { price: "desc" };

  const ITEMS_PER_PAGE = 24;
  const currentPage = Math.max(1, Number(resolvedSearchParams.page) || 1);
  const skip = (currentPage - 1) * ITEMS_PER_PAGE;

  let totalProducts = 0;
  let products = [];

  if (isOffers) {
    const allOffers = await findStorefrontOfferProducts(200);
    const filteredOffers = allOffers.filter((p) => {
      if (!isAll && category && p.categoryId !== category.id) return false;
      if (
        subCategory &&
        subCategory !== "all" &&
        p.subCategoryLabel !== subCategory
      )
        return false;
      if (minPrice !== undefined && !isNaN(minPrice) && p.price < minPrice)
        return false;
      if (maxPrice !== undefined && !isNaN(maxPrice) && p.price > maxPrice)
        return false;
      return true;
    });
    if (sort === "price_asc") filteredOffers.sort((a, b) => a.price - b.price);
    else if (sort === "price_desc")
      filteredOffers.sort((a, b) => b.price - a.price);

    totalProducts = filteredOffers.length;
    products = filteredOffers.slice(skip, skip + ITEMS_PER_PAGE);
  } else {
    const [count, items] = await Promise.all([
      countStorefrontProducts(extraWhere),
      findStorefrontProductsStockFirst({
        extraWhere,
        orderBy,
        skip,
        take: ITEMS_PER_PAGE,
      }),
    ]);
    totalProducts = count;
    products = items;
  }

  return (
    <div className="min-h-[75vh] py-6 sm:py-8 md:py-10 w-full overflow-x-clip">
      <div className="container mx-auto px-4">
        {/* Clean Breadcrumb & Category Title Header */}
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
            <span className="text-[#1C1917] font-bold">{categoryName}</span>
          </nav>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-[#1C1917]">
              {categoryName}
            </h1>
            <span className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-[#FAF6F2] border border-stone-200/80 text-xs sm:text-sm font-bold text-[#5C4033] tabular-nums">
              {totalProducts > 0
                ? `${totalProducts.toLocaleString("en-US")} منتج`
                : "0 منتجات"}
            </span>
          </div>

          {!isAll && subCategories.length > 0 && (
            <div className="mt-4 pt-4 border-t border-stone-100">
              <SubCategoryChips
                subCategories={subCategories}
                activeSubCategory={subCategory}
              />
            </div>
          )}
        </div>

        {/* Mobile Compact Sort & Filter Bar */}
        <div className="lg:hidden mb-5">
          <CategoryFilters variant="mobile" />
        </div>

        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
          {/* Desktop Clean Sidebar Filters */}
          <aside className="hidden lg:block w-64 shrink-0">
            <CategoryFilters variant="sidebar" />
          </aside>

          {/* Products Grid */}
          <div className="flex-1 min-w-0 w-full">
            {products.length > 0 ? (
              <InfiniteProductGrid
                initialProducts={products}
                totalCount={totalProducts}
                limit={ITEMS_PER_PAGE}
                disableInfinite={isOffers}
                gridColsClass="grid-cols-2 md:grid-cols-3 xl:grid-cols-4"
                searchParams={{
                  q: "",
                  categoryFilter: category?.id,
                  subCategoryLabel:
                    subCategory === "all" ? undefined : subCategory,
                  minPrice,
                  maxPrice,
                  sort,
                }}
              />
            ) : (
              <div className="rounded-2xl bg-white border border-stone-200/80 py-16 px-6 text-center flex flex-col items-center">
                <div className="w-16 h-16 rounded-2xl bg-[#FAF6F2] border border-stone-200/80 flex items-center justify-center mb-4">
                  <PackageOpen className="w-8 h-8 text-[#B87333]" />
                </div>
                <h2 className="text-lg font-extrabold text-[#1C1917] mb-1.5">
                  {isOffers
                    ? "لا توجد عروض مخفّضة حالياً"
                    : "لا توجد منتجات مطابقة حالياً"}
                </h2>
                <p className="text-sm text-[#57534E] mb-6 max-w-md">
                  جرّب تعديل معايير الفلترة أو تصفّح جميع منتجاتنا المتوفرة في المتجر.
                </p>
                <Link
                  href="/category/all"
                  className="alnoor-btn-primary px-6 py-2.5 text-sm"
                >
                  عرض جميع المنتجات
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
