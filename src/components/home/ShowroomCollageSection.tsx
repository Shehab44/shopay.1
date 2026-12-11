"use client";

import Link from "next/link";
import {
  MapPin,
  MessageCircle,
  ShoppingBag,
  Sparkles,
  Store,
  Home as HomeIcon,
} from "lucide-react";
import ProductImage from "@/components/ui/ProductImage";
import { useStoreSettings } from "@/components/providers/StoreSettingsProvider";
import { buildWhatsAppUrl, normalizeHref } from "@/lib/social-links";
import type { HomeBannerData, HomeSectionData } from "./types";

interface ShowroomCollageSectionProps {
  section: HomeSectionData;
  banner: HomeBannerData | null;
}

const DECORATIVE_CARDS = [
  { icon: Store, label: "صالة العرض" },
  { icon: HomeIcon, label: "أدوات منزلية" },
  { icon: Sparkles, label: "تشكيلة متجددة" },
  { icon: ShoppingBag, label: "استلام مباشر" },
] as const;

function CollagePhotoCard({
  imageUrl,
  index,
  tiltClass,
}: {
  imageUrl: string | null;
  index: number;
  tiltClass: string;
}) {
  const fallback = DECORATIVE_CARDS[index % DECORATIVE_CARDS.length];
  const FallbackIcon = fallback.icon;

  return (
    <div
      className={`w-36 h-44 rounded-2xl bg-white p-1.5 shadow-lg border border-[#E7E0D8] overflow-hidden transition-transform duration-[220ms] ease-[cubic-bezier(0.16,1,0.3,1)] hover:rotate-0 hover:scale-[1.03] motion-reduce:transition-none motion-reduce:transform-none ${tiltClass}`}
    >
      <div className="relative w-full h-full rounded-xl overflow-hidden bg-[#F3EFEA]">
        {imageUrl ? (
          <ProductImage
            databaseImageUrl={imageUrl}
            alt={`معرض متجر النور في عنجر — صورة ${index + 1}`}
            fill
            sizes="144px"
            className="object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#F3EFEA] to-[#5C4033]/8 text-[#5C4033]/60 px-2 text-center">
            <span className="w-10 h-10 rounded-xl bg-white/90 border border-[#E7E0D8] flex items-center justify-center text-[#B87333]">
              <FallbackIcon className="w-5 h-5" />
            </span>
            <span className="text-[11px] font-bold text-[#5C4033]/75">
              {fallback.label}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ShowroomCollageSection({
  section,
  banner,
}: ShowroomCollageSectionProps) {
  const { storeAddress, whatsappNumber } = useStoreSettings();

  const rawImages = banner?.collageImages || [];
  const slots: Array<string | null> = [
    rawImages[0] ?? banner?.imageUrl ?? null,
    rawImages[1] ?? null,
    rawImages[2] ?? null,
    rawImages[3] ?? null,
  ];
  // Avoid repeating banner.imageUrl if collageImages itself was empty and imageUrl was empty string
  const normalizedSlots = slots.map((u) => (u && u.trim() ? u.trim() : null));

  const title =
    banner?.title?.trim() ||
    section.titleAr?.trim() ||
    "تفضلوا بزيارة معرض متجر النور في عنجر";
  const subtitle = banner?.subtitle?.trim() || section.subtitleAr?.trim() || "";
  const primaryCtaLabel =
    banner?.ctaText?.trim() ||
    section.config.ctaLabel?.trim() ||
    "موقع المعرض والتواصل";
  const primaryHref = normalizeHref(
    banner?.linkUrl || section.config.ctaHref,
    "/contact"
  );
  const whatsappUrl = buildWhatsAppUrl(
    whatsappNumber,
    "مرحباً، أود الاستفسار عن موقع وساعات عمل معرض متجر النور في عنجر."
  );

  return (
    <section aria-label={title} className="w-full">
      <div className="max-w-7xl mx-auto px-4">
        <div className="rounded-3xl bg-[#FAF6F2] border border-[#E7E0D8] px-6 py-12 lg:py-16 relative overflow-hidden">
          {/* Right-Edge Tilted Collage Pair (Desktop lg+) */}
          <div
            aria-hidden="true"
            className="hidden lg:flex flex-col gap-4 absolute right-6 xl:right-10 top-1/2 -translate-y-1/2 z-0"
          >
            <CollagePhotoCard
              imageUrl={normalizedSlots[0]}
              index={0}
              tiltClass="-rotate-6"
            />
            <CollagePhotoCard
              imageUrl={normalizedSlots[1]}
              index={1}
              tiltClass="rotate-3 mr-6"
            />
          </div>

          {/* Left-Edge Tilted Collage Pair (Desktop lg+) */}
          <div
            aria-hidden="true"
            className="hidden lg:flex flex-col gap-4 absolute left-6 xl:left-10 top-1/2 -translate-y-1/2 z-0"
          >
            <CollagePhotoCard
              imageUrl={normalizedSlots[2]}
              index={2}
              tiltClass="rotate-6"
            />
            <CollagePhotoCard
              imageUrl={normalizedSlots[3]}
              index={3}
              tiltClass="-rotate-3 ml-6"
            />
          </div>

          {/* Centered Invitation Content */}
          <div className="max-w-lg mx-auto text-center relative z-10">
            <span className="inline-flex items-center gap-1.5 bg-white text-[#B87333] border border-[#E7E0D8] rounded-full px-4 py-1 text-xs font-bold shadow-2xs">
              <Store className="w-3.5 h-3.5" />
              <span>معرض متجر النور • عنجر</span>
            </span>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#5C4033] mt-3 leading-snug">
              {title}
            </h2>

            {subtitle && (
              <p className="text-sm text-[#5C4033]/80 mt-2 leading-relaxed">
                {subtitle}
              </p>
            )}

            <p className="inline-flex items-center justify-center gap-1.5 text-sm text-[#5C4033]/75 mt-2 font-semibold">
              <MapPin className="w-4 h-4 text-[#B87333] shrink-0" />
              <span>{storeAddress}</span>
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href={primaryHref}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#5C4033] hover:bg-[#4A3328] text-white px-6 py-3 text-sm font-bold shadow-sm transition-colors duration-150"
              >
                <MapPin className="w-4 h-4" />
                <span>{primaryCtaLabel}</span>
              </Link>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-white border border-[#5C4033]/25 text-[#5C4033] hover:border-[#5C4033] hover:bg-[#FAF6F2] px-6 py-3 text-sm font-bold transition-colors duration-150"
              >
                <MessageCircle className="w-4 h-4 text-[#B87333]" />
                <span>تواصل عبر واتساب</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
