import {
  OFFICIAL_WHATSAPP_NUMBER,
  buildWhatsAppUrl,
} from "@/lib/social-links";

export const CURRENCY_SYMBOL = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || "$";

const envWhatsapp = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "").replace(
  /[^\d]/g,
  ""
);

export const WHATSAPP_NUMBER =
  envWhatsapp && envWhatsapp !== "96181473454"
    ? envWhatsapp
    : OFFICIAL_WHATSAPP_NUMBER;

export function buildWhatsAppInquiryUrl(
  nameAr: string,
  matCode: string,
  whatsappNumber?: string
): string {
  const message = `مرحباً، أرغب بالاستفسار عن توفر المنتج التالي:\nالاسم: ${nameAr}\nرمز المادة: ${matCode}`;
  return buildWhatsAppUrl(whatsappNumber || WHATSAPP_NUMBER, message);
}
