"use client";

import { createContext, useContext } from "react";
import type { PublicStoreSettings } from "@/lib/store-settings";
import { WHATSAPP_NUMBER } from "@/lib/constants";

const defaultPublicSettings: PublicStoreSettings = {
  storeName: "شركة النور — SHOPAY",
  storeAddress: "لبنان / البقاع / عنجر / الطريق العام / بجانب حي الفردوس",
  whatsappNumber: WHATSAPP_NUMBER,
  defaultShippingFee: 3,
  announcementText: "توصيل سريع إلى كافة المناطق اللبنانية",
};

const StoreSettingsContext = createContext<PublicStoreSettings>(defaultPublicSettings);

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
