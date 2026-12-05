import prisma from "@/lib/db";
import { Prisma } from "@prisma/client";
import Link from "next/link";
import { Search } from "lucide-react";
import ProductListClient from "./ProductListClient";
import NoImageFilter from "./NoImageFilter";

const HAS_IMAGE_CONDITION: Prisma.ProductWhereInput = {
  OR: [
    {
      AND: [
        { mainImageUrl: { not: null } },
        { NOT: { mainImageUrl: "" } },
      ],
    },
    { images: { some: {} } },
  ],
};

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    page?: string;
    noImage?: string;
    categoryId?: string;
    priceFilter?: string;
  }>;
}) {
  const query = await searchParams;
  const q = query.q || "";
  const noImage = query.noImage === "true";
  const priceFilter =
    query.priceFilter === "pictured_zero" || query.priceFilter === "all_zero"
      ? query.priceFilter
      : "";
  const categoryId = query.categoryId ? parseInt(query.categoryId) : undefined;
  const page = parseInt(query.page || "1");
  const limit = 30;

  const andConditions: Prisma.ProductWhereInput[] = [];
  if (q) {
    andConditions.push({
      OR: [
        { nameAr: { contains: q } },
        { matCode: { contains: q } },
      ],
    });
  }
  if (noImage) {
    andConditions.push({
      OR: [{ mainImageUrl: null }, { mainImageUrl: "" }],
    });
  }
  if (categoryId) {
    andConditions.push({ categoryId });
  }
  if (priceFilter === "pictured_zero") {
    andConditions.push({ price: { lte: 0 } });
    andConditions.push(HAS_IMAGE_CONDITION);
  } else if (priceFilter === "all_zero") {
    andConditions.push({ price: { lte: 0 } });
  }

  const where: Prisma.ProductWhereInput =
    andConditions.length > 0 ? { AND: andConditions } : {};

  const [categories, total, products, picturedZeroCount, allZeroCount] = await Promise.all([
    prisma.category.findMany({
      orderBy: { codePrefix: "asc" },
    }),
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include: { category: true },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { id: "desc" },
    }),
    prisma.product.count({
      where: {
        AND: [{ price: { lte: 0 } }, HAS_IMAGE_CONDITION],
      },
    }),
    prisma.product.count({
      where: { price: { lte: 0 } },
    }),
  ]);

  const buildFilterUrl = (nextPriceFilter: string) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (categoryId) params.set("categoryId", categoryId.toString());
    if (nextPriceFilter) {
      params.set("priceFilter", nextPriceFilter);
    }
    const qs = params.toString();
    return qs ? `/admin/products?${qs}` : "/admin/products";
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-shopay-black">إدارة المنتجات والأقسام</h2>
      </div>

      {/* شريط فلاتر طابور التسعير السريع (Awaiting Pricing Queue) */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Link
          href={buildFilterUrl("")}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors border ${
            !priceFilter && !noImage
              ? "bg-shopay-purple text-shopay-white border-shopay-purple shadow-sm"
              : "bg-shopay-white text-shopay-black border-shopay-gray-light hover:border-shopay-purple/50"
          }`}
        >
          جميع المنتجات
        </Link>

        <Link
          href={buildFilterUrl("pictured_zero")}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors border flex items-center gap-2 ${
            priceFilter === "pictured_zero"
              ? "bg-amber-500 text-shopay-black border-amber-500 shadow-sm"
              : "bg-shopay-white text-shopay-black border-amber-400/60 hover:bg-amber-400/10"
          }`}
        >
          <span>مصوّر بانتظار التسعير (0)</span>
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-extrabold ${
              priceFilter === "pictured_zero"
                ? "bg-shopay-black text-shopay-white"
                : "bg-amber-400/20 text-shopay-black"
            }`}
          >
            {picturedZeroCount}
          </span>
        </Link>

        <Link
          href={buildFilterUrl("all_zero")}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors border flex items-center gap-2 ${
            priceFilter === "all_zero"
              ? "bg-shopay-black text-shopay-white border-shopay-black shadow-sm"
              : "bg-shopay-white text-shopay-black border-shopay-gray-light hover:border-shopay-black/40"
          }`}
        >
          <span>كل الأصناف الصفرية (0)</span>
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-extrabold ${
              priceFilter === "all_zero"
                ? "bg-amber-400 text-shopay-black"
                : "bg-shopay-gray-light text-shopay-black"
            }`}
          >
            {allZeroCount}
          </span>
        </Link>
      </div>

      <div className="bg-shopay-white rounded-2xl border border-shopay-gray-light shadow-sm overflow-hidden">
        {/* شريط التصفية العلوي (Filters Bar) */}
        <div className="p-4 border-b border-shopay-gray-light flex flex-wrap items-center justify-between gap-4">
          <form className="flex flex-wrap items-center gap-3 flex-1 max-w-2xl" method="GET" action="/admin/products">
            <div className="relative flex-1 min-w-[240px]">
              <input 
                type="text" 
                name="q"
                placeholder="ابحث برمز المادة أو اسم المنتج..." 
                defaultValue={q}
                className="w-full bg-shopay-gray-light text-shopay-black px-4 py-2 pr-10 rounded-lg focus:outline-none focus:ring-2 focus:ring-shopay-purple/50 text-sm"
              />
              <button type="submit" className="absolute right-3 top-2.5 text-shopay-black/50 hover:text-shopay-purple">
                <Search className="w-5 h-5" />
              </button>
            </div>

            {/* قائمة منسدلة لتصفية المنتجات حسب القسم */}
            <select
              name="categoryId"
              defaultValue={query.categoryId || ""}
              className="bg-shopay-gray-light text-shopay-black px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-shopay-purple/50 border-0"
            >
              <option value="">جميع الأقسام (الكل)</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  [{c.codePrefix}] {c.nameAr}
                </option>
              ))}
            </select>

            {noImage && <input type="hidden" name="noImage" value="true" />}
            {priceFilter && <input type="hidden" name="priceFilter" value={priceFilter} />}

            <button
              type="submit"
              className="bg-shopay-purple text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-shopay-purple/90 transition cursor-pointer"
            >
              تصفية
            </button>
          </form>

          <div className="flex items-center gap-2">
            <NoImageFilter q={q} noImage={noImage} categoryId={query.categoryId} priceFilter={priceFilter} />
          </div>
        </div>
        
        <ProductListClient 
          initialProducts={products} 
          categories={categories}
          q={q} 
          noImage={noImage}
          selectedCategoryId={categoryId || null}
          priceFilter={priceFilter || null}
        />
        
        <div className="p-4 border-t border-shopay-gray-light flex items-center justify-between text-sm text-shopay-black/70">
          <div>
            إجمالي المنتجات المطابقة: <span className="font-bold text-shopay-purple">{total}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
