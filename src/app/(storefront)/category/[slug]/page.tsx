import { notFound } from "next/navigation";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/db";
import {
  STOREFRONT_VISIBLE_WHERE,
  countStorefrontProducts,
  findStorefrontProductsStockFirst,
} from "@/lib/storefront-stock";
import InfiniteProductGrid from "@/components/product/InfiniteProductGrid";
import CategoryFilters from "@/components/category/CategoryFilters";
import SubCategoryChips from "@/components/category/SubCategoryChips";

export default async function CategoryPage({ 
  params,
  searchParams 
}: { 
  params: Promise<{ slug: string }>,
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const { slug } = await params;
  const resolvedSearchParams = await searchParams;
  const isAll = slug === 'all';
  let category = null;
  
  if (!isAll) {
    category = await prisma.category.findUnique({
      where: { codePrefix: slug }
    });

    if (!category || !category.isActive) {
      notFound();
    }
  }

  const subCategory = typeof resolvedSearchParams.subCategory === 'string' && resolvedSearchParams.subCategory.trim() !== ''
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
      distinct: ['subCategoryLabel'],
    });

    subCategories = distinctSubCategories
      .map((p) => p.subCategoryLabel!)
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b, 'ar'));
  }

  const minPrice = resolvedSearchParams.min ? parseFloat(resolvedSearchParams.min as string) : undefined;
  const maxPrice = resolvedSearchParams.max ? parseFloat(resolvedSearchParams.max as string) : undefined;
  const sort = resolvedSearchParams.sort as string || "newest";
  const categoryName = isAll
    ? maxPrice === 10 && !minPrice
      ? 'منتجات تحت الـ $10'
      : 'جميع المنتجات'
    : category?.nameAr;

  const extraAnd: Prisma.ProductWhereInput[] = [];

  if (!isAll && category) {
    extraAnd.push({ categoryId: category.id });
  }

  if (subCategory && subCategory !== 'all') {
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

  let orderBy: Prisma.ProductOrderByWithRelationInput = { id: 'desc' };
  if (sort === 'price_asc') orderBy = { price: 'asc' };
  else if (sort === 'price_desc') orderBy = { price: 'desc' };

  const ITEMS_PER_PAGE = 24;
  const currentPage = Math.max(1, Number(resolvedSearchParams.page) || 1);
  const skip = (currentPage - 1) * ITEMS_PER_PAGE;

  const [totalProducts, products] = await Promise.all([
    countStorefrontProducts(extraWhere),
    findStorefrontProductsStockFirst({
      extraWhere,
      orderBy,
      skip,
      take: ITEMS_PER_PAGE,
    }),
  ]);

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Breadcrumb */}
      <div className="text-sm text-shopay-black/50 mb-6 flex items-center gap-2">
        <span>الرئيسية</span>
        <span>/</span>
        <span className="text-shopay-black font-semibold">{categoryName}</span>
      </div>
      
      <div className="flex flex-col md:flex-row gap-8">
        
        {/* Sidebar Filters */}
        <div className="w-full md:w-64 shrink-0 hidden md:block">
          <CategoryFilters />
        </div>

        {/* Main Content */}
        <div className="flex-1">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-3xl font-bold text-shopay-black">{categoryName}</h1>
            <span className="text-shopay-black/50 text-sm">
              {totalProducts > 0 ? `إجمالي المنتجات: ${totalProducts}` : '0 منتجات'}
            </span>
          </div>

          {/* Subcategory Chips */}
          {!isAll && (
            <div className="mb-6">
              <SubCategoryChips
                subCategories={subCategories}
                activeSubCategory={subCategory}
              />
            </div>
          )}

          {products.length > 0 ? (
            <InfiniteProductGrid
              initialProducts={products}
              totalCount={totalProducts}
              limit={ITEMS_PER_PAGE}
              searchParams={{
                q: "",
                categoryFilter: category?.id,
                subCategoryLabel: subCategory === 'all' ? undefined : subCategory,
                minPrice,
                maxPrice,
                sort
              }}
            />
          ) : (
            <div className="text-center py-20 text-shopay-black/50">
              لا توجد منتجات في هذا القسم حالياً.
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
