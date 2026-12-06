/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import Link from "next/link";
import { Layers, ArrowLeft, Tag } from "lucide-react";
import ProductCard from "@/components/product/ProductCard";
import BrandLogo from "@/components/BrandLogo";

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
    <div className="flex flex-col gap-8 sm:gap-10 md:gap-14 pb-16 min-h-screen w-full overflow-x-clip">
      {/* 1. Visual Category Bubbles Strip (Directly below Header) */}
      {categories && categories.length > 0 && (
        <section
          aria-label="تصفح الأقسام"
          className="w-full bg-white/90 border-b border-stone-100 py-4 sm:py-5"
        >
          <div className="container mx-auto px-4">
            <div className="flex items-start gap-3.5 sm:gap-6 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 snap-x snap-mandatory scroll-smooth">
              {categories.map((cat) => {
                const bubbleImage = cat.imageUrl || cat.previewImageUrl;
                return (
                  <Link
                    key={cat.id}
                    href={`/category/${cat.codePrefix}`}
                    className="group flex flex-col items-center shrink-0 w-[84px] sm:w-[100px] snap-start"
                  >
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-[#F7F3EF] border border-stone-200/80 group-hover:border-[#B87333] group-hover:shadow-md transition-all duration-300 overflow-hidden flex items-center justify-center p-1">
                      {bubbleImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={bubbleImage}
                          alt={cat.nameAr}
                          loading="lazy"
                          className="w-full h-full rounded-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full rounded-full bg-[#FAF7F2] flex items-center justify-center">
                          <Layers className="w-7 h-7 text-[#5C4033]/70 group-hover:text-[#B87333] transition-colors" />
                        </div>
                      )}
                    </div>
                    <span className="mt-2 text-[11.5px] sm:text-[13px] font-bold text-[#1C1917] group-hover:text-[#5C4033] text-center leading-snug line-clamp-2 transition-colors">
                      {cat.nameAr}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 2. Responsive Main Hero / Banners Section */}
      <section className="container mx-auto px-4">
        {banners && banners.length > 0 ? (
          <div className="flex gap-3 sm:gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar">
            {banners.map((banner, idx) => (
              <Link
                key={banner.id}
                href={banner.linkUrl || "/category/all"}
                className="w-full md:min-w-0 md:flex-1 shrink-0 snap-center block relative rounded-xl sm:rounded-2xl overflow-hidden border border-stone-200/80 bg-[#F7F3EF]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={banner.imageUrl}
                  alt={`عرض ALNOOR STORE ${idx + 1}`}
                  className="w-full h-auto max-h-[220px] sm:max-h-[340px] md:max-h-[420px] object-cover block"
                />
              </Link>
            ))}
          </div>
        ) : (
          <div className="relative rounded-2xl overflow-hidden border border-stone-200/80 bg-gradient-to-bl from-[#FAF7F2] via-white to-[#F7F3EF] px-5 py-7 sm:px-8 sm:py-10 md:px-12 md:py-12">
            <div className="max-w-2xl flex flex-col items-start gap-4 sm:gap-5">
              {/* English-only ALNOOR STORE Logo with zero adjacent Arabic brand label */}
              <BrandLogo size="md" theme="light" />

              <h1 className="text-xl sm:text-3xl md:text-4xl font-extrabold text-[#1C1917] leading-snug">
                كل ما يحتاجه منزلك وعائلتك بأفضل أسعار المفرق والجملة
              </h1>

              <p className="text-xs sm:text-sm md:text-base text-[#57534E] leading-relaxed">
                تشكيلة متجددة من الأدوات المنزلية، الأجهزة الكهربائية، ومستلزمات العائلة مع توصيل سريع لكافة المناطق اللبنانية.
              </p>

              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
                <Link
                  href="/category/all"
                  className="inline-flex items-center gap-2 bg-[#5C4033] hover:bg-[#463026] text-white text-xs sm:text-sm font-bold px-5 py-2.5 sm:px-6 sm:py-3 rounded-full transition-colors"
                >
                  <span>تصفح المنتجات</span>
                  <ArrowLeft className="w-4 h-4" />
                </Link>
                <Link
                  href="/category/all?max=10"
                  className="inline-flex items-center gap-1.5 bg-white hover:bg-[#F7F3EF] text-[#B87333] border border-[#B87333]/40 text-xs sm:text-sm font-extrabold px-5 py-2.5 sm:px-6 sm:py-3 rounded-full transition-colors"
                >
                  <Tag className="w-4 h-4" />
                  <span>عروض تحت الـ $10</span>
                </Link>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 3. New Arrivals Section (Published in last 7 days only) */}
      {recentNewArrivals && recentNewArrivals.length > 0 && (
        <section className="container mx-auto px-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5 sm:mb-6">
            <h2 className="text-lg sm:text-xl md:text-2xl font-extrabold text-[#1C1917] border-b-2 border-[#5C4033] inline-block pb-1.5">
              أصناف جديدة
            </h2>
            <span className="text-[11px] sm:text-xs font-bold bg-[#F7F3EF] border border-stone-200/80 text-[#5C4033] px-3 py-1 rounded-full">
              وصلت خلال آخر 7 أيام
            </span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
            {recentNewArrivals.map((product: any) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 4. Featured Products Grid */}
      {allProducts.length > 0 && (
        <section className="container mx-auto px-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5 sm:mb-6">
            <h2 className="text-lg sm:text-xl md:text-2xl font-extrabold text-[#1C1917] border-b-2 border-[#B87333] inline-block pb-1.5">
              تصفح المنتجات
            </h2>
            <Link
              href="/category/all"
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#5C4033] hover:text-[#B87333] transition-colors"
            >
              <span>عرض الكل</span>
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
            {allProducts.map((product: any) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 5. Categories Showcase Grid */}
      {categories && categories.length > 0 && (
        <section className="container mx-auto px-4">
          <h2 className="text-lg sm:text-xl md:text-2xl font-extrabold text-[#1C1917] mb-5 sm:mb-6 border-b-2 border-[#5C4033] inline-block pb-1.5">
            تسوق حسب القسم
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
            {categories.map((cat, idx) => {
              const tone = categoryTones[idx % categoryTones.length];
              const cardImage = cat.imageUrl || cat.previewImageUrl;
              return (
                <Link
                  key={cat.id}
                  href={`/category/${cat.codePrefix}`}
                  className="group relative block rounded-xl overflow-hidden aspect-[2/1] md:aspect-[2.4/1] border border-stone-200/80 bg-white transition-all hover:border-[#B87333]"
                >
                  {cardImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={cardImage}
                      alt={cat.nameAr}
                      loading="lazy"
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div
                      className={`absolute inset-0 bg-gradient-to-r ${tone} opacity-90`}
                    />
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/75 via-[#1C1917]/35 to-transparent" />

                  <div className="absolute inset-0 flex items-center justify-center p-3 sm:p-4">
                    <h3 className="text-white font-extrabold text-sm sm:text-base md:text-lg text-center leading-snug">
                      {cat.nameAr}
                    </h3>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
