export const HOME_SECTION_TYPES = [
  'CATEGORY_CIRCLES',
  'HERO_BANNER',
  'PRODUCT_TABS',
  'SPOTLIGHT_SPLIT',
  'COUNTDOWN_BANNER',
  'LIFESTYLE_4_CARDS',
  'UNDER_PRICE_GRID',
  'BENTO_CATEGORIES',
  'SECONDARY_TABS',
  'POPULAR_SEARCHES',
  'SHOWROOM_COLLAGE',
  'FEATURED_COLLECTIONS_SPLIT',
  'TRUST_MARQUEE',
] as const;

export type HomeSectionType = (typeof HOME_SECTION_TYPES)[number];

export interface HomeSectionMeta {
  type: HomeSectionType;
  labelAr: string;
  descriptionAr: string;
  badgeAr: string;
}

export const HOME_SECTION_META: Record<HomeSectionType, HomeSectionMeta> = {
  CATEGORY_CIRCLES: {
    type: 'CATEGORY_CIRCLES',
    labelAr: 'شريط دوائر الأقسام',
    descriptionAr: 'شريط أفقي قابل للتمرير يعرض صور الأقسام الرئيسية بدوائر أنيقة أعلى الصفحة.',
    badgeAr: 'تصفح سريع',
  },
  HERO_BANNER: {
    type: 'HERO_BANNER',
    labelAr: 'سلايدر البانر الرئيسي',
    descriptionAr: 'البانر العريض الرئيسي مع العناوين وزر التسوق (تُدار صوره من صفحة البانرات).',
    badgeAr: 'واجهة رئيسية',
  },
  PRODUCT_TABS: {
    type: 'PRODUCT_TABS',
    labelAr: 'معرض المنتجات بالتبويبات (الرئيسي)',
    descriptionAr: 'شبكة 5 أعمدة مع تبويبات «الأكثر طلباً»، «وصل حديثاً»، و«عروض التوفير».',
    badgeAr: 'منتجات',
  },
  SPOTLIGHT_SPLIT: {
    type: 'SPOTLIGHT_SPLIT',
    labelAr: 'قسم الإبراز المقسوم (Spotlight)',
    descriptionAr: 'عمود أيمن تعريفي بالمزايا وعمود أيسر يعرض بطاقات منتجات مختارة بارتفاع كامل.',
    badgeAr: 'تسليط ضوء',
  },
  COUNTDOWN_BANNER: {
    type: 'COUNTDOWN_BANNER',
    labelAr: 'بانر العد التنازلي للعروض',
    descriptionAr: 'بانر عريض مع عداد رقمي مباشر (أيام : ساعات : دقائق : ثوانٍ) وزر إجراء.',
    badgeAr: 'عرض مؤقت',
  },
  LIFESTYLE_4_CARDS: {
    type: 'LIFESTYLE_4_CARDS',
    labelAr: 'بطاقات أنماط الحياة (4 أعمدة)',
    descriptionAr: '4 بطاقات طولية لأقسام مختارة مع شريحة منتج مدمجة أسفل كل بطاقة.',
    badgeAr: 'أقسام مميزة',
  },
  UNDER_PRICE_GRID: {
    type: 'UNDER_PRICE_GRID',
    labelAr: 'شبكة المنتجات تحت سقف السعر',
    descriptionAr: 'شبكة بطاقات مدمجة (3×2) لمنتجات اقتصادية بسعر أقل من السقف المحدد بالدولار.',
    badgeAr: 'توفير',
  },
  BENTO_CATEGORIES: {
    type: 'BENTO_CATEGORIES',
    labelAr: 'شبكة البينتو للأقسام (3 بطاقات)',
    descriptionAr: 'تخطيط غير متماثل من 3 أقسام (بطاقة رئيسية كبيرة + بطاقتين جانبيتين).',
    badgeAr: 'بينتو',
  },
  SECONDARY_TABS: {
    type: 'SECONDARY_TABS',
    labelAr: 'معرض المنتجات الثانوي بالتبويبات',
    descriptionAr: 'قسم تبويبات إضافي لتسليط الضوء على تشكيلات مختارة أو منتجات مميزة.',
    badgeAr: 'منتجات',
  },
  POPULAR_SEARCHES: {
    type: 'POPULAR_SEARCHES',
    labelAr: 'شريط عمليات البحث الشائعة',
    descriptionAr: 'وسوم تفاعلية سريعة ينقر عليها الزبون للانتقال مباشرة إلى نتائج البحث.',
    badgeAr: 'بحث سريع',
  },
  SHOWROOM_COLLAGE: {
    type: 'SHOWROOM_COLLAGE',
    labelAr: 'بانر كولاج صالة العرض',
    descriptionAr: 'بانر دافئ محاط بـ 4 صور مائلة تدعو الزبائن لزيارة معرض متجر النور في عنجر.',
    badgeAr: 'المعرض',
  },
  FEATURED_COLLECTIONS_SPLIT: {
    type: 'FEATURED_COLLECTIONS_SPLIT',
    labelAr: 'التشكيلات المختارة التفاعلية',
    descriptionAr: 'قائمة عناوين أقسام على اليمين تتفاعل عند التمرير لتبديل الصورة الرئيسية والمنتجات المصغرة.',
    badgeAr: 'تشكيلات',
  },
  TRUST_MARQUEE: {
    type: 'TRUST_MARQUEE',
    labelAr: 'شريط الثقة والمزايا المتحرك',
    descriptionAr: 'شريط متحرك فوق الفوتر يعرض ضمانات التوصيل والجودة والأسعار.',
    badgeAr: 'ثقة',
  },
};

