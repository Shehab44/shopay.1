import HeaderClient from "./HeaderClient";
import {
  getCachedHeaderCategories,
  hasActiveStorefrontOffers,
} from "@/lib/storefront-stock";
import type { PublicStoreSettings } from "@/lib/store-settings";

const DEFAULT_ANNOUNCEMENT =
  "توصيل سريع لكافة المناطق اللبنانية • أسعار منافسة وتشكيلة متجددة";

function splitAnnouncement(rawText: string): { badge: string; rest: string } {
  const clean = rawText.trim();
  if (!clean) {
    return {
      badge: "توصيل سريع",
      rest: "لكافة المناطق اللبنانية • أسعار منافسة وتشكيلة متجددة",
    };
  }

  if (clean.startsWith("توصيل سريع")) {
    const remainder = clean.slice("توصيل سريع".length).replace(/^[\s•|\-–]+/, "").trim();
    return {
      badge: "توصيل سريع",
      rest: remainder,
    };
  }

  const separatorMatch = clean.match(/^([^•|]{2,24})[•|](.+)$/);
  if (separatorMatch) {
    return {
      badge: separatorMatch[1].trim(),
      rest: separatorMatch[2].trim(),
    };
  }

  return {
    badge: "توصيل سريع",
    rest: clean,
  };
}

export default async function Header({
  settings,
}: {
  settings?: PublicStoreSettings;
}) {
  const [categoryTree, hasOffers] = await Promise.all([
    getCachedHeaderCategories(),
    hasActiveStorefrontOffers(),
  ]);

  const announcementText =
    !settings?.announcementText ||
    settings.announcementText === "توصيل سريع إلى كافة المناطق اللبنانية"
      ? DEFAULT_ANNOUNCEMENT
      : settings.announcementText;

  const { badge, rest } = splitAnnouncement(announcementText);

  return (
    <HeaderClient
      categories={categoryTree}
      hasOffers={hasOffers}
      announcementBadge={badge}
      announcementRest={rest}
      settings={settings}
    />
  );
}
