export const CURRENCY_SYMBOL = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || '$';

export const WHATSAPP_NUMBER = (
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '96181473454'
).replace(/[^\d]/g, '');

export function buildWhatsAppInquiryUrl(nameAr: string, matCode: string): string {
  const message = `مرحباً، أرغب بالاستفسار عن توفر المنتج التالي:\nالاسم: ${nameAr}\nرمز المادة: ${matCode}`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
