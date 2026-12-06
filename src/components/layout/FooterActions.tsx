"use client";

import { Share2 } from "lucide-react";
import { useStoreSettings } from "@/components/providers/StoreSettingsProvider";
import { SocialLinks } from "./SocialIcons";
import { toast } from "sonner";

export default function FooterActions({
  whatsappNumber,
  instagramUrl,
  tiktokUrl,
  facebookUrl,
  storeName,
}: {
  whatsappNumber?: string;
  instagramUrl?: string;
  tiktokUrl?: string;
  facebookUrl?: string;
  storeName?: string;
}) {
  const settings = useStoreSettings();
  const activeStoreName = storeName || settings.storeName || "ALNOOR STORE";

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: activeStoreName,
          text: `تسوق أفضل المنتجات بأفضل الأسعار من ${activeStoreName}`,
          url: window.location.href,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href);
        toast.success("تم نسخ رابط المتجر");
      }
    } catch {
      // Ignore user cancellation of native share dialog
    }
  };

  return (
    <div className="flex items-center flex-wrap gap-2.5">
      <SocialLinks
        variant="footer"
        whatsappNumber={whatsappNumber || settings.whatsappNumber}
        instagramUrl={instagramUrl || settings.instagramUrl}
        tiktokUrl={tiktokUrl || settings.tiktokUrl}
        facebookUrl={facebookUrl || settings.facebookUrl}
      />
      <button
        type="button"
        onClick={handleShare}
        className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center hover:bg-[#5C4033] text-white transition-colors cursor-pointer"
        aria-label="مشاركة رابط المتجر"
        title="مشاركة رابط المتجر"
      >
        <Share2 className="w-4 h-4" />
      </button>
    </div>
  );
}
