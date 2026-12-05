"use client";
import Link from "next/link";
import { Plus, MessageCircle } from "lucide-react";
import ProductImage from "../ui/ProductImage";
import { CURRENCY_SYMBOL, buildWhatsAppInquiryUrl } from "@/lib/constants";
import { useStoreSettings } from "@/components/providers/StoreSettingsProvider";
import { useCartStore } from "@/lib/store/cartStore";
import { toast } from "sonner";
import { Prisma } from "@prisma/client";

type ProductCardProps = {
  product: Prisma.ProductGetPayload<{}>;
};

export default function ProductCard({ product }: ProductCardProps) {
  const addItem = useCartStore((state) => state.addItem);
  const { whatsappNumber } = useStoreSettings();
  const isOutOfStock = product.stockQuantity <= 0 && !product.allowOutOfStockOrder;
  const whatsappUrl = buildWhatsAppInquiryUrl(product.nameAr, product.matCode, whatsappNumber);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const res = addItem({
      productId: product.id,
      nameAr: product.nameAr,
      matCode: product.matCode,
      price: product.price,
      mainImageUrl: product.mainImageUrl || "",
      quantity: 1,
      stockQuantity: product.stockQuantity,
      allowOutOfStockOrder: Boolean(product.allowOutOfStockOrder),
    });
    if (!res.ok) {
      toast.error(res.error || "تعذر إضافة المنتج للسلة");
      return;
    }
    toast.success("تم إضافة المنتج للسلة");
  };

  const handleWhatsAppInquiry = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <Link href={`/product/${product.matCode}`} className="group block bg-white rounded-2xl p-4 transition-all duration-300 hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] border border-transparent hover:border-shopay-gray-light relative h-full flex flex-col">

      {/* Out-of-Stock Badge */}
      {isOutOfStock && (
        <span className="absolute top-3 right-3 z-20 bg-shopay-black text-amber-400 text-xs font-extrabold px-3 py-1 rounded-full shadow-md">
          نفد من المخزون
        </span>
      )}

      {/* Image */}
      <div className="relative w-full aspect-square mb-4 overflow-hidden rounded-xl bg-shopay-gray-light flex items-center justify-center">
        <div className={`w-full h-full transition-transform duration-500 group-hover:scale-110 ${isOutOfStock ? "opacity-75" : ""}`}>
          <ProductImage
            matCode={product.matCode}
            databaseImageUrl={product.mainImageUrl}
            alt={product.nameAr}
            fill
            className="object-contain p-4"
          />
        </div>
      </div>

      {/* Info */}
      <div className="flex flex-col flex-1 text-center">
        <h3 className="font-bold text-shopay-black text-sm md:text-base leading-tight mb-2 line-clamp-2 transition-colors group-hover:text-shopay-purple">
          {product.nameAr}
        </h3>
        <div className="mt-auto pt-2 flex items-center justify-center gap-1">
          <span className="font-black text-shopay-black text-lg">
            {product.price.toFixed(2)}
          </span>
          <span className="font-bold text-shopay-black/50 text-sm">{CURRENCY_SYMBOL}</span>
        </div>

        {/* Out-of-stock WhatsApp Inquiry Button */}
        {isOutOfStock && (
          <button
            type="button"
            onClick={handleWhatsAppInquiry}
            className="mt-3 w-full py-2 px-3 rounded-xl bg-shopay-black text-amber-400 hover:bg-shopay-purple hover:text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors z-10 cursor-pointer"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>استفسر عن التوفر عبر واتساب</span>
          </button>
        )}
      </div>

      {/* Add to Cart Floating Button (Only when available) */}
      {!isOutOfStock && (
        <button 
          type="button"
          onClick={handleAddToCart}
          aria-label="أضف إلى السلة"
          className="absolute bottom-4 left-4 w-10 h-10 bg-shopay-purple text-white rounded-full flex items-center justify-center shadow-md hover:scale-110 active:scale-95 transition-transform z-10 cursor-pointer"
        >
          <Plus className="w-5 h-5" />
        </button>
      )}
    </Link>
  );
}
