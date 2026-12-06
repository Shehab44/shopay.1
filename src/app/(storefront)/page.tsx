import prisma from "@/lib/db";
import {
  STOREFRONT_VISIBLE_WHERE,
  findStorefrontProductsStockFirst,
  findStorefrontOfferProducts,
  findMostOrderedStorefrontProducts,
  findCategorySpotlight,
} from "@/lib/storefront-stock";
import HomeClient from "./HomeClient";

export const dynamic = "force-dynamic";

async function getHomeData() {
  const [
    banners,
    newestProducts,
    offerProducts,
    mostOrderedProducts,
    categorySpotlight,
    rawCategories,
  ] = await Promise.all([
    prisma.banner.findMany({
      where: { isActive: true },
      orderBy: [{ displayOrder: "asc" }, { id: "desc" }],
    }),
    findStorefrontProductsStockFirst({
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 8,
    }),
    findStorefrontOfferProducts(8),
    findMostOrderedStorefrontProducts(8),
    findCategorySpotlight(),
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
    newestProducts,
    offerProducts,
    mostOrderedProducts,
    categorySpotlight,
    categories,
  };
}

export default async function Home() {
  const data = await getHomeData();

  return (
    <HomeClient
      banners={data.banners}
      newestProducts={data.newestProducts}
      offerProducts={data.offerProducts}
      mostOrderedProducts={data.mostOrderedProducts}
      categorySpotlight={data.categorySpotlight}
      categories={data.categories}
    />
  );
}
