/* eslint-disable @typescript-eslint/no-explicit-any */
import { Prisma } from "@prisma/client";
import prisma from "@/lib/db";
import {
  countStorefrontProducts,
  findStorefrontProductsStockFirst,
} from "@/lib/storefront-stock";
import InfiniteProductGrid from "@/components/product/InfiniteProductGrid";
import { Search as SearchIcon, SlidersHorizontal } from "lucide-react";
import Link from "next/link";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const resolvedParams = await searchParams;
  const q = typeof resolvedParams.q === 'string' ? resolvedParams.q.trim() : '';
  
  if (!q) {
    return (
      <div className="container mx-auto px-4 py-20 text-center flex flex-col items-center">
        <SearchIcon className="w-16 h-16 text-shopay-black/20 mb-4" />
        <h1 className="text-2xl font-bold text-shopay-black mb-2">البحث عن المنتجات</h1>
        <p className="text-shopay-black/50">الرجاء إدخال اسم المنتج أو الكود في مربع البحث</p>
      </div>
    );
  }

  const page = typeof resolvedParams.page === 'string' ? parseInt(resolvedParams.page) : 1;
  const categoryFilter = typeof resolvedParams.category === 'string' ? parseInt(resolvedParams.category) : undefined;
  const minPrice = typeof resolvedParams.minPrice === 'string' ? parseFloat(resolvedParams.minPrice) : undefined;
  const maxPrice = typeof resolvedParams.maxPrice === 'string' ? parseFloat(resolvedParams.maxPrice) : undefined;
  const sort = typeof resolvedParams.sort === 'string' ? resolvedParams.sort : 'newest';

  const limit = 24;
  const skip = (page - 1) * limit;

  const words = q.split(/\s+/).filter(word => word.length > 0);
  const extraAnd: Prisma.ProductWhereInput[] = words.map(word => ({
    OR: [
      { nameAr: { contains: word } },
      { matCode: { contains: word } },
      { description: { contains: word } }
    ]
  }));

  if (categoryFilter) {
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

  let orderBy: Prisma.ProductOrderByWithRelationInput = { id: 'desc' };
  if (sort === 'price_asc') {
    orderBy = { price: 'asc' };
  } else if (sort === 'price_desc') {
    orderBy = { price: 'desc' };
  }

  const [products, totalCount, categories] = await Promise.all([
    findStorefrontProductsStockFirst({
      extraWhere,
      orderBy,
      skip,
      take: limit,
    }),
    countStorefrontProducts(extraWhere),
    prisma.category.findMany({ where: { isActive: true }, orderBy: { displayOrder: 'asc' } })
  ]);

  const buildUrl = (paramsToUpdate: Record<string, string | number | undefined>) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    
    const newCategory = paramsToUpdate.category !== undefined ? paramsToUpdate.category : categoryFilter;
    if (newCategory) params.set('category', newCategory.toString());
    
    const newSort = paramsToUpdate.sort !== undefined ? paramsToUpdate.sort : sort;
    if (newSort && newSort !== 'newest') params.set('sort', newSort.toString());
    
    const newPage = paramsToUpdate.page !== undefined ? paramsToUpdate.page : page;
    const newPageNum = Number(newPage);
    if (newPageNum && newPageNum > 1) params.set('page', newPageNum.toString());

    return `/search?${params.toString()}`;
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8 border-b border-shopay-gray-light pb-4">
        <h1 className="text-2xl font-bold text-shopay-black">
          نتائج البحث عن: <span className="text-shopay-purple">&quot;{q}&quot;</span>
        </h1>
        <p className="text-shopay-black/50 mt-2">
          تم العثور على {totalCount} {totalCount === 1 ? 'منتج' : totalCount === 2 ? 'منتجان' : totalCount <= 10 ? 'منتجات' : 'منتج'}
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Filters Sidebar */}
        <aside className="w-full lg:w-1/4 flex flex-col gap-6">
          {/* Sorting */}
          <div className="bg-white p-4 rounded-xl border border-shopay-gray-light">
            <h3 className="font-bold text-shopay-black mb-4 flex items-center gap-2">
              <SlidersHorizontal className="w-5 h-5" /> ترتيب حسب
            </h3>
            <div className="flex flex-col gap-2">
              <Link href={buildUrl({ sort: 'newest', page: 1 })} className={`p-2 text-sm rounded ${sort === 'newest' ? 'bg-shopay-purple/10 text-shopay-purple font-bold' : 'text-shopay-black hover:bg-shopay-gray-light'}`}>
                الأحدث
              </Link>
              <Link href={buildUrl({ sort: 'price_asc', page: 1 })} className={`p-2 text-sm rounded ${sort === 'price_asc' ? 'bg-shopay-purple/10 text-shopay-purple font-bold' : 'text-shopay-black hover:bg-shopay-gray-light'}`}>
                السعر: الأقل إلى الأعلى
              </Link>
              <Link href={buildUrl({ sort: 'price_desc', page: 1 })} className={`p-2 text-sm rounded ${sort === 'price_desc' ? 'bg-shopay-purple/10 text-shopay-purple font-bold' : 'text-shopay-black hover:bg-shopay-gray-light'}`}>
                السعر: الأعلى إلى الأقل
              </Link>
            </div>
          </div>

          {/* Categories Filter */}
          <div className="bg-white p-4 rounded-xl border border-shopay-gray-light">
            <h3 className="font-bold text-shopay-black mb-4">التصنيفات</h3>
            <div className="flex flex-col gap-2 max-h-[400px] overflow-y-auto">
              <Link href={buildUrl({ category: undefined, page: 1 })} className={`p-2 text-sm rounded ${!categoryFilter ? 'bg-shopay-purple/10 text-shopay-purple font-bold' : 'text-shopay-black hover:bg-shopay-gray-light'}`}>
                الكل
              </Link>
              {categories.map(cat => (
                <Link key={cat.id} href={buildUrl({ category: cat.id, page: 1 })} className={`p-2 text-sm rounded ${categoryFilter === cat.id ? 'bg-shopay-purple/10 text-shopay-purple font-bold' : 'text-shopay-black hover:bg-shopay-gray-light'}`}>
                  {cat.nameAr}
                </Link>
              ))}
            </div>
          </div>
        </aside>

        {/* Results Grid */}
        <div className="w-full lg:w-3/4">
          {products.length > 0 ? (
            <InfiniteProductGrid
              initialProducts={products}
              totalCount={totalCount}
              limit={limit}
              searchParams={{
                q,
                categoryFilter,
                minPrice,
                maxPrice,
                sort
              }}
            />
          ) : (
            <div className="text-center py-20 text-shopay-black/50 flex flex-col items-center bg-white rounded-xl border border-shopay-gray-light">
              <SearchIcon className="w-12 h-12 text-shopay-black/20 mb-4" />
              لا توجد نتائج مطابقة لبحثك في هذا التصنيف. جرب إزالة الفلاتر أو تغيير الكلمات.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
