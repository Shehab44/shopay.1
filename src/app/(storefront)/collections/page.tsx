import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, ChevronLeft, Layers } from "lucide-react";
import {
  getCachedHeaderCategories,
  type HeaderCategoryNode,
} from "@/lib/storefront-stock";
import ProductImage from "@/components/ui/ProductImage";

export const metadata: Metadata = {
  title: "جميع الأقسام",
  description:
    "استعرض دليل جميع الأقسام والتصنيفات المتوفرة في متجر النور مع عدد الأصناف المتاحة في كل قسم بأسعار مفرق واضحة وتوصيل سريع في لبنان.",
  alternates: {
    canonical: "/collections",
  },
};

function sumTreeProducts(node: HeaderCategoryNode): number {
  let total = node.productCount;
  for (const child of node.children) {
    total += sumTreeProducts(child);
  }
  return total;
}

function countAllCategories(nodes: HeaderCategoryNode[]): number {
  let count = 0;
  for (const node of nodes) {
    count += 1 + countAllCategories(node.children);
  }
  return count;
}

export default async function CollectionsPage() {
  const categoryTree = await getCachedHeaderCategories();
  const totalCategories = countAllCategories(categoryTree);
  const totalProducts = categoryTree.reduce(
    (sum, node) => sum + sumTreeProducts(node),
    0
  );

  return (
    <div className="min-h-[75vh] py-8 sm:py-10 w-full overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4">
        {/* Page Header */}
        <section className="rounded-3xl bg-[#FAF6F2] border border-[#E7E0D8] p-6 sm:p-8 lg:p-10 mb-8">
          <nav
            aria-label="مسار التنقل"
            className="text-xs text-[#5C4033]/65 mb-3 flex items-center gap-1.5"
          >
            <Link
              href="/"
              className="hover:text-[#B87333] font-semibold transition-colors"
            >
              الرئيسية
            </Link>
            <ChevronLeft className="w-3.5 h-3.5 text-[#5C4033]/35" />
            <span className="text-[#5C4033] font-bold">جميع الأقسام</span>
          </nav>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#5C4033]">
                جميع الأقسام
              </h1>
              <p className="mt-2 text-sm text-[#5C4033]/75 max-w-xl leading-relaxed">
                تصفّح دليل أقسام متجر النور للوصول السريع إلى الأدوات المنزلية، المطبخ، الديكور، والإكسسوارات المتوفرة لدينا.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-white border border-[#E7E0D8] text-xs font-bold text-[#5C4033] tabular-nums">
                {totalCategories.toLocaleString("en-US")} قسم نشط
              </span>
              <span className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-white border border-[#E7E0D8] text-xs font-bold text-[#B87333] tabular-nums">
                {totalProducts.toLocaleString("en-US")} صنف متوفر
              </span>
              <Link
                href="/category/all"
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#5C4033] hover:bg-[#B87333] text-white text-xs font-bold transition-colors"
              >
                <span>عرض كل المنتجات</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* 6-Column Desktop Circular Category Directory Grid */}
        {categoryTree.length > 0 ? (
          <section aria-label="دليل الأقسام">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {categoryTree.map((cat) => {
                const count = sumTreeProducts(cat);
                const imgSrc = cat.imageUrl || cat.previewImageUrl;
                return (
                  <Link
                    key={cat.id}
                    href={`/category/${cat.codePrefix}`}
                    className="rounded-2xl bg-[#FAF6F2] border border-[#E7E0D8] p-4 text-center group hover:border-[#B87333]/60 hover:bg-white hover:shadow-md hover:shadow-[#5C4033]/8 transition-[border-color,background-color,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] flex flex-col items-center"
                  >
                    <div className="relative w-24 h-24 mx-auto rounded-full bg-[#F3EFEA] border border-[#E7E0D8]/70 overflow-hidden flex items-center justify-center shrink-0">
                      <div className="relative w-full h-full transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105 motion-reduce:transform-none">
                        <ProductImage
                          matCode={cat.codePrefix}
                          databaseImageUrl={imgSrc}
                          alt={cat.nameAr}
                          fill
                          sizes="96px"
                          className="object-cover"
                          fallbackIcon={
                            <Layers className="w-7 h-7 text-[#5C4033]/40" />
                          }
                        />
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-center gap-1 max-w-full">
                      <h2 className="text-sm font-bold text-[#5C4033] group-hover:text-[#B87333] line-clamp-2 leading-snug transition-colors">
                        {cat.nameAr}
                      </h2>
                      <ChevronLeft className="w-3.5 h-3.5 shrink-0 text-[#B87333] opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-[transform,opacity] duration-[180ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none" />
                    </div>

                    <p className="mt-1 text-[11px] font-semibold text-[#5C4033]/60 tabular-nums">
                      {count.toLocaleString("en-US")} صنف
                    </p>

                    {cat.children.length > 0 && (
                      <span className="mt-2 inline-flex items-center px-2 py-0.5 rounded-full bg-white border border-[#E7E0D8] text-[10px] font-bold text-[#B87333]">
                        {cat.children.length} أقسام فرعية
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </section>
        ) : (
          <div className="rounded-2xl bg-white border border-[#E7E0D8] py-16 px-6 text-center">
            <Layers className="w-10 h-10 text-[#B87333] mx-auto mb-3" />
            <p className="text-sm font-bold text-[#5C4033]">
              لا توجد أقسام نشطة حالياً.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
