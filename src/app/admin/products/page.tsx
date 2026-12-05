import prisma from "@/lib/db";
import { Prisma } from "@prisma/client";
import Link from "next/link";
import { Search } from "lucide-react";
import { getCurrentStaffUser } from "@/lib/auth-guard";
import ProductListClient from "./ProductListClient";
import type { AdminProductTab } from "./actions";

export const dynamic = "force-dynamic";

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
    tab?: string;
    categoryId?: string;
  }>;
}) {
  const [query, staffUser] = await Promise.all([searchParams, getCurrentStaffUser()]);
  const userRole = staffUser?.role || "ADMIN";
  const isPhotographer = userRole === "PHOTOGRAPHER";

  const q = (query.q || "").trim();
  const categoryId = query.categoryId ? parseInt(query.categoryId, 10) : undefined;
  const validCategoryId = categoryId && !isNaN(categoryId) ? categoryId : undefined;

  // Determine clean role-specific active tab
  let activeTab: AdminProductTab;
  if (isPhotographer) {
    activeTab = query.tab === "photographed" ? "photographed" : "pending_photo";
  } else {
    if (query.tab === "published" || query.tab === "needs_review") {
      activeTab = query.tab;
    } else {
      activeTab = "all";
    }
  }

  const andConditions: Prisma.ProductWhereInput[] = [];
  if (q) {
    andConditions.push({
      OR: [
        { nameAr: { contains: q } },
        { matCode: { contains: q } },
      ],
    });
  }
  if (validCategoryId) {
    andConditions.push({ categoryId: validCategoryId });
  }

  if (activeTab === "published") {
    andConditions.push({ isActive: true });
    andConditions.push({ price: { gt: 0 } });
    andConditions.push(HAS_IMAGE_CONDITION);
  } else if (activeTab === "needs_review") {
    andConditions.push({ stockQuantity: { gt: 0 } });
    andConditions.push({ isPriceLocked: false });
  } else if (activeTab === "pending_photo") {
    andConditions.push(NO_IMAGE_CONDITION);
    andConditions.push({ stockQuantity: { gt: 0 } });
  } else if (activeTab === "photographed") {
    andConditions.push(HAS_IMAGE_CONDITION);
  }

  const where: Prisma.ProductWhereInput =
    andConditions.length > 0 ? { AND: andConditions } : {};

  const [categories, total, products, tabCounts] = await Promise.all([
    prisma.category.findMany({
      orderBy: [{ displayOrder: "asc" }, { codePrefix: "asc" }],
      select: { id: true, codePrefix: true, nameAr: true },
    }),
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include: { category: { select: { id: true, codePrefix: true, nameAr: true } } },
      take: 30,
      orderBy: { id: "desc" },
    }),
    isPhotographer
      ? Promise.all([
          prisma.product.count({
            where: { AND: [NO_IMAGE_CONDITION, { stockQuantity: { gt: 0 } }] },
          }),
          prisma.product.count({ where: HAS_IMAGE_CONDITION }),
        ]).then(([pendingPhoto, photographed]) => ({
          all: 0,
          published: 0,
          needsReview: 0,
          pendingPhoto,
          photographed,
        }))
      : Promise.all([
          prisma.product.count(),
          prisma.product.count({
            where: { AND: [{ isActive: true }, { price: { gt: 0 } }, HAS_IMAGE_CONDITION] },
          }),
          prisma.product.count({
            where: { AND: [{ stockQuantity: { gt: 0 } }, { isPriceLocked: false }] },
          }),
        ]).then(([all, published, needsReview]) => ({
          all,
          published,
          needsReview,
          pendingPhoto: 0,
          photographed: 0,
        })),
  ]);

  const safeProducts = isPhotographer
    ? products.map((p) => ({
        id: p.id,
        matCode: p.matCode,
        nameAr: p.nameAr,
        mainImageUrl: p.mainImageUrl,
        stockQuantity: p.stockQuantity,
        categoryId: p.categoryId,
        category: p.category,
        isActive: p.isActive,
      }))
    : products;

  const buildTabUrl = (tab: AdminProductTab) => {
    const params = new URLSearchParams();
    params.set("tab", tab);
    if (q) params.set("q", q);
    if (validCategoryId) params.set("categoryId", String(validCategoryId));
    return `/admin/products?${params.toString()}`;
  };

  const tabs: { id: AdminProductTab; label: string; count: number }[] = isPhotographer
    ? [
        {
          id: "pending_photo",
          label: "بانتظار التصوير (متوفر في المحل)",
          count: tabCounts.pendingPhoto,
        },
        {
          id: "photographed",
          label: "تم تصويره",
          count: tabCounts.photographed,
        },
      ]
    : [
        { id: "all", label: "الكل", count: tabCounts.all },
        { id: "published", label: "المنشور في المتجر", count: tabCounts.published },
        { id: "needs_review", label: "بانتظار التسعير والمراجعة", count: tabCounts.needsReview },
      ];

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-shopay-black">
            {isPhotographer ? "طابور التصوير وتسمية المنتجات" : "المنتجات"}
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            {isPhotographer
              ? "اضغط على الصورة للرفع السريع، أو اضغط على اسم الصنف لتعديله مباشرة ثم اضغط Enter."
              : "اضغط مباشرة على السعر لتعديله فورياً بالضغط على Enter دون مغادرة الصفحة."}
          </p>
        </div>
        <div className="text-xs text-gray-500 bg-white border border-gray-200/80 rounded-lg px-3 py-1.5 self-start sm:self-auto">
          النتائج المعروضة:{" "}
          <span className="font-bold text-shopay-black">{total.toLocaleString("en-US")}</span>
        </div>
      </div>

      {/* Main Unified Workspace Card */}
      <div className="bg-white rounded-xl border border-gray-200/80 shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden">
        {/* Clean Top Tabs */}
        <div className="px-4 pt-3 border-b border-gray-200/80 flex items-center gap-1 overflow-x-auto">
          {tabs.map((t) => {
            const isActive = activeTab === t.id;
            return (
              <Link
                key={t.id}
                href={buildTabUrl(t.id)}
                className={`relative px-3.5 py-2.5 text-sm whitespace-nowrap inline-flex items-center gap-2 rounded-t-lg transition-colors ${
                  isActive
                    ? "text-shopay-purple font-bold"
                    : "text-gray-600 hover:text-gray-900 font-medium"
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`text-[11px] px-2 py-0.5 rounded-full font-bold ${
                    isActive
                      ? "bg-shopay-purple/10 text-shopay-purple"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {t.count.toLocaleString("en-US")}
                </span>
                {isActive && (
                  <span className="absolute bottom-0 right-2 left-2 h-0.5 bg-shopay-purple rounded-full" />
                )}
              </Link>
            );
          })}
        </div>

        {/* Clean Minimal Search & Category Bar */}
        <div className="p-4 border-b border-gray-100 bg-gray-50/40">
          <form
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
            method="GET"
            action="/admin/products"
          >
            <input type="hidden" name="tab" value={activeTab} />

            <div className="relative flex-1">
              <Search className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                name="q"
                placeholder="ابحث بالاسم العربي أو رمز المادة..."
                defaultValue={q}
                className="w-full bg-white border border-gray-200 text-shopay-black pr-9 pl-3 py-2 rounded-lg focus:outline-none focus:border-shopay-purple focus:ring-2 focus:ring-shopay-purple/15 text-sm"
              />
            </div>

            <select
              name="categoryId"
              defaultValue={validCategoryId ? String(validCategoryId) : ""}
              className="bg-white border border-gray-200 text-shopay-black px-3 py-2 rounded-lg text-sm focus:outline-none focus:border-shopay-purple focus:ring-2 focus:ring-shopay-purple/15 sm:w-56"
            >
              <option value="">جميع الأقسام</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nameAr}
                </option>
              ))}
            </select>

            <button
              type="submit"
              className="bg-shopay-purple hover:bg-shopay-black text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer shrink-0"
            >
              بحث
            </button>

            {(q || validCategoryId) && (
              <Link
                href={`/admin/products?tab=${activeTab}`}
                className="text-xs font-semibold text-gray-500 hover:text-shopay-black px-2 py-2 text-center"
              >
                مسح البحث
              </Link>
            )}
          </form>
        </div>

        <ProductListClient
          initialProducts={safeProducts}
          categories={categories}
          q={q}
          activeTab={activeTab}
          selectedCategoryId={validCategoryId || null}
          userRole={userRole}
        />
      </div>
    </div>
  );
}
