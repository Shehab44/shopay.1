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
  const activeStoreName = storeName || settings.storeName || "شركة النور";

  const handleShare = (e: React.MouseEvent) => {
    e.preventDefault();
    if (navigator.share) {
      navigator.share({
        title: activeStoreName,
        text: `تسوق أفضل المنتجات بأفضل الأسعار من ${activeStoreName}`,
        url: window.location.href,
      }).catch(console.error);
    }
  };

  const message = encodeURIComponent(`مرحباً، لدي استفسار بخصوص منتجات ${activeStoreName}.`);
  const whatsappLink = activeWhatsapp ? `https://wa.me/${activeWhatsapp}?text=${message}` : null;

  return (
    <div className="flex gap-3">
      <a
        href="#"
        onClick={handleShare}
        className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center hover:bg-[#5C4033] text-white transition-colors"
        aria-label="مشاركة"
      >
        <Share2 className="w-4 h-4" />
      </a>
      {whatsappLink && (
        <a
          href={whatsappLink}
          target="_blank"
          rel="noopener noreferrer"
          className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center hover:bg-[#B87333] text-white transition-colors"
          aria-label="واتساب"
        >
          <MessageCircle className="w-4 h-4" />
        </a>
      )}
    </div>
  );
}
