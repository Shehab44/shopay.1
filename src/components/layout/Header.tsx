import Link from "next/link";
import { User, MapPin } from "lucide-react";
import MobileMenu, { type NavCategoryItem } from "./MobileMenu";
import Navbar from "./Navbar";
import { SocialLinks } from "./SocialIcons";
import prisma from "@/lib/db";
import CartIcon from "./CartIcon";
import SearchBar from "./SearchBar";
import BrandLogo from "@/components/BrandLogo";
import {
  STOREFRONT_VISIBLE_WHERE,
  hasActiveStorefrontOffers,
} from "@/lib/storefront-stock";
import type { PublicStoreSettings } from "@/lib/store-settings";

const DEFAULT_ANNOUNCEMENT =
  "توصيل سريع لكافة المناطق اللبنانية • أسعار جملة ومفرق";

export default async function Header({
  settings,
}: {
  settings?: PublicStoreSettings;
}) {
  const [rawCategories, hasOffers] = await Promise.all([
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: "asc" },
      include: {
        products: {
          where: STOREFRONT_VISIBLE_WHERE,
          select: { mainImageUrl: true },
          take: 1,
          orderBy: { id: "desc" },
        },
      },
    }),
    hasActiveStorefrontOffers(),
  ]);

  const categories: NavCategoryItem[] = rawCategories.map((cat) => ({
    id: cat.id,
    codePrefix: cat.codePrefix,
    nameAr: cat.nameAr,
    imageUrl: cat.imageUrl,
    previewImageUrl: cat.products?.[0]?.mainImageUrl ?? null,
  }));

  const announcementText =
    !settings?.announcementText ||
    settings.announcementText === "توصيل سريع إلى كافة المناطق اللبنانية"
      ? DEFAULT_ANNOUNCEMENT
      : settings.announcementText;

  return (
    <>
      {/* Thin Top Announcement Bar (#5C4033 Espresso + White Text + Verified Social Links) */}
      <div className="w-full bg-[#5C4033] text-white text-[11px] sm:text-xs font-semibold">
        <div className="container mx-auto px-4 py-2 flex flex-wrap items-center justify-center sm:justify-between gap-x-3 gap-y-1">
          {/* Store Location Tag (Desktop) */}
          <div className="hidden sm:flex items-center gap-1.5 text-white/80 text-[11px] shrink-0">
            <MapPin className="w-3.5 h-3.5 text-[#E5B887]" />
            <span>البقاع • عنجر</span>
          </div>

          <p className="text-center leading-snug">{announcementText}</p>

          {/* Verified Social Media Icons (WhatsApp, Instagram, TikTok, Facebook) */}
          <SocialLinks
            variant="announcement"
            whatsappNumber={settings?.whatsappNumber}
            instagramUrl={settings?.instagramUrl}
            tiktokUrl={settings?.tiktokUrl}
            facebookUrl={settings?.facebookUrl}
            className="shrink-0"
          />
        </div>
      </div>

      {/* Main Clean Sticky White Header */}
      <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur border-b border-stone-100">
        <div className="container mx-auto px-4">
          <div className="h-16 sm:h-[72px] flex items-center justify-between gap-2 sm:gap-4 lg:gap-8">
            {/* Start: Mobile Menu Button + ALNOOR STORE English Logo */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
              <MobileMenu categories={categories} hasOffers={hasOffers} />
              <Link
                href="/"
                className="inline-flex items-center shrink-0"
                aria-label="ALNOOR STORE"
              >
                <BrandLogo size="md" theme="light" />
              </Link>
            </div>

            {/* Center: Wide Pill Search Bar (Desktop) */}
            <div className="hidden lg:block flex-1 max-w-xl xl:max-w-2xl">
              <SearchBar />
            </div>

            {/* End: Store Location, Account, Cart Icons */}
            <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
              <Link
                href="/contact"
                aria-label="موقع المتجر"
                title="موقع المتجر"
                className="inline-flex items-center gap-1.5 p-2 sm:px-2.5 sm:py-2 rounded-full text-[#1C1917] hover:text-[#5C4033] hover:bg-[#F7F3EF] transition-colors"
              >
                <MapPin className="w-[21px] h-[21px] text-[#5C4033]" />
                <span className="hidden xl:inline text-xs font-bold">
                  موقع المتجر
                </span>
              </Link>

              <Link
                href="/account"
                aria-label="حسابي"
                title="حسابي"
                className="inline-flex items-center gap-1.5 p-2 sm:px-2.5 sm:py-2 rounded-full text-[#1C1917] hover:text-[#5C4033] hover:bg-[#F7F3EF] transition-colors"
              >
                <User className="w-[21px] h-[21px]" />
                <span className="hidden xl:inline text-xs font-bold">حسابي</span>
              </Link>

              <CartIcon />
            </div>
          </div>

          {/* Mobile Pill Search Bar */}
          <div className="lg:hidden pb-3 pt-0.5">
            <SearchBar />
          </div>
        </div>

        {/* Desktop Lightweight Text Navigation Row */}
        <Navbar categories={categories} hasOffers={hasOffers} />
      </header>
    </>
  );
}
