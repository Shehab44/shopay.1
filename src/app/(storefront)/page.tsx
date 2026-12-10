import {
  getCachedActiveBanners,
  getCachedStorefrontCategories,
  findStorefrontProductsStockFirst,
  findStorefrontOfferProducts,
  findMostOrderedStorefrontProducts,
  findCategorySpotlight,
} from "@/lib/storefront-stock";
import HomeClient from "./HomeClient";

export const dynamic = "force-dynamic";

async function getHomeData() {
  const [
    rawBanners,
    newestProducts,
    offerProducts,
    mostOrderedProducts,
    categorySpotlight,
    categories,
  ] = await Promise.all([
    getCachedActiveBanners(),
    findStorefrontProductsStockFirst({
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 8,
    }),
    findStorefrontOfferProducts(8),
    findMostOrderedStorefrontProducts(8),
    findCategorySpotlight(),
    getCachedStorefrontCategories(),
  ]);

  const banners = rawBanners.map((b) => ({
    id: b.id,
    title: b.title,
    imageUrl: b.imageUrl,
    mobileImageUrl: b.mobileImageUrl,
    linkUrl: b.linkUrl,
    displayOrder: b.displayOrder,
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
