import prisma from '@/lib/db';

export interface StoreSettingsData {
  storeName: string;
  storeAddress: string;
  whatsappNumber: string;
  manaraMarkupPercent: number;
  defaultShippingFee: number;
  announcementText: string;
}

export interface PublicStoreSettings {
  storeName: string;
  storeAddress: string;
  whatsappNumber: string;
  defaultShippingFee: number;
  announcementText: string;
}

export const DEFAULT_STORE_SETTINGS: StoreSettingsData = {
  storeName: 'متجر النور',
  storeAddress: 'لبنان / البقاع / عنجر / الطريق العام / بجانب حي الفردوس',
  whatsappNumber: (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '96181473454').replace(/[^\d]/g, ''),
  manaraMarkupPercent: Number.isFinite(Number(process.env.MANARA_MARKUP_PERCENT))
    ? Number(process.env.MANARA_MARKUP_PERCENT)
    : 30,
  defaultShippingFee: 3,
  announcementText: 'توصيل سريع لكافة المناطق اللبنانية • أسعار جملة ومفرق',
};

export async function getStoreSettings(): Promise<StoreSettingsData> {
  try {
    const record = await prisma.storeSetting.findUnique({
      where: { id: 1 },
    });

    if (!record) {
      return { ...DEFAULT_STORE_SETTINGS };
    }

    const normalizedStoreName =
      !record.storeName ||
      record.storeName === 'شركة النور' ||
      record.storeName === 'شركة النور — SHOPAY'
        ? DEFAULT_STORE_SETTINGS.storeName
        : record.storeName;

    return {
      storeName: normalizedStoreName,
      storeAddress: record.storeAddress || DEFAULT_STORE_SETTINGS.storeAddress,
      whatsappNumber: (record.whatsappNumber || DEFAULT_STORE_SETTINGS.whatsappNumber).replace(/[^\d]/g, ''),
      manaraMarkupPercent: Number.isFinite(record.manaraMarkupPercent)
        ? record.manaraMarkupPercent
        : DEFAULT_STORE_SETTINGS.manaraMarkupPercent,
      defaultShippingFee: Number.isFinite(record.defaultShippingFee)
        ? record.defaultShippingFee
        : DEFAULT_STORE_SETTINGS.defaultShippingFee,
      announcementText: record.announcementText ?? '',
    };
  } catch {
    return { ...DEFAULT_STORE_SETTINGS };
  }
}

/**
 * Public-safe store settings for storefront components (excludes internal manaraMarkupPercent).
 */
export async function getPublicStoreSettings(): Promise<PublicStoreSettings> {
  const full = await getStoreSettings();
  return {
    storeName: full.storeName,
    storeAddress: full.storeAddress,
    whatsappNumber: full.whatsappNumber,
    defaultShippingFee: full.defaultShippingFee,
    announcementText: full.announcementText,
  };
}
