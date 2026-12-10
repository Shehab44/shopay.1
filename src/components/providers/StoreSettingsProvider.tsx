"use client";

import { createContext, useContext } from "react";
import type { PublicStoreSettings } from "@/lib/store-settings";
import {
  OFFICIAL_FACEBOOK_URL,
  OFFICIAL_INSTAGRAM_URL,
  OFFICIAL_TIKTOK_URL,
  OFFICIAL_WHATSAPP_NUMBER,
} from "@/lib/social-links";

const envWhatsapp = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "").replace(
  /[^\d]/g,
  ""
);

const DEFAULT_PUBLIC_SETTINGS: PublicStoreSettings = {
  storeName: "متجر النور",
  storeAddress: "لبنان / البقاع / عنجر / الطريق العام / بجانب حي الفردوس",
  whatsappNumber:
    envWhatsapp && envWhatsapp !== "96181473454"
      ? envWhatsapp
      : OFFICIAL_WHATSAPP_NUMBER,
  instagramUrl: OFFICIAL_INSTAGRAM_URL,
  tiktokUrl: OFFICIAL_TIKTOK_URL,
  facebookUrl: OFFICIAL_FACEBOOK_URL,
  defaultShippingFee: 3,
  announcementText: "توصيل سريع لكافة المناطق اللبنانية • أسعار منافسة وتشكيلة متجددة",
};

const StoreSettingsContext = createContext<PublicStoreSettings>(
  DEFAULT_PUBLIC_SETTINGS
);

export function StoreSettingsProvider({
  settings,
  children,
}: {
  settings: PublicStoreSettings;
  children: React.ReactNode;
}) {
  return (
    <StoreSettingsContext.Provider value={settings}>
      {children}
    </StoreSettingsContext.Provider>
  );
}

export function useStoreSettings(): PublicStoreSettings {
  return useContext(StoreSettingsContext);
}
