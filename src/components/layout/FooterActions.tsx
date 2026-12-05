"use client";
import { Share2, MessageCircle } from "lucide-react";
import { useStoreSettings } from "@/components/providers/StoreSettingsProvider";

export default function FooterActions({
  whatsappNumber,
  storeName,
}: {
  whatsappNumber?: string;
  storeName?: string;
}) {
  const settings = useStoreSettings();
  const activeWhatsapp = (whatsappNumber || settings.whatsappNumber || "").replace(/[^\d]/g, "");
  const activeStoreName = storeName || settings.storeName || "SHOPAY";

  const handleShare = (e: React.MouseEvent) => {
    e.preventDefault();
    if (navigator.share) {
      navigator.share({
        title: activeStoreName,
        text: `تسوق أفضل المنتجات بأفضل الأسعار على ${activeStoreName}`,
        url: window.location.href,
      }).catch(console.error);
    }
  };

  const message = encodeURIComponent(`مرحباً، لدي استفسار بخصوص متجر ${activeStoreName}.`);
  const whatsappLink = activeWhatsapp ? `https://wa.me/${activeWhatsapp}?text=${message}` : null;

  return (
    <div className="flex gap-4">
      <a href="#" onClick={handleShare} className="w-10 h-10 rounded-full bg-shopay-white/10 flex items-center justify-center hover:bg-shopay-purple transition-colors" aria-label="مشاركة">
        <Share2 className="w-5 h-5" />
      </a>
      {whatsappLink && (
        <a href={whatsappLink} target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-shopay-white/10 flex items-center justify-center hover:bg-shopay-purple transition-colors" aria-label="واتساب">
          <MessageCircle className="w-5 h-5" />
        </a>
      )}
    </div>
  );
}
