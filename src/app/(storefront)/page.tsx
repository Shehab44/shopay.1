import prisma from "@/lib/db";
import HomeClient from "./HomeClient";

export const dynamic = "force-dynamic";

export default async function Home() {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [banners, recentNewArrivals, featuredProducts, newProducts, categories] = await Promise.all([
    prisma.banner.findMany({
      where: { isActive: true },
      orderBy: { id: 'desc' }
    }),
    prisma.product.findMany({
      take: 12,
      include: { category: true },
      orderBy: { publishedAt: 'desc' },
      where: {
        isActive: true,
        price: { gt: 0 },
        publishedAt: { gte: sevenDaysAgo },
      }
    }),
    prisma.product.findMany({
      take: 12,
      include: { category: true },
      orderBy: { id: 'asc' }, 
      where: { isActive: true, stockQuantity: { gt: 0 }, price: { gt: 0 } }
    }),
    prisma.product.findMany({
      take: 12,
      include: { category: true },
      orderBy: { id: 'desc' }, 
      where: { isActive: true, stockQuantity: { gt: 0 }, price: { gt: 0 } }
    }),
    prisma.category.findMany({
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