export interface TrustMarqueeItem {
  icon: string;
  text: string;
}

export interface HomeSectionConfig {
  maxItems?: number;
  autoplayMs?: number;
  limit?: number;
  maxPrice?: number;
  ctaLabel?: string;
  ctaHref?: string;
  badgeText?: string;
  highlightText?: string;
  categoryId?: number | null;
  categoryIds?: number[];
  perks?: string[];
  tabLabels?: string[];
  terms?: string[];
  popularSearches?: string[];
  items?: TrustMarqueeItem[];
  marqueeItems?: string[];
}

/**
 * Validates and sanitizes navigation / CTA URLs against javascript:, data:, vbscript:,
 * and protocol-relative (//evil.com) XSS/open-redirect vectors.
 * Allows ONLY root-relative paths starting with "/" (not "//") or http(s):// URLs.
 */
export function sanitizeSafeUrl(
  raw: unknown,
  maxLen = 500
): { ok: true; value: string | null } | { ok: false; error: string } {
  if (raw === undefined || raw === null || raw === '') {
    return { ok: true, value: null };
  }
  if (typeof raw !== 'string') {
    return { ok: false, error: 'الرابط يجب أن يكون نصاً صالحاً' };
  }
  const trimmed = raw.trim().slice(0, maxLen);
  if (!trimmed) {
    return { ok: true, value: null };
  }
  // Reject control characters or whitespace-smuggled protocols
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) {
    return { ok: false, error: 'الرابط يحتوي على أحرف غير مسموحة' };
  }
  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
      return {
        ok: false,
        error: 'الرابط الداخلي يجب أن يبدأ بـ / بشكل صحيح (غير مسموح بـ //)',
      };
    }
    return { ok: true, value: trimmed };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return { ok: true, value: parsed.toString().slice(0, maxLen) };
    }
  } catch {
    // Fall through to rejection
  }
  return {
    ok: false,
    error: 'الرابط غير آمن. يجب أن يبدأ بـ / أو https:// أو http:// فقط',
  };
}

export function isHomeSectionType(value: unknown): value is HomeSectionType {
  return (
    typeof value === 'string' &&
    (HOME_SECTION_TYPES as readonly string[]).includes(value)
  );
}

export function parseHomeSectionConfig(raw: string | null | undefined): HomeSectionConfig {
  if (!raw || !raw.trim()) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const cfg = parsed as HomeSectionConfig;
      if (cfg.ctaHref !== undefined) {
        const checked = sanitizeSafeUrl(cfg.ctaHref, 240);
        cfg.ctaHref = checked.ok ? checked.value ?? undefined : undefined;
      }
      return cfg;
    }
    return {};
  } catch {
    return {};
  }
}

