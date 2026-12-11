"use client";

import { WhatsAppIcon } from "@/components/layout/SocialIcons";
import { useStoreSettings } from "@/components/providers/StoreSettingsProvider";
import { buildWhatsAppUrl } from "@/lib/social-links";

export default function FloatingWhatsApp() {
  const { whatsappNumber } = useStoreSettings();
  const href = buildWhatsAppUrl(
    whatsappNumber,
    "مرحباً، أود الاستفسار عن منتجات متجر النور (ALNOOR STORE)."
  );

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="تواصل عبر واتساب"
      title="تواصل عبر واتساب"
      className="fixed bottom-5 left-5 z-40 w-13 h-13 rounded-full bg-[#25D366] text-white shadow-xl hover:scale-105 active:scale-95 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transform-none flex items-center justify-center"
    >
      <WhatsAppIcon className="w-6 h-6" />
    </a>
  );
}
