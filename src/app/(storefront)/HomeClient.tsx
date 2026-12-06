/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import Link from "next/link";
import ProductCard from "@/components/product/ProductCard";

export default function HomeClient({
  banners,
  recentNewArrivals = [],
  featuredProducts,
  newProducts,
  categories,
}: {
  banners: any[];
  recentNewArrivals?: any[];
  featuredProducts: any[];
  newProducts: any[];
  categories: any[];
}) {
  // Warm espresso, copper, and stone palette aligned to ALNOOR STORE identity
  const categoryTones = [
    "from-[#5C4033] to-[#1C1917]",
    "from-[#B87333] to-[#5C4033]",
    "from-[#463026] to-[#1C1917]",
    "from-[#7A5442] to-[#463026]",
    "from-[#1C1917] to-[#5C4033]",
  ];

  // Merge products for a general grid, keeping available products before out-of-stock products
  const allProducts = [...featuredProducts, ...newProducts]
    .reduce((acc, current) => {
      const exists = acc.find((item: any) => item.id === current.id);
      return exists ? acc : acc.concat([current]);
    }, [])
    .sort((a: any, b: any) => {
      const aAvail = a.stockQuantity > 0 || a.allowOutOfStockOrder ? 1 : 0;
      const bAvail = b.stockQuantity > 0 || b.allowOutOfStockOrder ? 1 : 0;
      return bAvail - aAvail;
    });

  return (
    <div className="flex flex-col gap-10 md:gap-14 pb-16 pt-5 min-h-screen">
      {/* 1. Main Banners Section */}
      {banners && banners.length > 0 && (
        <section className="container mx-auto px-4">
          <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-2">
            {banners.map((banner, idx) => (
              <Link
                key={banner.id}
                href={banner.linkUrl || "#"}
                className="w-full md:min-w-0 md:flex-1 shrink-0 snap-center block relative rounded-lg overflow-hidden border border-[#EAE4DC] bg-white"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={banner.imageUrl}
                  alt={`عرض ALNOOR STORE ${idx + 1}`}
                  className="w-full h-48 md:h-[400px] object-cover"
                />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 2. New Arrivals Section (Published in last 7 days only) */}
      {recentNewArrivals && recentNewArrivals.length > 0 && (
        <section className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl md:text-2xl font-extrabold text-[#1C1917] border-b-2 border-[#5C4033] inline-block pb-1.5">
              أصناف جديدة
            </h2>
            <span className="text-xs font-bold bg-[#FAF7F2] border border-[#EAE4DC] text-[#5C4033] px-3 py-1 rounded-md">
              وصلت خلال آخر 7 أيام
            </span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-5">
            {recentNewArrivals.map((product: any) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 3. Categories Grid */}
      <section className="container mx-auto px-4">
        <h2 className="text-xl md:text-2xl font-extrabold text-[#1C1917] mb-6 border-b-2 border-[#5C4033] inline-block pb-1.5">
          تسوق حسب القسم
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-5">
          {categories.map((cat, idx) => {
            const tone = categoryTones[idx % categoryTones.length];
            return (
              <Link
                key={cat.id}
                href={`/category/${cat.codePrefix}`}
                className="group relative block rounded-lg overflow-hidden aspect-[2/1] md:aspect-[2.4/1] border border-[#EAE4DC] bg-white transition-all hover:border-[#B87333]"
              >
                {cat.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={cat.imageUrl}
                    alt={cat.nameAr}
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className={`absolute inset-0 bg-gradient-to-r ${tone} opacity-90`} />
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/75 via-[#1C1917]/35 to-transparent" />

                <div className="absolute inset-0 flex items-center justify-center p-4">
                  <h3 className="text-white font-extrabold text-base md:text-xl text-center">
                    {cat.nameAr}
                  </h3>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 4. Products Grid */}
      {allProducts.length > 0 && (
        <section className="container mx-auto px-4">
          <h2 className="text-xl md:text-2xl font-extrabold text-[#1C1917] mb-6 border-b-2 border-[#B87333] inline-block pb-1.5">
            تصفح المنتجات
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-5">
            {allProducts.map((product: any) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
