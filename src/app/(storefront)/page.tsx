import prisma from "@/lib/db";
import { findStorefrontProductsStockFirst } from "@/lib/storefront-stock";
import HomeClient from "./HomeClient";

export const dynamic = "force-dynamic";

export default async function Home() {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [banners, recentNewArrivals, featuredProducts, newProducts, categories] = await Promise.all([
    prisma.banner.findMany({
      where: { isActive: true },
      orderBy: { id: 'desc' }
    }),
    findStorefrontProductsStockFirst({
      extraWhere: { publishedAt: { gte: sevenDaysAgo } },
      orderBy: { publishedAt: 'desc' },
      take: 12,
    }),
    findStorefrontProductsStockFirst({
      orderBy: { id: 'asc' },
      take: 12,
    }),
    findStorefrontProductsStockFirst({
      orderBy: { id: 'desc' },
      take: 12,
    }),
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: 'asc' },
      take: 12
    }),
  ]);

  return (
    <HomeClient 
      banners={banners}
      recentNewArrivals={recentNewArrivals}
      featuredProducts={featuredProducts} 
      newProducts={newProducts} 
      categories={categories} 
    />
  );
}
