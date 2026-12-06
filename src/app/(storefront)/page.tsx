import prisma from "@/lib/db";
import {
  STOREFRONT_VISIBLE_WHERE,
  findStorefrontProductsStockFirst,
} from "@/lib/storefront-stock";
import HomeClient from "./HomeClient";

export const dynamic = "force-dynamic";

async function getHomeData() {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [banners, recentNewArrivals, featuredProducts, newProducts, rawCategories] =
    await Promise.all([
      prisma.banner.findMany({
        where: { isActive: true },
        orderBy: [{ displayOrder: "asc" }, { id: "desc" }],
      }),
      findStorefrontProductsStockFirst({
        extraWhere: { publishedAt: { gte: sevenDaysAgo } },
        orderBy: { publishedAt: "desc" },
        take: 12,
      }),
      findStorefrontProductsStockFirst({
        orderBy: { id: "asc" },
        take: 12,
      }),
      findStorefrontProductsStockFirst({
        orderBy: { id: "desc" },
        take: 12,
      }),
      prisma.category.findMany({
        where: { isActive: true },
        orderBy: { displayOrder: "asc" },
        include: {
          products: {
            where: STOREFRONT_VISIBLE_WHERE,
            select: { mainImageUrl: true },
            take: 1,
            orderBy: { id: "desc" },
          },
        },
      }),
    ]);

  const categories = rawCategories.map((cat) => ({
    id: cat.id,
    codePrefix: cat.codePrefix,
    nameAr: cat.nameAr,
    nameEn: cat.nameEn,
    imageUrl: cat.imageUrl,
    previewImageUrl: cat.products?.[0]?.mainImageUrl ?? null,
    displayOrder: cat.displayOrder,
  }));

  return {
    banners,
    recentNewArrivals,
    featuredProducts,
    newProducts,
    categories,
  };
}

export default async function Home() {
  const data = await getHomeData();

  return (
    <HomeClient
      banners={data.banners}
      recentNewArrivals={data.recentNewArrivals}
      featuredProducts={data.featuredProducts}
      newProducts={data.newProducts}
      categories={data.categories}
    />
  );
}
