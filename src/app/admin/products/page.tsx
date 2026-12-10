import prisma from "@/lib/db";
import { Prisma } from "@prisma/client";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Search } from "lucide-react";
import { requireAdminPageAccess } from "@/lib/auth-guard";
import {
  PRODUCT_HAS_IMAGE_WHERE,
  PRODUCT_NO_IMAGE_WHERE,
} from "@/lib/storefront-stock";
import Pagination from "@/components/ui/Pagination";
import ProductListClient from "./ProductListClient";
import type { AdminProductTab } from "./actions";
import { STAFF_ROLES, type StaffRole } from "@/lib/roles";

export const dynamic = "force-dynamic";

const ITEMS_PER_PAGE = 30;

const PHOTOGRAPHER_FORBIDDEN_TABS = new Set([
  "zero_price",
  "reviewed",
  "zero_stock",
]);

async function getAdminProductsData({
  q,
  tabParam,
  categoryId,
  pageParam,
  userRole,
}: {
  q: string;
  tabParam?: string;
  categoryId?: number;
  pageParam?: string;
  userRole: StaffRole;
}) {
  const isPhotographer = userRole === "PHOTOGRAPHER";
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const currentPage = Math.max(1, parseInt(pageParam || "1", 10) || 1);

  let activeTab: AdminProductTab;
  if (isPhotographer) {
    if (tabParam && PHOTOGRAPHER_FORBIDDEN_TABS.has(tabParam)) {
      activeTab = "in_stock";
    } else if (
      tabParam === "in_stock" ||
      tabParam === "photographed" ||
      tabParam === "new_items" ||
      tabParam === "pending_photo"
    ) {
      activeTab = tabParam;
    } else {
      activeTab = "pending_photo";
    }
  } else {
    if (
      tabParam === "in_stock" ||
      tabParam === "photographed" ||
      tabParam === "new_items" ||
      tabParam === "reviewed" ||
      tabParam === "zero_price" ||
      tabParam === "zero_stock"
    ) {
      activeTab = tabParam;
    } else {
      activeTab = "all";
    }
  }

  const andConditions: Prisma.ProductWhereInput[] = [];
  if (q) {
    andConditions.push({
      OR: [
        { barcode: { contains: q } },
        { matCode: { contains: q } },
        { nameAr: { contains: q } },
      ],
    });
  }
  if (categoryId) {
    andConditions.push({ categoryId });
  }

  if (isPhotographer) {
    if (activeTab === "in_stock") {
      andConditions.push({ stockQuantity: { gt: 0 } });
    } else if (activeTab === "photographed") {
      andConditions.push(PRODUCT_HAS_IMAGE_WHERE);
    } else if (activeTab === "new_items") {
      andConditions.push({ createdAt: { gte: sevenDaysAgo } });
    } else {
      andConditions.push(PRODUCT_NO_IMAGE_WHERE);
      andConditions.push({ stockQuantity: { gt: 0 } });
    }
  } else {
    if (activeTab === "in_stock") {
      andConditions.push({ stockQuantity: { gt: 0 } });
    } else if (activeTab === "photographed") {
      andConditions.push(PRODUCT_HAS_IMAGE_WHERE);
    } else if (activeTab === "new_items") {
      andConditions.push({ createdAt: { gte: sevenDaysAgo } });
    } else if (activeTab === "reviewed") {
      andConditions.push({
        OR: [{ isPriceLocked: true }, { isReviewed: true }],
      });
    } else if (activeTab === "zero_price") {
      andConditions.push({ price: { lte: 0 } });
    } else if (activeTab === "zero_stock") {
      andConditions.push({ stockQuantity: { lte: 0 } });
    }
  }

  const where: Prisma.ProductWhereInput =
    andConditions.length > 0 ? { AND: andConditions } : {};

  const skip = (currentPage - 1) * ITEMS_PER_PAGE;

  const [categories, total, products, counts] = await Promise.all([
    prisma.category.findMany({
      orderBy: [{ displayOrder: "asc" }, { codePrefix: "asc" }],
      select: { id: true, codePrefix: true, nameAr: true },
    }),
    prisma.product.count({ where }),
    isPhotographer
      ? prisma.product.findMany({
          where,
          select: {
            id: true,
            matCode: true,
            barcode: true,
            nameAr: true,
            mainImageUrl: true,
            categoryId: true,
            category: { select: { id: true, codePrefix: true, nameAr: true } },
            _count: { select: { images: true } },
          },
          skip,
          take: ITEMS_PER_PAGE,
          orderBy: { id: "desc" },
        })
      : prisma.product.findMany({
          where,
          select: {
            id: true,
            matCode: true,
            barcode: true,
            nameAr: true,
            mainImageUrl: true,
            costPrice: true,
            price: true,
            compareAtPrice: true,
            stockQuantity: true,
            isActive: true,
            isPriceLocked: true,
            isReviewed: true,
            categoryId: true,
            category: { select: { id: true, codePrefix: true, nameAr: true } },
            _count: { select: { images: true } },
          },
          skip,
          take: ITEMS_PER_PAGE,
          orderBy: { id: "desc" },
        }),
    isPhotographer
      ? Promise.all([
          prisma.product.count({
            where: {
              AND: [PRODUCT_NO_IMAGE_WHERE, { stockQuantity: { gt: 0 } }],
            },
          }),
          prisma.product.count({ where: { stockQuantity: { gt: 0 } } }),
          prisma.product.count({ where: PRODUCT_HAS_IMAGE_WHERE }),
          prisma.product.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
        ]).then(([pendingPhoto, inStock, photographed, newItems]) => ({
          all: 0,
          inStock,
          photographed,
          newItems,
          reviewed: 0,
          zeroPrice: 0,
          zeroStock: 0,
          pendingPhoto,
        }))
      : Promise.all([
          prisma.product.count(),
          prisma.product.count({ where: { stockQuantity: { gt: 0 } } }),
          prisma.product.count({ where: PRODUCT_HAS_IMAGE_WHERE }),
          prisma.product.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
          prisma.product.count({
            where: { OR: [{ isPriceLocked: true }, { isReviewed: true }] },
          }),
          prisma.product.count({ where: { price: { lte: 0 } } }),
          prisma.product.count({ where: { stockQuantity: { lte: 0 } } }),
        ]).then(
          ([
            all,
            inStock,
            photographed,
            newItems,
            reviewed,
            zeroPrice,
            zeroStock,
          ]) => ({
            all,
            inStock,
            photographed,
            newItems,
            reviewed,
            zeroPrice,
            zeroStock,
            pendingPhoto: 0,
          })
        ),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / ITEMS_PER_PAGE));

  return {
    isPhotographer,
    activeTab,
    currentPage,
    totalPages,
    categories,
    total,
    products,
    counts,
  };
}

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    tab?: string;
    categoryId?: string;
    page?: string;
  }>;
}) {
  const staffUser = await requireAdminPageAccess(STAFF_ROLES);
  const query = await searchParams;
  const userRole: StaffRole = staffUser.role;

  const q = (query.q || "").trim();
  const parsedCategoryId = query.categoryId
    ? parseInt(query.categoryId, 10)
    : undefined;
  const validCategoryId =
    parsedCategoryId && !isNaN(parsedCategoryId) ? parsedCategoryId : undefined;

  if (
    userRole === "PHOTOGRAPHER" &&
    query.tab &&
    PHOTOGRAPHER_FORBIDDEN_TABS.has(query.tab)
  ) {
    const safeParams = new URLSearchParams();
    safeParams.set("tab", "in_stock");
    if (q) safeParams.set("q", q);
    if (validCategoryId) safeParams.set("categoryId", String(validCategoryId));
    redirect(`/admin/products?${safeParams.toString()}`);
  }

  const {
    isPhotographer,
    activeTab,
    currentPage,
    totalPages,
    categories,
    total,
    products,
    counts,
  } = await getAdminProductsData({
    q,
    tabParam: query.tab,
    categoryId: validCategoryId,
    pageParam: query.page,
    userRole,
  });

  const buildTabUrl = (tab: AdminProductTab) => {
    const params = new URLSearchParams();
    params.set("tab", tab);
    if (q) params.set("q", q);
    if (validCategoryId) params.set("categoryId", String(validCategoryId));
    return `/admin/products?${params.toString()}`;
  };

  const buildPageUrl = (pageNumber: number | string) => {
    const params = new URLSearchParams();
    params.set("tab", activeTab);
    if (q) params.set("q", q);
    if (validCategoryId) params.set("categoryId", String(validCategoryId));
    params.set("page", String(pageNumber));
    return `/admin/products?${params.toString()}`;
  };

  const segments: { id: AdminProductTab; label: string; count: number }[] =
    isPhotographer
      ? [
          {
            id: "pending_photo",
            label: "بانتظار التصوير - متوفر في المحل",
            count: counts.pendingPhoto,
          },
          { id: "in_stock", label: "متوفرة", count: counts.inStock },
          { id: "photographed", label: "مصوّرة", count: counts.photographed },
          { id: "new_items", label: "أصناف جديدة", count: counts.newItems },
        ]
      : [
          { id: "all", label: "الكل", count: counts.all },
          { id: "in_stock", label: "متوفرة", count: counts.inStock },
          { id: "photographed", label: "مصوّرة", count: counts.photographed },
          { id: "new_items", label: "أصناف جديدة", count: counts.newItems },
          {
            id: "reviewed",
            label: "تمت مراجعة سعرها",
            count: counts.reviewed,
          },
          { id: "zero_price", label: "سعرها صفر", count: counts.zeroPrice },
          { id: "zero_stock", label: "كميتها صفر", count: counts.zeroStock },
        ];

  return (
    <div className="space-y-4">
      {/* Top Toolbar: Responsive flex-wrap Tabs + Filtered Count */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="فلاتر المنتجات"
          className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#FAF6F2] border border-[#EAE4DC] rounded-xl"
        >
          {segments.map((seg) => {
            const isActive = activeTab === seg.id;
            return (
              <Link
                key={seg.id}
                role="tab"
                aria-selected={isActive}
                href={buildTabUrl(seg.id)}
                className={`px-3 py-1.5 rounded-lg text-xs transition-colors inline-flex items-center gap-2 whitespace-nowrap ${
                  isActive
                    ? "bg-[#5C4033] text-white font-bold shadow-xs"
                    : "text-slate-700 hover:bg-white hover:text-[#5C4033] font-semibold"
                }`}
              >
                <span>{seg.label}</span>
                <span
                  className={`tabular-nums text-[11px] px-1.5 py-0.5 rounded-md leading-none ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-white text-slate-600 border border-[#EAE4DC]"
                  }`}
                >
                  {seg.count.toLocaleString("en-US")}
                </span>
              </Link>
            );
          })}
        </div>

        <div className="text-xs text-slate-500 tabular-nums self-start xl:self-auto shrink-0">
          المطابق للعرض:{" "}
          <span className="font-bold text-[#1C1917]">
            {total.toLocaleString("en-US")}
          </span>{" "}
          صنف
          {totalPages > 1 && (
            <span className="text-slate-400 mr-2">
              (صفحة {currentPage} من {totalPages})
            </span>
          )}
        </div>
      </div>

      {/* Main High-Density Data Surface */}
      <div className="bg-white rounded-xl border border-[#EAE4DC] overflow-hidden">
        {/* Instant Barcode / MatCode / Name Search Bar */}
        <div className="p-3 border-b border-[#EAE4DC] bg-[#FAF6F2]">
          <form
            noValidate
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
            method="GET"
            action="/admin/products"
          >
            <input type="hidden" name="tab" value={activeTab} />

            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                name="q"
                autoComplete="off"
                placeholder="امسح الباركود أو ابحث بكود المادة أو الاسم العربي..."
                defaultValue={q}
                className="w-full bg-white border border-[#EAE4DC] text-[#1C1917] pr-9 pl-3 py-1.5 rounded-lg focus:outline-none focus:border-[#B87333] text-sm"
              />
            </div>

            <select
              name="categoryId"
              defaultValue={validCategoryId ? String(validCategoryId) : ""}
              className="bg-white border border-[#EAE4DC] text-[#1C1917] px-3 py-1.5 rounded-lg text-sm focus:outline-none focus:border-[#B87333] sm:w-52"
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
              className="bg-[#5C4033] hover:bg-[#4a3328] text-white px-4 py-1.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer shrink-0"
            >
              بحث
            </button>

            {(q || validCategoryId) && (
              <Link
                href={`/admin/products?tab=${activeTab}`}
                className="px-3 py-1.5 rounded-lg border border-[#EAE4DC] bg-white text-xs font-semibold text-slate-600 hover:text-slate-950 text-center flex items-center justify-center"
              >
                مسح
              </Link>
            )}
          </form>
        </div>

        <ProductListClient
          initialProducts={products}
          q={q}
          activeTab={activeTab}
          selectedCategoryId={validCategoryId || null}
          userRole={userRole}
          usePagination={true}
        />

        {totalPages > 1 && (
          <div className="px-4 py-4 border-t border-[#EAE4DC] bg-[#FAF6F2]/50">
            <Pagination
              totalPages={totalPages}
              currentPage={currentPage}
              createPageURL={buildPageUrl}
            />
          </div>
        )}
      </div>
    </div>
  );
}
