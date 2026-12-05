/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { ShoppingCart, MessageCircle } from 'lucide-react';
import { useCartStore } from '@/lib/store/cartStore';
import { buildWhatsAppInquiryUrl } from '@/lib/constants';
import { useStoreSettings } from '@/components/providers/StoreSettingsProvider';
import { toast } from 'sonner';

export default function AddToCartButton({ product }: { product: any }) {
  const addItem = useCartStore((state) => state.addItem);
  const { whatsappNumber } = useStoreSettings();
  const isOutOfStock = product.stockQuantity <= 0 && !product.allowOutOfStockOrder;

  const handleAdd = () => {
    const res = addItem({
      productId: product.id,
      nameAr: product.nameAr,
      matCode: product.matCode,
      price: product.price,
      mainImageUrl: product.mainImageUrl || '',
      quantity: 1,
      stockQuantity: product.stockQuantity,
      allowOutOfStockOrder: Boolean(product.allowOutOfStockOrder),
    });
    if (!res.ok) {
      toast.error(res.error || 'تعذر إضافة المنتج للسلة');
      return;
    }
    toast.success("تم إضافة المنتج للسلة بنجاح!");
  };

  if (product.price <= 0) {
    return (
      <button 
        disabled
        className="px-3 py-1 rounded text-xs font-bold bg-shopay-gray-light text-shopay-black/50 cursor-not-allowed"
      >
        غير متوفر للبيع
      </button>
    );
  }

  if (isOutOfStock) {
    return (
      <a
        href={buildWhatsAppInquiryUrl(product.nameAr, product.matCode, whatsappNumber)}
        target="_blank"
        rel="noopener noreferrer"
        className="px-3 py-1.5 rounded-full text-xs font-bold bg-shopay-black text-amber-400 hover:bg-shopay-purple hover:text-white transition-colors inline-flex items-center gap-1.5"
      >
        <MessageCircle className="w-4 h-4" />
        <span>استفسر عن التوفر عبر واتساب</span>
      </a>
    );
  }

  return (
    <button 
      onClick={handleAdd}
      className="w-10 h-10 rounded-full bg-shopay-gray-light flex items-center justify-center text-shopay-black hover:bg-shopay-gradient hover:text-shopay-white transition-all duration-300 shadow-sm active:scale-95" 
      aria-label="أضف للسلة"
    >
      <ShoppingCart className="w-5 h-5" />
    </button>
  );
}