export function sanitizeHomeSectionConfig(
  type: HomeSectionType,
  raw: unknown
): HomeSectionConfig {
  const input =
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};

  const toCleanString = (val: unknown, max = 160): string | undefined => {
    if (typeof val !== 'string') return undefined;
    const trimmed = val.trim().slice(0, max);
    return trimmed || undefined;
  };

  const toPositiveInt = (val: unknown, min: number, max: number): number | undefined => {
    const n = Number(val);
    if (!Number.isFinite(n)) return undefined;
    const clamped = Math.min(max, Math.max(min, Math.trunc(n)));
    return clamped;
  };

  const toPositiveNumber = (val: unknown, min: number, max: number): number | undefined => {
    const n = Number(val);
    if (!Number.isFinite(n)) return undefined;
    const rounded = Math.round(n * 100) / 100;
    if (rounded < min || rounded > max) return undefined;
    return rounded;
  };

  const toIdArray = (val: unknown, maxCount: number): number[] => {
    if (!Array.isArray(val)) return [];
    const seen = new Set<number>();
    const result: number[] = [];
    for (const entry of val) {
      const id = Number(entry);
      if (Number.isInteger(id) && id > 0 && !seen.has(id)) {
        seen.add(id);
        result.push(id);
        if (result.length >= maxCount) break;
      }
    }
    return result;
  };

  const toStringArray = (val: unknown, maxCount: number, maxLen = 80): string[] => {
    if (!Array.isArray(val)) return [];
    const result: string[] = [];
    for (const entry of val) {
      if (typeof entry === 'string') {
        const trimmed = entry.trim().slice(0, maxLen);
        if (trimmed) {
          result.push(trimmed);
          if (result.length >= maxCount) break;
        }
      }
    }
    return result;
  };

  switch (type) {
    case 'CATEGORY_CIRCLES':
      return {
        maxItems: toPositiveInt(input.maxItems, 4, 24) ?? 12,
      };
    case 'HERO_BANNER':
      return {
        autoplayMs: toPositiveInt(input.autoplayMs, 2500, 15000) ?? 5500,
      };
    case 'PRODUCT_TABS':
    case 'SECONDARY_TABS':
      return {
        limit: toPositiveInt(input.limit, 4, 20) ?? 10,
        tabLabels: toStringArray(input.tabLabels, 4, 40),
      };
    case 'SPOTLIGHT_SPLIT': {
      const catIdRaw =
        input.categoryId === null || input.categoryId === '' || input.categoryId === undefined
          ? null
          : Number(input.categoryId);
      const categoryId =
        catIdRaw !== null && Number.isInteger(catIdRaw) && catIdRaw > 0 ? catIdRaw : null;
      return {
        categoryId,
        badgeText: toCleanString(input.badgeText, 60),
        highlightText: toCleanString(input.highlightText, 80),
        perks: toStringArray(input.perks, 5, 100),
        ctaLabel: toCleanString(input.ctaLabel, 50),
        limit: toPositiveInt(input.limit, 2, 10) ?? 4,
      };
    }
    case 'COUNTDOWN_BANNER':
      return {
        ctaLabel: toCleanString(input.ctaLabel, 60),
      };
    case 'LIFESTYLE_4_CARDS':
      return {
        categoryIds: toIdArray(input.categoryIds, 4),
      };
    case 'UNDER_PRICE_GRID':
      return {
        maxPrice: toPositiveNumber(input.maxPrice, 1, 1000) ?? 10,
        limit: toPositiveInt(input.limit, 3, 12) ?? 6,
        ctaLabel: toCleanString(input.ctaLabel, 60),
      };
    case 'BENTO_CATEGORIES':
      return {
        categoryIds: toIdArray(input.categoryIds, 3),
        ctaLabel: toCleanString(input.ctaLabel, 50) ?? 'تسوّق الآن',
      };
    case 'POPULAR_SEARCHES':
      return {
        terms: toStringArray(input.terms, 20, 60),
      };
    case 'SHOWROOM_COLLAGE': {
      const safeHref = sanitizeSafeUrl(input.ctaHref, 240);
      return {
        ctaLabel: toCleanString(input.ctaLabel, 60),
        ctaHref: safeHref.ok ? safeHref.value ?? undefined : undefined,
      };
    }
    case 'FEATURED_COLLECTIONS_SPLIT':
      return {
        categoryIds: toIdArray(input.categoryIds, 4),
        ctaLabel: toCleanString(input.ctaLabel, 50) ?? 'استكشف القسم',
      };
    case 'TRUST_MARQUEE': {
      const rawItems = Array.isArray(input.items) ? input.items : [];
      const items: TrustMarqueeItem[] = [];
      for (const entry of rawItems) {
        if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
          const obj = entry as Record<string, unknown>;
          const text = toCleanString(obj.text, 100);
          const icon = toCleanString(obj.icon, 32) || 'Sparkles';
          if (text) {
            items.push({ icon, text });
            if (items.length >= 12) break;
          }
        }
      }
      return { items };
    }
  }
}

