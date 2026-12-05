"use client";
import Link from "next/link";
import ProductCard from "@/components/product/ProductCard";

export default function HomeClient({ 
  banners,
  recentNewArrivals = [],
  featuredProducts, 
  newProducts,
  categories
}: { 
  banners: any[],
  recentNewArrivals?: any[],
  featuredProducts: any[], 
  newProducts: any[],
  categories: any[]
}) {
  
  // Custom color palette for categories adhering to Shopay identity
  const gradients = [
    "from-shopay-purple to-purple-900",
    "from-amber-400 to-amber-600",
    "from-shopay-black to-gray-800",
    "from-purple-600 to-shopay-purple",
    "from-amber-500 to-amber-700",
  ];

  // Merge products for a general grid, keeping available products before out-of-stock products
  const allProducts = [...featuredProducts, ...newProducts]
    .reduce((acc, current) => {
      const x = acc.find((item: any) => item.id === current.id);
      if (!x) {
        return acc.concat([current]);
      } else {
        return acc;
      }
    }, [])
    .sort((a: any, b: any) => {
      const aAvail = a.stockQuantity > 0 || a.allowOutOfStockOrder ? 1 : 0;
      const bAvail = b.stockQuantity > 0 || b.allowOutOfStockOrder ? 1 : 0;
      return bAvail - aAvail;
    });

  return (
    <div className="flex flex-col gap-10 md:gap-16 pb-16 pt-4 bg-shopay-gray-light/50 min-h-screen">
      
      {/* 1. Main Banners Section */}
      {banners && banners.length > 0 && (
        <section className="container mx-auto px-4">
          <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-2">
            {banners.map((banner, idx) => (
              <Link 
                key={banner.id} 
                href={banner.linkUrl || "#"} 
                className="w-full md:min-w-0 md:flex-1 shrink-0 snap-center block relative rounded-2xl md:rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-shadow"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img 
                  src={banner.imageUrl} 
                  alt={`Banner ${idx + 1}`} 
                  className="w-full h-48 md:h-[400px] object-cover"
                />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 2. New Arrivals Section (Published in last 7 days only - auto-hides when empty) */}
      {recentNewArrivals && recentNewArrivals.length > 0 && (
        <section className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-black text-shopay-black border-b-4 border-shopay-purple inline-block pb-2">
              أصناف جديدة
            </h2>
            <span className="text-xs font-bold bg-shopay-purple/10 text-shopay-purple px-3 py-1 rounded-full">
              وصلت خلال آخر 7 أيام
            </span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {recentNewArrivals.map((product: any) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 3. Categories Grid (Dynamic from DB) */}
      <section className="container mx-auto px-4">
        <h2 className="text-2xl font-black text-shopay-black mb-6 border-b-4 border-shopay-purple inline-block pb-2">
          تسوق حسب القسم
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
          {categories.map((cat, idx) => {
            const gradient = gradients[idx % gradients.length];
            return (
              <Link 
                key={cat.id} 
                href={`/category/${cat.codePrefix}`} 
                className="group relative block rounded-2xl md:rounded-3xl overflow-hidden aspect-[2/1] md:aspect-[2.5/1] shadow-sm hover:shadow-lg transition-all hover:-translate-y-1"
              >
                {/* Background Image if exists */}
                {cat.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img 
                    src={cat.imageUrl} 
                    alt={cat.nameAr} 
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className={`absolute inset-0 bg-gradient-to-r ${gradient} opacity-20 group-hover:opacity-30 transition-opacity`} />
                )}
                
                {/* Colorful Gradient Overlay */}
                <div className={`absolute inset-0 bg-gradient-to-t from-black/60 to-transparent mix-blend-multiply`} />
                <div className={`absolute inset-0 bg-gradient-to-r ${gradient} opacity-60`} />
                
                {/* Text */}
                <div className="absolute inset-0 flex items-center justify-center p-4">
                  <h3 className="text-white font-black text-lg md:text-2xl text-center shadow-black/50 drop-shadow-md">
                    {cat.nameAr}
                  </h3>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. Products Grid (No Horizontal Swipe) */}
      {allProducts.length > 0 && (
        <section className="container mx-auto px-4">
          <h2 className="text-2xl font-black text-shopay-black mb-6 border-b-4 border-amber-400 inline-block pb-2">
            تصفح المنتجات
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {allProducts.map((product: any) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

    </div>
  );
}
