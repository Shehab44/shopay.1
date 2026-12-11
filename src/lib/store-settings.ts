import { cache } from "react";
import prisma from "@/lib/db";
import {
  OFFICIAL_FACEBOOK_URL,
  OFFICIAL_INSTAGRAM_URL,
  OFFICIAL_TIKTOK_URL,
  OFFICIAL_WHATSAPP_NUMBER,
  cleanWhatsAppDigits,
  normalizeExternalUrl,
} from "@/lib/social-links";

export interface StoreSettingsData {
  storeName: string;
  storeAddress: string;
  whatsappNumber: string;
  instagramUrl: string;
  tiktokUrl: string;
  facebookUrl: string;
  manaraMarkupPercent: number;
  defaultShippingFee: number;
  announcementText: string;
}

export interface PublicStoreSettings {
  storeName: string;
  storeAddress: string;
  whatsappNumber: string;
  instagramUrl: string;
  tiktokUrl: string;
  facebookUrl: string;
  defaultShippingFee: number;
  announcementText: string;
}

const envWhatsapp = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "").replace(
  /[^\d]/g,
  ""
);

export const DEFAULT_STORE_SETTINGS: StoreSettingsData = {
  storeName: "متجر النور",
  storeAddress: "لبنان / البقاع / عنجر / الطريق العام / بجانب حي الفردوس",
  whatsappNumber:
    envWhatsapp && envWhatsapp !== "96181473454"
      ? envWhatsapp
      : OFFICIAL_WHATSAPP_NUMBER,
  instagramUrl: OFFICIAL_INSTAGRAM_URL,
  tiktokUrl: OFFICIAL_TIKTOK_URL,
  facebookUrl: OFFICIAL_FACEBOOK_URL,
  manaraMarkupPercent: Number.isFinite(Number(process.env.MANARA_MARKUP_PERCENT))
    ? Number(process.env.MANARA_MARKUP_PERCENT)
    : 30,
  defaultShippingFee: 3,
  announcementText: "توصيل سريع لكافة المناطق اللبنانية • أسعار منافسة وتشكيلة متجددة",
};

export const getStoreSettings = cache(async (): Promise<StoreSettingsData> => {
  try {
    const record = await prisma.storeSetting.findUnique({
      where: { id: 1 },
    });

    if (!record) {
      return { ...DEFAULT_STORE_SETTINGS };
    }

    const normalizedStoreName =
      !record.storeName ||
      record.storeName === "شركة النور" ||
      record.storeName === "شركة النور — SHOPAY"
        ? DEFAULT_STORE_SETTINGS.storeName
        : record.storeName;

    const rawDbWhatsapp = (record.whatsappNumber || "").replace(/[^\d]/g, "");
    const resolvedWhatsapp =
      !rawDbWhatsapp || rawDbWhatsapp === "96181473454"
        ? OFFICIAL_WHATSAPP_NUMBER
        : cleanWhatsAppDigits(rawDbWhatsapp);

    return {
      storeName: normalizedStoreName,
      storeAddress: record.storeAddress || DEFAULT_STORE_SETTINGS.storeAddress,
      whatsappNumber: resolvedWhatsapp,
      instagramUrl: normalizeExternalUrl(
        record.instagramUrl,
        OFFICIAL_INSTAGRAM_URL
      ),
      tiktokUrl: normalizeExternalUrl(record.tiktokUrl, OFFICIAL_TIKTOK_URL),
      facebookUrl: normalizeExternalUrl(
        record.facebookUrl,
        OFFICIAL_FACEBOOK_URL
      ),
      manaraMarkupPercent: Number.isFinite(record.manaraMarkupPercent)
        ? record.manaraMarkupPercent
        : DEFAULT_STORE_SETTINGS.manaraMarkupPercent,
      defaultShippingFee: Number.isFinite(record.defaultShippingFee)
        ? record.defaultShippingFee
        : DEFAULT_STORE_SETTINGS.defaultShippingFee,
      announcementText: record.announcementText ?? "",
    };
  } catch {
    return { ...DEFAULT_STORE_SETTINGS };
  }
});

/**
 * Public-safe store settings for storefront components (excludes internal manaraMarkupPercent).
 */
export const getPublicStoreSettings = cache(
  async (): Promise<PublicStoreSettings> => {
    const full = await getStoreSettings();
    return {
      storeName: full.storeName,
      storeAddress: full.storeAddress,
      whatsappNumber: full.whatsappNumber,
      instagramUrl: full.instagramUrl,
      tiktokUrl: full.tiktokUrl,
      facebookUrl: full.facebookUrl,
      defaultShippingFee: full.defaultShippingFee,
      announcementText: full.announcementText,
    };
  }
);
