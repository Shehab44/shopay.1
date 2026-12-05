import prisma from "@/lib/db";
import { Prisma } from "@prisma/client";
import Link from "next/link";
import { Search, Camera } from "lucide-react";
import { getCurrentStaffUser } from "@/lib/auth-guard";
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

const NO_IMAGE_CONDITION: Prisma.ProductWhereInput = {
  AND: [
    { OR: [{ mainImageUrl: null }, { mainImageUrl: "" }] },
    { images: { none: {} } },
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
    photoFilter?: string;
  }>;
}) {
  const [query, staffUser] = await Promise.all([searchParams, getCurrentStaffUser()]);
  const userRole = staffUser?.role || "ADMIN";

  const q = query.q || "";
  const noImage = query.noImage === "true";
  const priceFilter =
    query.priceFilter === "pictured_zero" || query.priceFilter === "all_zero"
      ? query.priceFilter
      : "";
  const photoFilter =
    query.photoFilter === "ready_to_shoot" || query.photoFilter === "in_stock_no_image"
      ? query.photoFilter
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
    andConditions.push(NO_IMAGE_CONDITION);
  }
  if (categoryId) {
    andConditions.push({ categoryId });
  }
  if (photoFilter === "ready_to_shoot") {
    andConditions.push(NO_IMAGE_CONDITION);
    andConditions.push({ stockQuantity: { gt: 0 } });
    andConditions.push({ price: { gt: 0 } });
  } else if (photoFilter === "in_stock_no_image") {
    andConditions.push(NO_IMAGE_CONDITION);
    andConditions.push({ stockQuantity: { gt: 0 } });
  }
  if (priceFilter === "pictured_zero") {
    andConditions.push({ price: { lte: 0 } });
    andConditions.push(HAS_IMAGE_CONDITION);
  } else if (priceFilter === "all_zero") {
    andConditions.push({ price: { lte: 0 } });
  }

  const where: Prisma.ProductWhereInput =
    andConditions.length > 0 ? { AND: andConditions } : {};

  const [
    categories,
    total,
    products,
    readyToShootCount,
    inStockNoImageCount,
    picturedZeroCount,
    allZeroCount,
  ] = await Promise.all([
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
        AND: [NO_IMAGE_CONDITION, { stockQuantity: { gt: 0 } }, { price: { gt: 0 } }],
      },
    }),
    prisma.product.count({
      where: {
        AND: [NO_IMAGE_CONDITION, { stockQuantity: { gt: 0 } }],
      },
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

  const buildFilterUrl = (opts: { priceFilter?: string; photoFilter?: string }) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (categoryId) params.set("categoryId", categoryId.toString());
    if (opts.priceFilter) params.set("priceFilter", opts.priceFilter);
    if (opts.photoFilter) params.set("photoFilter", opts.photoFilter);
    const qs = params.toString();
    return qs ? `/admin/products?${qs}` : "/admin/products";
  };

  const canManagePricing = userRole === "ADMIN" || userRole === "ACCOUNTANT";

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-shopay-black">إدارة المنتجات والأقسام</h2>
      </div>

      {/* شريط فلاتر طابور التصوير والتسعير السريع */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Link
          href={buildFilterUrl({})}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors border ${
            !priceFilter && !photoFilter && !noImage
              ? "bg-shopay-purple text-shopay-white border-shopay-purple shadow-sm"
              : "bg-shopay-white text-shopay-black border-shopay-gray-light hover:border-shopay-purple/50"
          }`}
        >
          جميع المنتجات
        </Link>

        {/* فلاتر التصوير الذكية */}
        <Link
          href={buildFilterUrl({ photoFilter: "ready_to_shoot" })}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors border flex items-center gap-2 ${
            photoFilter === "ready_to_shoot"
              ? "bg-shopay-purple text-shopay-white border-shopay-purple shadow-sm"
              : "bg-shopay-white text-shopay-black border-shopay-purple/40 hover:bg-shopay-purple/5"
          }`}
        >
          <Camera className="w-4 h-4 shrink-0" />
          <span>جاهز للتصوير والنشر (متوفر + مسعّر)</span>
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-extrabold ${
              photoFilter === "ready_to_shoot"
                ? "bg-amber-400 text-shopay-black"
                : "bg-shopay-purple/10 text-shopay-purple"
            }`}
          >
            {readyToShootCount}
          </span>
        </Link>

        <Link
          href={buildFilterUrl({ photoFilter: "in_stock_no_image" })}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors border flex items-center gap-2 ${
            photoFilter === "in_stock_no_image"
              ? "bg-shopay-black text-amber-400 border-shopay-black shadow-sm"
              : "bg-shopay-white text-shopay-black border-shopay-gray-light hover:border-shopay-black/40"
          }`}
        >
          <span>متوفر بدون صورة (كل الأسعار)</span>
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-extrabold ${
              photoFilter === "in_stock_no_image"
                ? "bg-amber-400 text-shopay-black"
                : "bg-shopay-gray-light text-shopay-black"
            }`}
          >
            {inStockNoImageCount}
          </span>
        </Link>

        {/* فلاتر طابور التسعير (للمدير والمحاسب) */}
        {canManagePricing && (
          <>
            <Link
              href={buildFilterUrl({ priceFilter: "pictured_zero" })}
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
              href={buildFilterUrl({ priceFilter: "all_zero" })}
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
          </>
        )}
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
            {photoFilter && <input type="hidden" name="photoFilter" value={photoFilter} />}

            <button
              type="submit"
              className="bg-shopay-purple text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-shopay-purple/90 transition cursor-pointer"
            >
              تصفية
            </button>
          </form>

          <div className="flex items-center gap-2">
            <NoImageFilter
              q={q}
              noImage={noImage}
              categoryId={query.categoryId}
              priceFilter={priceFilter}
              photoFilter={photoFilter}
            />
          </div>
        </div>
        
        <ProductListClient 
          initialProducts={products} 
          categories={categories}
          q={q} 
          noImage={noImage}
          selectedCategoryId={categoryId || null}
          priceFilter={priceFilter || null}
          photoFilter={photoFilter || null}
          userRole={userRole}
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
