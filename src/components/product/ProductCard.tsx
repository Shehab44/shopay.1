"use client";
import Link from "next/link";
import { Plus, MessageCircle } from "lucide-react";
import ProductImage from "../ui/ProductImage";
import { CURRENCY_SYMBOL, buildWhatsAppInquiryUrl } from "@/lib/constants";
import { useStoreSettings } from "@/components/providers/StoreSettingsProvider";
import { useCartStore } from "@/lib/store/cartStore";
import { toast } from "sonner";
import type { Product } from "@prisma/client";

type ProductCardProps = {
  product: Pick<
    Product,
    | "id"
    | "nameAr"
    | "matCode"
    | "price"
    | "mainImageUrl"
    | "stockQuantity"
    | "allowOutOfStockOrder"
  > & {
    compareAtPrice?: number | null;
  };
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
    <Link
      href={`/product/${product.matCode}`}
      className="group bg-white rounded-lg p-3.5 transition-all duration-200 border border-[#EAE4DC] hover:border-[#B87333]/70 hover:shadow-[0_6px_20px_rgba(28,25,23,0.06)] relative h-full flex flex-col"
    >
      {/* Out-of-Stock Badge */}
      {isOutOfStock && (
        <span className="absolute top-3 right-3 z-20 bg-[#1C1917] text-[#FAF7F2] text-[11px] font-bold px-2.5 py-1 rounded-md border border-[#B87333]/50">
          نفد من المخزون
        </span>
      )}

      {/* Framed Product Image Container — preserves aspect ratio without cropping borders */}
      <div className="relative w-full aspect-square mb-3.5 overflow-hidden rounded-md bg-[#FAF7F2] border border-[#EAE4DC]/70 flex items-center justify-center">
        <div
          className={`relative w-full h-full transition-transform duration-300 group-hover:scale-[1.03] ${
            isOutOfStock ? "opacity-75" : ""
          }`}
        >
          <ProductImage
            matCode={product.matCode}
            databaseImageUrl={product.mainImageUrl}
            alt={product.nameAr}
            fill
            className="object-contain p-2.5"
          />
        </div>
      </div>

      {/* Info */}
      <div className="flex flex-col flex-1 text-center">
        <h3 className="font-bold text-[#1C1917] text-sm md:text-[15px] leading-snug mb-2 line-clamp-2 transition-colors group-hover:text-[#5C4033]">
          {product.nameAr}
        </h3>
        <div className="mt-auto pt-2 flex items-baseline justify-center gap-2 tabular-nums">
          <div className="flex items-center gap-1">
            <span className="font-extrabold text-[#5C4033] text-lg">
              {product.price.toFixed(2)}
            </span>
            <span className="font-bold text-[#57534E] text-sm">{CURRENCY_SYMBOL}</span>
          </div>
          {product.compareAtPrice !== null &&
            product.compareAtPrice !== undefined &&
            product.compareAtPrice > product.price && (
              <span className="text-xs font-semibold text-stone-400 line-through">
                {product.compareAtPrice.toFixed(2)} {CURRENCY_SYMBOL}
              </span>
            )}
        </div>

        {/* Out-of-stock WhatsApp Inquiry Button */}
        {isOutOfStock && (
          <button
            type="button"
            onClick={handleWhatsAppInquiry}
            className="mt-3 w-full py-2 px-3 rounded-lg bg-[#1C1917] text-[#FAF7F2] hover:bg-[#5C4033] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors z-10 cursor-pointer"
          >
            <MessageCircle className="w-4 h-4 shrink-0 text-[#B87333]" />
            <span>استفسر عن التوفر عبر واتساب</span>
          </button>
        )}
      </div>

      {/* Add to Cart Button */}
      {!isOutOfStock && (
        <button
          type="button"
          onClick={handleAddToCart}
          aria-label="أضف إلى السلة"
          className="absolute bottom-3.5 left-3.5 w-9 h-9 bg-[#5C4033] hover:bg-[#463026] text-white rounded-lg flex items-center justify-center active:scale-95 transition-all z-10 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
        </button>
      )}
    </Link>
  );
}
