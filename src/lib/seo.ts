import type { PublicStoreSettings } from "@/lib/store-settings";
import {
  OFFICIAL_WHATSAPP_NUMBER,
  buildWhatsAppUrl,
  cleanWhatsAppDigits,
} from "@/lib/social-links";

const DEFAULT_LOCAL_SITE_URL = "http://localhost:3001";

/**
 * Returns the normalized canonical site origin without any trailing slash.
 * Priority: NEXT_PUBLIC_SITE_URL -> NEXTAUTH_URL -> http://localhost:3001
 */
export function getSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.NEXTAUTH_URL?.trim() ||
    DEFAULT_LOCAL_SITE_URL;

  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return DEFAULT_LOCAL_SITE_URL;
    }
    return parsed.origin.replace(/\/+$/, "");
  } catch {
    return DEFAULT_LOCAL_SITE_URL;
  }
}

/**
 * Converts a relative path or absolute http(s) URL into an absolute URL for OG / JSON-LD.
 */
export function toAbsoluteUrl(
  pathOrUrl?: string | null
): string | undefined {
  if (!pathOrUrl) return undefined;
  const trimmed = pathOrUrl.trim();
  if (!trimmed) return undefined;

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.toString();
      }
      return undefined;
    } catch {
      return undefined;
    }
  }

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return `${getSiteUrl()}${trimmed}`;
  }

  return undefined;
}

/**
 * Unified canonical product path matching all internal storefront links & sitemap.xml.
 */
export function getProductCanonicalPath(matCode: string): string {
  return `/product/${encodeURIComponent(matCode.trim())}`;
}

/**
 * Unified canonical category path (free of volatile filter query params).
 */
export function getCategoryCanonicalPath(slug: string): string {
  return `/category/${encodeURIComponent(slug.trim())}`;
}

/**
 * Normalizes whitespace and truncates a description cleanly for meta tags.
 */
export function truncateMetaDescription(
  text: string | null | undefined,
  maxLength = 160
): string {
  if (!text) return "";
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLength) return normalized;

  const sliced = normalized.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  const cleanCut = lastSpace > maxLength * 0.6 ? sliced.slice(0, lastSpace) : sliced;
  return `${cleanCut.trimEnd()}…`;
}

/**
 * XSS-safe JSON-LD serializer: escapes `<` to `\u003c` and Unicode line separators
 * so untrusted product names or descriptions can never break out of `<script>`.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export interface BreadcrumbJsonLdItem {
  name: string;
  path: string;
}

/**
 * Schema.org BreadcrumbList JSON-LD builder.
 */
export function buildBreadcrumbJsonLd(
  items: BreadcrumbJsonLdItem[]
): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.path.startsWith("http")
        ? item.path
        : `${siteUrl}${item.path.startsWith("/") ? item.path : `/${item.path}`}`,
    })),
  };
}

/**
 * Schema.org Store / LocalBusiness JSON-LD builder sourced from live StoreSettings.
 */
export function buildStoreJsonLd(
  settings: PublicStoreSettings
): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const storeName = settings.storeName || "متجر النور";
  const storeAddress =
    settings.storeAddress ||
    "لبنان / البقاع / عنجر / الطريق العام / بجانب حي الفردوس";
  const whatsappDigits = cleanWhatsAppDigits(
    settings.whatsappNumber || OFFICIAL_WHATSAPP_NUMBER
  );

  const sameAs = [
    settings.instagramUrl,
    settings.tiktokUrl,
    settings.facebookUrl,
    buildWhatsAppUrl(whatsappDigits),
  ].filter((url): url is string => Boolean(url && /^https?:\/\//i.test(url)));

  return {
    "@context": "https://schema.org",
    "@type": "Store",
    "@id": `${siteUrl}/#store`,
    name: storeName,
    alternateName: "ALNOOR STORE",
    url: siteUrl,
    description:
      "متجر النور للأدوات المنزلية والمطبخ والديكور والهدايا بأسعار مفرق واضحة وتوصيل سريع لكافة المناطق اللبنانية مع الدفع عند الاستلام.",
    telephone: `+${whatsappDigits}`,
    priceRange: "$",
    currenciesAccepted: "USD",
    paymentAccepted: "Cash",
    address: {
      "@type": "PostalAddress",
      streetAddress: storeAddress,
      addressLocality: "عنجر",
      addressRegion: "البقاع",
      addressCountry: "LB",
    },
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };
}

export interface ProductJsonLdInput {
  matCode: string;
  sku: string;
  nameAr: string;
  description?: string | null;
  price: number;
  stockQuantity: number;
  allowOutOfStockOrder: boolean;
  mainImageUrl?: string | null;
  galleryImageUrls?: string[];
  categoryName?: string | null;
}

/**
 * Schema.org Product + Offer JSON-LD builder.
 */
export function buildProductJsonLd(
  product: ProductJsonLdInput
): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const canonicalUrl = `${siteUrl}${getProductCanonicalPath(product.matCode)}`;
  const isInStock = product.stockQuantity > 0 || product.allowOutOfStockOrder;

  const rawImages = [
    product.mainImageUrl,
    ...(product.galleryImageUrls ?? []),
  ];
  const absoluteImages = Array.from(
    new Set(
      rawImages
        .map((img) => toAbsoluteUrl(img))
        .filter((url): url is string => Boolean(url))
    )
  );

  const fallbackDesc = product.categoryName
    ? `${product.nameAr} من قسم ${product.categoryName} في متجر النور — متوفر بأسعار مفرق واضحة وتوصيل سريع لكافة المناطق اللبنانية.`
    : `${product.nameAr} متوفر في متجر النور بأسعار مفرق واضحة وتوصيل سريع لكافة المناطق اللبنانية.`;

  const description = truncateMetaDescription(
    product.description || fallbackDesc,
    300
  );

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.nameAr,
    sku: product.sku,
    mpn: product.matCode,
    url: canonicalUrl,
    description,
    ...(absoluteImages.length > 0 ? { image: absoluteImages } : {}),
    ...(product.categoryName ? { category: product.categoryName } : {}),
    brand: {
      "@type": "Brand",
      name: "متجر النور",
    },
    offers: {
      "@type": "Offer",
      url: canonicalUrl,
      priceCurrency: "USD",
      price: Number(product.price.toFixed(2)),
      availability: isInStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: {
        "@type": "Organization",
        name: "متجر النور",
      },
    },
  };
}
