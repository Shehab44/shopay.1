export const OFFICIAL_WHATSAPP_NUMBER = "96178833607";
export const OFFICIAL_WHATSAPP_URL = "https://wa.me/96178833607";
export const OFFICIAL_INSTAGRAM_URL = "https://www.instagram.com/alnoor.lb";
export const OFFICIAL_TIKTOK_URL = "https://www.tiktok.com/@alnoor.lb";
export const OFFICIAL_FACEBOOK_URL = "https://www.facebook.com/share/19S3UMTfTX/";

/**
 * Ensures any external URL includes an explicit https:// (or http://) protocol
 * and rejects empty values, `#` placeholders, or unsafe schemes.
 */
export function normalizeExternalUrl(
  raw: string | null | undefined,
  fallback: string
): string {
  const trimmed = (raw || "").trim();
  if (
    !trimmed ||
    trimmed === "#" ||
    trimmed.startsWith("#") ||
    /^javascript:/i.test(trimmed) ||
    /^data:/i.test(trimmed)
  ) {
    return fallback;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  return `https://${trimmed.replace(/^\/+/, "")}`;
}

/**
 * Safe link normalizer for CMS/banner links that may be either internal `/...`
 * paths or external URLs. Never returns `#`.
 */
export function normalizeHref(
  raw: string | null | undefined,
  fallback: string = "/category/all"
): string {
  const trimmed = (raw || "").trim();
  if (
    !trimmed ||
    trimmed === "#" ||
    trimmed.startsWith("#") ||
    /^javascript:/i.test(trimmed) ||
    /^data:/i.test(trimmed)
  ) {
    return fallback;
  }

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  return `https://${trimmed.replace(/^\/+/, "")}`;
}

export function cleanWhatsAppDigits(raw?: string | null): string {
  const digits = (raw || "").replace(/[^\d]/g, "");
  if (!digits || digits.length < 7) {
    return OFFICIAL_WHATSAPP_NUMBER;
  }
  return digits;
}

export function buildWhatsAppUrl(
  whatsappNumber?: string | null,
  message?: string
): string {
  const digits = cleanWhatsAppDigits(whatsappNumber);
  const base = `https://wa.me/${digits}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
