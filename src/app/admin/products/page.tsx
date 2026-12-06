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

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  let activeTab: AdminProductTab;
  if (isPhotographer) {
    if (query.tab === "photographed" || query.tab === "new_items") {
      activeTab = query.tab;
    } else {
      activeTab = "pending_photo";
    }
  } else {
    if (
      query.tab === "new_items" ||
      query.tab === "reviewed" ||
      query.tab === "zero_price" ||
      query.tab === "zero_stock"
    ) {
      activeTab = query.tab;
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
  if (validCategoryId) {
    andConditions.push({ categoryId: validCategoryId });
  }

  if (isPhotographer) {
    if (activeTab === "photographed") {
      andConditions.push(HAS_IMAGE_CONDITION);
    } else if (activeTab === "new_items") {
      andConditions.push({ createdAt: { gte: sevenDaysAgo } });
    } else {
      andConditions.push(NO_IMAGE_CONDITION);
      andConditions.push({ stockQuantity: { gt: 0 } });
    }
  } else {
    if (activeTab === "new_items") {
      andConditions.push({ createdAt: { gte: sevenDaysAgo } });
    } else if (activeTab === "reviewed") {
      andConditions.push({ OR: [{ isPriceLocked: true }, { isReviewed: true }] });
    } else if (activeTab === "zero_price") {
      andConditions.push({ price: { lte: 0 } });
    } else if (activeTab === "zero_stock") {
      andConditions.push({ stockQuantity: { lte: 0 } });
    }
  }

  const where: Prisma.ProductWhereInput =
    andConditions.length > 0 ? { AND: andConditions } : {};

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
          },
          take: 30,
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
          },
          take: 30,
          orderBy: { id: "desc" },
        }),
    isPhotographer
      ? Promise.all([
          prisma.product.count({
            where: { AND: [NO_IMAGE_CONDITION, { stockQuantity: { gt: 0 } }] },
          }),
          prisma.product.count({ where: HAS_IMAGE_CONDITION }),
          prisma.product.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
        ]).then(([pendingPhoto, photographed, newItems]) => ({
          all: 0,
          newItems,
          reviewed: 0,
          zeroPrice: 0,
          zeroStock: 0,
          pendingPhoto,
          photographed,
        }))
      : Promise.all([
          prisma.product.count(),
          prisma.product.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
          prisma.product.count({
            where: { OR: [{ isPriceLocked: true }, { isReviewed: true }] },
          }),
          prisma.product.count({ where: { price: { lte: 0 } } }),
          prisma.product.count({ where: { stockQuantity: { lte: 0 } } }),
        ]).then(([all, newItems, reviewed, zeroPrice, zeroStock]) => ({
          all,
          newItems,
          reviewed,
          zeroPrice,
          zeroStock,
          pendingPhoto: 0,
          photographed: 0,
        })),
  ]);

  const buildTabUrl = (tab: AdminProductTab) => {
    const params = new URLSearchParams();
    params.set("tab", tab);
    if (q) params.set("q", q);
    if (validCategoryId) params.set("categoryId", String(validCategoryId));
    return `/admin/products?${params.toString()}`;
  };

  const segments: { id: AdminProductTab; label: string; count: number }[] = isPhotographer
    ? [
        {
          id: "pending_photo",
          label: "بانتظار التصوير - متوفر في المحل",
          count: counts.pendingPhoto,
        },
        { id: "photographed", label: "تم تصويره", count: counts.photographed },
        { id: "new_items", label: "أصناف جديدة", count: counts.newItems },
      ]
    : [
        { id: "all", label: "الكل", count: counts.all },
        { id: "new_items", label: "أصناف جديدة", count: counts.newItems },
        { id: "reviewed", label: "تمت مراجعة سعرها", count: counts.reviewed },
        { id: "zero_price", label: "سعرها صفر", count: counts.zeroPrice },
        { id: "zero_stock", label: "كميتها صفر", count: counts.zeroStock },
      ];

  return (
    <div className="space-y-4">
      {/* Top Toolbar: Segmented Control + Count */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div
          role="tablist"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 border border-[#EAE4DC] rounded-md"
        >
          {segments.map((seg) => {
            const isActive = activeTab === seg.id;
            return (
              <Link
                key={seg.id}
                role="tab"
                aria-selected={isActive}
                href={buildTabUrl(seg.id)}
                className={`px-3 py-1.5 rounded-[4px] text-xs transition-colors inline-flex items-center gap-2 whitespace-nowrap ${
                  isActive
                    ? "bg-[var(--brand-primary)] text-white font-semibold"
                    : "text-slate-700 hover:bg-white hover:text-slate-950 font-medium"
                }`}
              >
                <span>{seg.label}</span>
                <span
                  className={`tabular-nums text-[11px] px-1.5 py-0.5 rounded-[4px] leading-none ${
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

        <div className="text-xs text-slate-500 tabular-nums self-start lg:self-auto">
          المطابق للعرض:{" "}
          <span className="font-bold text-[#1C1917]">{total.toLocaleString("en-US")}</span> صنف
        </div>
      </div>

      {/* Main High-Density Data Surface */}
      <div className="bg-white rounded-md border border-[#EAE4DC] overflow-hidden">
        {/* Instant Barcode / MatCode / Name Search Bar */}
        <div className="p-3 border-b border-[#EAE4DC] bg-[#FAF7F2]">
          <form
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
            method="GET"
            action="/admin/products"
          >
            <input type="hidden" name="tab" value={activeTab} />

            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                name="q"
                autoComplete="off"
                placeholder="امسح الباركود أو ابحث بكود المادة أو الاسم العربي..."
                defaultValue={q}
                className="w-full bg-white border border-[#EAE4DC] text-[#1C1917] pr-9 pl-3 py-1.5 rounded-md focus:outline-none focus:border-[var(--brand-primary)] text-sm"
              />
            </div>

            <select
              name="categoryId"
              defaultValue={validCategoryId ? String(validCategoryId) : ""}
              className="bg-white border border-[#EAE4DC] text-[#1C1917] px-3 py-1.5 rounded-md text-sm focus:outline-none focus:border-[var(--brand-primary)] sm:w-52"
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
              className="bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white px-4 py-1.5 rounded-md text-sm font-semibold transition-colors cursor-pointer shrink-0"
            >
              بحث
            </button>

            {(q || validCategoryId) && (
              <Link
                href={`/admin/products?tab=${activeTab}`}
                className="px-3 py-1.5 rounded-md border border-[#EAE4DC] bg-white text-xs font-semibold text-slate-600 hover:text-slate-950 text-center"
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
        />
      </div>
    </div>
  );
}