export const BANNER_PLACEMENTS = [
  'HERO_SLIDER',
  'MID_COUNTDOWN',
  'SHOWROOM_COLLAGE',
  'BOTTOM_PROMO',
] as const;

export type BannerPlacement = (typeof BANNER_PLACEMENTS)[number];

export const BANNER_PLACEMENT_LABELS_AR: Record<BannerPlacement, string> = {
  HERO_SLIDER: 'سلايدر الهيرو الرئيسي',
  MID_COUNTDOWN: 'بانر العد التنازلي (وسط الصفحة)',
  SHOWROOM_COLLAGE: 'كولاج صالة العرض (عنجر)',
  BOTTOM_PROMO: 'بانر ترويجي سفلي',
};

export function isBannerPlacement(value: unknown): value is BannerPlacement {
  return (
    typeof value === 'string' &&
    (BANNER_PLACEMENTS as readonly string[]).includes(value)
  );
}

export function parseCollageImages(raw: string | null | undefined): string[] {
  if (!raw || !raw.trim()) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .map((url) => url.trim())
      .slice(0, 8);
  } catch {
    return [];
  }
}

export interface ProductSpecification {
  label: string;
  value: string;
}

export function parseProductSpecifications(
  raw: string | null | undefined
): ProductSpecification[] {
  if (!raw || !raw.trim()) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const specs: ProductSpecification[] = [];
    for (const item of parsed) {
      if (item && typeof item === 'object' && !Array.isArray(item)) {
        const record = item as Record<string, unknown>;
        const label = typeof record.label === 'string' ? record.label.trim() : '';
        const value = typeof record.value === 'string' ? record.value.trim() : '';
        if (label && value) {
          specs.push({ label: label.slice(0, 120), value: value.slice(0, 300) });
          if (specs.length >= 50) break;
        }
      }
    }
    return specs;
  } catch {
    return [];
  }
}

export function normalizeProductSpecificationsInput(
  raw: unknown
): { ok: true; json: string | null; items: ProductSpecification[] } | { ok: false; error: string } {
  if (raw === null || raw === undefined || raw === '') {
    return { ok: true, json: null, items: [] };
  }

  let parsed: unknown = raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) {
      return { ok: true, json: null, items: [] };
    }
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return { ok: false, error: 'صيغة JSON للمواصفات غير صالحة' };
    }
  }

  if (!Array.isArray(parsed)) {
    return { ok: false, error: 'المواصفات يجب أن تكون قائمة من أزواج (الميزة / القيمة)' };
  }

  const items: ProductSpecification[] = [];
  for (const entry of parsed) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const record = entry as Record<string, unknown>;
    const label = typeof record.label === 'string' ? record.label.trim() : '';
    const value = typeof record.value === 'string' ? record.value.trim() : '';
    if (!label && !value) continue;
    if (!label || !value) {
      return {
        ok: false,
        error: 'يرجى تعبئة اسم المواصفة وقيمتها معاً لكل صف مضاف، أو حذف الصف الفارغ',
      };
    }
    items.push({ label: label.slice(0, 120), value: value.slice(0, 300) });
    if (items.length >= 50) break;
  }

  return {
    ok: true,
    json: items.length > 0 ? JSON.stringify(items) : null,
    items,
  };
}

export const SUBSCRIBER_CHANNELS = ['EMAIL', 'WHATSAPP'] as const;
export type SubscriberChannel = (typeof SUBSCRIBER_CHANNELS)[number];

export const SUBSCRIBER_SOURCES = ['FOOTER', 'COUNTDOWN_NOTIFY'] as const;
export type SubscriberSource = (typeof SUBSCRIBER_SOURCES)[number];
