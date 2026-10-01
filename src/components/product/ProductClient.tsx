"use client";
import { useState } from "react";
import Image from "next/image";
import { Minus, Plus, Share2 } from "lucide-react";
import { useCartStore } from "@/lib/store/cartStore";
import { toast } from "sonner";
import { Prisma } from "@prisma/client";
import ProductImage from "@/components/ui/ProductImage";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import Link from "next/link";

type ProductWithCategory = Prisma.ProductGetPayload<{
  include: { category: true }
}>;

export default function ProductClient({ product }: { product: ProductWithCategory }) {
  const addItem = useCartStore((state) => state.addItem);
  const [quantity, setQuantity] = useState(1);

  const handleAddToCart = () => {
    addItem({
      productId: product.id,
      nameAr: product.nameAr,
      matCode: product.matCode,
      price: product.price,
      mainImageUrl: product.mainImageUrl || `/images/products/${product.matCode}.jpg`,
      quantity,
    });
    toast.success("تم إضافة المنتج إلى السلة بنجاح!");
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
          <div className="lg:col-span-5 bg-white rounded-3xl p-8 flex items-center justify-center border border-shopay-gray-light shadow-sm aspect-square relative">
            <ProductImage
              matCode={product.matCode}
              databaseImageUrl={product.mainImageUrl}
              alt={product.nameAr}
              fill
              className="object-contain hover:scale-105 transition-transform duration-500"
            />
          </div>

          {/* Product Details (Middle) */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            <div className="bg-white p-6 rounded-3xl border border-shopay-gray-light shadow-sm">
              <Link href={`/category/${product.category?.codePrefix || 'all'}`} className="text-shopay-purple font-bold text-sm mb-2 block hover:underline">
                {product.category?.nameAr || "قسم عام"}
              </Link>
              
              <h1 className="text-2xl md:text-3xl font-black text-shopay-black mb-4 leading-snug">
                {product.nameAr}
              </h1>

              <div className="flex items-baseline gap-2 mb-6">
                <span className="text-3xl font-black text-shopay-black">
                  {product.price.toFixed(2)}
                </span>
                <span className="text-lg font-bold text-shopay-black/70">{CURRENCY_SYMBOL}</span>
                <span className="text-sm text-shopay-black/40 mr-2">شامل ضريبة القيمة المضافة</span>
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
              
              {/* Quantity Selector */}
              <div className="flex items-center justify-center bg-shopay-gray-light rounded-full h-12 mb-4 border border-shopay-gray-light mt-4">
                <button 
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-12 h-full flex items-center justify-center text-shopay-black/50 hover:text-shopay-purple"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <div className="flex-1 text-center font-bold">{quantity}</div>
                <button 
                  onClick={() => setQuantity(quantity + 1)}
                  className="w-12 h-full flex items-center justify-center text-shopay-black/50 hover:text-shopay-purple"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-col gap-3 mb-6">
                <button 
                  onClick={handleAddToCart}
                  className="w-full bg-shopay-purple text-white h-12 rounded-full font-bold shadow-sm hover:bg-shopay-purple/90 transition-colors"
                >
                  أضف إلى السلة
                </button>
                <button 
                  onClick={() => {
                    handleAddToCart();
                    window.location.href = '/checkout';
                  }}
                  className="w-full bg-white text-shopay-purple border-2 border-shopay-purple h-12 rounded-full font-bold shadow-sm hover:bg-shopay-gray-light transition-colors"
                >
                  اشتر الآن
                </button>
              </div>

              <div className="space-y-4 border-t border-shopay-gray-light pt-6">
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(window.location.href);
                    toast.success("تم نسخ رابط المنتج");
                  }}
                  className="flex items-center justify-between w-full text-sm text-shopay-black/70 hover:text-shopay-purple font-medium"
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
