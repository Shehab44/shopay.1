"use client";

import { createContext, useContext } from "react";
import type { PublicStoreSettings } from "@/lib/store-settings";

const DEFAULT_PUBLIC_SETTINGS: PublicStoreSettings = {
  storeName: "شركة النور",
  storeAddress: "لبنان / البقاع / عنجر / الطريق العام / بجانب حي الفردوس",
  whatsappNumber: (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "96181473454").replace(/[^\d]/g, ""),
  defaultShippingFee: 3,
  announcementText: "توصيل سريع إلى كافة المناطق اللبنانية",
};

const StoreSettingsContext = createContext<PublicStoreSettings>(DEFAULT_PUBLIC_SETTINGS);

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
