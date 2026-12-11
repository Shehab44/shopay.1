import React from "react";
import {
  OFFICIAL_FACEBOOK_URL,
  OFFICIAL_INSTAGRAM_URL,
  OFFICIAL_TIKTOK_URL,
  buildWhatsAppUrl,
  normalizeExternalUrl,
} from "@/lib/social-links";

export function WhatsAppIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  );
}

export function InstagramIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export function TikTokIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
    </svg>
  );
}

export function FacebookIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

export interface SocialLinksProps {
  whatsappNumber?: string | null;
  instagramUrl?: string | null;
  tiktokUrl?: string | null;
  facebookUrl?: string | null;
  variant?: "announcement" | "footer" | "mobile";
  className?: string;
}

export function SocialLinks({
  whatsappNumber,
  instagramUrl,
  tiktokUrl,
  facebookUrl,
  variant = "announcement",
  className = "",
}: SocialLinksProps) {
  const items = [
    {
      key: "whatsapp",
      label: "واتساب ALNOOR STORE",
      href: buildWhatsAppUrl(whatsappNumber),
      Icon: WhatsAppIcon,
    },
    {
      key: "instagram",
      label: "إنستغرام ALNOOR STORE",
      href: normalizeExternalUrl(instagramUrl, OFFICIAL_INSTAGRAM_URL),
      Icon: InstagramIcon,
    },
    {
      key: "tiktok",
      label: "تيك توك ALNOOR STORE",
      href: normalizeExternalUrl(tiktokUrl, OFFICIAL_TIKTOK_URL),
      Icon: TikTokIcon,
    },
    {
      key: "facebook",
      label: "فيسبوك ALNOOR STORE",
      href: normalizeExternalUrl(facebookUrl, OFFICIAL_FACEBOOK_URL),
      Icon: FacebookIcon,
    },
  ];

  const linkClass =
    variant === "footer"
      ? "w-9 h-9 rounded-full bg-[#FAF6F2] border border-[#E7E0D8] text-[#5C4033] hover:text-[#B87333] hover:border-[#B87333] hover:bg-white flex items-center justify-center transition-colors"
      : variant === "mobile"
      ? "w-9 h-9 rounded-full bg-white border border-stone-200/90 hover:border-[#B87333] hover:text-[#B87333] text-[#5C4033] flex items-center justify-center transition-colors"
      : "text-white opacity-90 hover:opacity-100 transition-opacity duration-150 inline-flex items-center justify-center";

  const iconClass = "w-4 h-4";

  return (
    <div
      className={`flex items-center ${
        variant === "announcement" ? "gap-3" : "gap-2.5"
      } ${className}`}
    >
      {items.map(({ key, label, href, Icon }) => (
        <a
          key={key}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={label}
          title={label}
          className={linkClass}
        >
          <Icon className={iconClass} />
        </a>
      ))}
    </div>
  );
}
