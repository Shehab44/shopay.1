"use client";
import { useState } from "react";
import { Minus, Plus, Share2, MessageCircle } from "lucide-react";
import { useCartStore } from "@/lib/store/cartStore";
import { toast } from "sonner";
import { Prisma } from "@prisma/client";
import ProductImage from "@/components/ui/ProductImage";
import { CURRENCY_SYMBOL, buildWhatsAppInquiryUrl } from "@/lib/constants";
import { useStoreSettings } from "@/components/providers/StoreSettingsProvider";
import Link from "next/link";

type ProductWithCategory = Prisma.ProductGetPayload<{
  include: { category: true }
}>;

export default function ProductClient({ product }: { product: ProductWithCategory }) {
  const addItem = useCartStore((state) => state.addItem);
  const { whatsappNumber } = useStoreSettings();
  const [quantity, setQuantity] = useState(1);

  const isOutOfStock = product.stockQuantity <= 0 && !product.allowOutOfStockOrder;
  const maxOrderable = product.allowOutOfStockOrder ? undefined : product.stockQuantity;
  const whatsappUrl = buildWhatsAppInquiryUrl(product.nameAr, product.matCode, whatsappNumber);

  const handleAddToCart = (): boolean => {
    const res = addItem({
      productId: product.id,
      nameAr: product.nameAr,
      matCode: product.matCode,
      price: product.price,
      mainImageUrl: product.mainImageUrl || "",
      quantity,
      stockQuantity: product.stockQuantity,
      allowOutOfStockOrder: Boolean(product.allowOutOfStockOrder),
    });
    if (!res.ok) {
      toast.error(res.error || "تعذر إضافة المنتج إلى السلة");
      return false;
    }
    toast.success("تم إضافة المنتج إلى السلة بنجاح!");
    return true;
  };

  const handleIncreaseQty = () => {
    if (maxOrderable !== undefined && quantity >= maxOrderable) {
      toast.error(`الحد الأقصى المتاح في المخزون هو ${maxOrderable} قطعة`);
      return;
    }
    setQuantity(quantity + 1);
  };

  return (
    <div className="bg-shopay-gray-light min-h-screen py-8">
      <div className="container mx-auto px-4 max-w-7xl">
        
        {/* Breadcrumb */}
        <div className="text-sm text-shopay-black/50 mb-6 flex items-center gap-2">
          <Link href="/" className="hover:text-shopay-purple transition-colors">الصفحة الرئيسية</Link>
          <span>/</span>
          <Link href={`/category/${product.category?.codePrefix || 'all'}`} className="hover:text-shopay-purple transition-colors">{product.category?.nameAr || "قسم عام"}</Link>
          <span>/</span>
          <span className="text-shopay-black">{product.nameAr}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Main Image (Right Side in RTL) */}
          <div className="lg:col-span-5 bg-white rounded-3xl p-8 flex items-center justify-center border border-shopay-gray-light shadow-sm aspect-square relative overflow-hidden">
            {isOutOfStock && (
              <span className="absolute top-4 right-4 z-20 bg-shopay-black text-amber-400 text-sm font-extrabold px-4 py-1.5 rounded-full shadow-md">
                نفد من المخزون
              </span>
            )}
            <ProductImage
              matCode={product.matCode}
              databaseImageUrl={product.mainImageUrl}
              alt={product.nameAr}
              fill
              className={`object-contain hover:scale-105 transition-transform duration-500 ${isOutOfStock ? "opacity-75" : ""}`}
            />
          </div>

          {/* Product Details (Middle) */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            <div className="bg-white p-6 rounded-3xl border border-shopay-gray-light shadow-sm">
              <div className="flex items-center justify-between gap-2 mb-2">
                <Link href={`/category/${product.category?.codePrefix || 'all'}`} className="text-shopay-purple font-bold text-sm hover:underline">
                  {product.category?.nameAr || "قسم عام"}
                </Link>
                {isOutOfStock && (
                  <span className="bg-shopay-black text-amber-400 text-xs font-extrabold px-3 py-1 rounded-full">
                    نفد من المخزون
                  </span>
                )}
              </div>
              
              <h1 className="text-2xl md:text-3xl font-black text-shopay-black mb-2 leading-snug">
                {product.nameAr}
              </h1>

              <div className="text-xs text-shopay-black/50 font-mono mb-4">
                رمز المادة: {product.matCode}
              </div>

              <div className="flex flex-wrap items-baseline gap-2.5 mb-6 tabular-nums">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl font-black text-shopay-black">
                    {product.price.toFixed(2)}
                  </span>
                  <span className="text-lg font-bold text-shopay-black/70">{CURRENCY_SYMBOL}</span>
                </div>
                {product.compareAtPrice !== null &&
                  product.compareAtPrice !== undefined &&
                  product.compareAtPrice > product.price && (
                    <>
                      <span className="text-base font-bold text-stone-400 line-through">
                        {product.compareAtPrice.toFixed(2)} {CURRENCY_SYMBOL}
                      </span>
                      <span className="text-xs font-extrabold text-[#B87333] bg-[#B87333]/10 px-2.5 py-0.5 rounded-full">
                        -{Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)}%
                      </span>
                    </>
                  )}
                <span className="text-sm text-shopay-black/40 mr-1">شامل ضريبة القيمة المضافة</span>
              </div>

              {/* Description */}
              <div>
                <h3 className="font-bold text-lg mb-4 text-shopay-black border-b border-shopay-gray-light pb-2">الوصف</h3>
                <div className="text-shopay-black/70 leading-relaxed text-sm whitespace-pre-wrap">
                  {product.description || "لم يتم إضافة وصف مفصل لهذا المنتج بعد."}
                </div>
              </div>
            </div>
          </div>

          {/* Action Sidebar (Left Side in RTL) */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-3xl border border-shopay-gray-light shadow-sm p-6 sticky top-24">
              
              {isOutOfStock ? (
                <div className="flex flex-col gap-4 mb-6">
                  <div className="bg-amber-400/15 border border-amber-400/50 text-shopay-black rounded-2xl p-4 text-center">
                    <div className="font-black text-base mb-1">نفد من المخزون</div>
                    <p className="text-xs text-shopay-black/70">
                      هذا المنتج غير متوفر للطلب المباشر حالياً. يمكنك التواصل معنا للاستفسار عن توفره.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled
                    className="w-full bg-shopay-gray-light text-shopay-black/40 h-12 rounded-full font-bold cursor-not-allowed"
                  >
                    أضف إلى السلة (غير متوفر)
                  </button>

                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-shopay-black hover:bg-shopay-purple text-amber-400 hover:text-white h-12 px-4 rounded-full font-bold shadow-sm transition-colors flex items-center justify-center gap-2 text-sm text-center"
                  >
                    <MessageCircle className="w-5 h-5 shrink-0" />
                    <span>استفسر عن التوفر عبر واتساب</span>
                  </a>
                </div>
              ) : (
                <>
                  {/* Quantity Selector */}
                  <div className="flex items-center justify-center bg-shopay-gray-light rounded-full h-12 mb-4 border border-shopay-gray-light mt-4">
                    <button 
                      type="button"
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="w-12 h-full flex items-center justify-center text-shopay-black/50 hover:text-shopay-purple cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <div className="flex-1 text-center font-bold">{quantity}</div>
                    <button 
                      type="button"
                      onClick={handleIncreaseQty}
                      className="w-12 h-full flex items-center justify-center text-shopay-black/50 hover:text-shopay-purple cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-col gap-3 mb-6">
                    <button 
                      type="button"
                      onClick={handleAddToCart}
                      className="w-full bg-shopay-purple text-white h-12 rounded-full font-bold shadow-sm hover:bg-shopay-purple/90 transition-colors cursor-pointer"
                    >
                      أضف إلى السلة
                    </button>
                    <button 
                      type="button"
                      onClick={() => {
                        if (handleAddToCart()) {
                          window.location.href = '/checkout';
                        }
                      }}
                      className="w-full bg-white text-shopay-purple border-2 border-shopay-purple h-12 rounded-full font-bold shadow-sm hover:bg-shopay-gray-light transition-colors cursor-pointer"
                    >
                      اشتر الآن
                    </button>
                  </div>
                </>
              )}

              <div className="space-y-4 border-t border-shopay-gray-light pt-6">
                <button 
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(window.location.href);
                    toast.success("تم نسخ رابط المنتج");
                  }}
                  className="flex items-center justify-between w-full text-sm text-shopay-black/70 hover:text-shopay-purple font-medium cursor-pointer"
                >
                  <span>نسخ رابط المنتج للمشاركة</span>
                  <Share2 className="w-4 h-4" />
                </button>
              </div>

            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
