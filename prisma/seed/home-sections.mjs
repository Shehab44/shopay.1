import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seedHomeSections() {
  const existingCount = await prisma.homeSection.count();
  if (existingCount > 0) {
    console.log(
      `[seed:home-sections] Skipped — home_sections already contains ${existingCount} rows.`
    );
    return;
  }

  // Read-only lookup of active categories to pre-fill sensible defaults
  const activeCategories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
    select: { id: true, nameAr: true },
  });

  const pickIds = (start, count) =>
    activeCategories.slice(start, start + count).map((c) => c.id);

  const lifestyleIds = pickIds(0, 4);
  const bentoIds = pickIds(0, 3);
  const featuredCollectionIds = pickIds(0, 4);

  const defaultSections = [
    {
      type: 'CATEGORY_CIRCLES',
      titleAr: 'تسوّق حسب القسم',
      subtitleAr: 'تصفح أقسام متجر النور المتجددة يومياً',
      isActive: true,
      displayOrder: 0,
      configJson: JSON.stringify({ maxItems: 14 }),
    },
    {
      type: 'HERO_BANNER',
      titleAr: 'العروض الرئيسية',
      subtitleAr: 'أحدث التشكيلات المنزلية والإلكترونية في متجر النور',
      isActive: true,
      displayOrder: 1,
      configJson: JSON.stringify({ autoplayMs: 5500 }),
    },
    {
      type: 'PRODUCT_TABS',
      titleAr: 'مختارات متجر النور',
      subtitleAr: 'أكثر المنتجات طلباً وأحدث الوصول وعروض التوفير',
      isActive: true,
      displayOrder: 2,
      configJson: JSON.stringify({
        limit: 10,
        tabLabels: ['الأكثر طلباً', 'وصل حديثاً', 'عروض التوفير'],
      }),
    },
    {
      type: 'SPOTLIGHT_SPLIT',
      titleAr: 'اختيارات الموسم لمنزل أكثر أناقة',
      subtitleAr: 'جودة مضمونة وأسعار منافسة مباشرة من صالة عرضنا',
      isActive: true,
      displayOrder: 3,
      configJson: JSON.stringify({
        categoryId: activeCategories[2]?.id ?? activeCategories[0]?.id ?? null,
        badgeText: 'الأكثر تميزاً',
        highlightText: 'تشكيلة المنزل والمطبخ',
        perks: [
          'تشكيلة أصلية ومختارة بعناية',
          'أسعار واضحة بالدولار مع عروض أسبوعية',
          'توصيل سريع إلى كافة المناطق اللبنانية',
        ],
        ctaLabel: 'تسوّق التشكيلة',
        limit: 4,
      }),
    },
    {
      type: 'COUNTDOWN_BANNER',
      titleAr: 'عروض محدودة الوقت',
      subtitleAr: 'اغتنم الفرصة قبل انتهاء العداد التنازلي',
      isActive: true,
      displayOrder: 4,
      configJson: JSON.stringify({ ctaLabel: 'تسوّق العروض الآن' }),
    },
    {
      type: 'LIFESTYLE_4_CARDS',
      titleAr: 'أفكار لكل ركن في منزلك',
      subtitleAr: 'اكتشف أقسامنا الأكثر تنوعاً مع أبرز منتجاتها',
      isActive: true,
      displayOrder: 5,
      configJson: JSON.stringify({ categoryIds: lifestyleIds }),
    },
    {
      type: 'UNDER_PRICE_GRID',
      titleAr: 'أقل من $10',
      subtitleAr: 'منتجات عملية ومميزة بأسعار اقتصادية تناسب الجميع',
      isActive: true,
      displayOrder: 6,
      configJson: JSON.stringify({
        maxPrice: 10,
        limit: 6,
        ctaLabel: 'عرض الكل أقل من $10',
      }),
    },
    {
      type: 'BENTO_CATEGORIES',
      titleAr: 'أقسام تستحق الاكتشاف',
      subtitleAr: 'اختيارات سريعة من أبرز أقسام المتجر',
      isActive: true,
      displayOrder: 7,
      configJson: JSON.stringify({
        categoryIds: bentoIds,
        ctaLabel: 'تسوّق الآن',
      }),
    },
    {
      type: 'SECONDARY_TABS',
      titleAr: 'تشكيلات متجددة باستمرار',
      subtitleAr: 'منتجات مميزة مختارة بعناية لتلبية احتياجاتك اليومية',
      isActive: true,
      displayOrder: 8,
      configJson: JSON.stringify({
        limit: 10,
        tabLabels: ['مختارات مميزة', 'وصل حديثاً', 'الأفضل قيمة'],
      }),
    },
    {
      type: 'POPULAR_SEARCHES',
      titleAr: 'عمليات البحث الأكثر شيوعاً',
      subtitleAr: 'اختصر وقتك وانتقل مباشرة لما يبحث عنه زبائننا',
      isActive: true,
      displayOrder: 9,
      configJson: JSON.stringify({
        terms: [
          'أدوات مطبخ',
          'سخان كهربائي',
          'ألعاب أطفال',
          'إنفرتر طاقة',
          'أدوات تنظيف',
          'عناية وتجميل',
          'عدة ورشة',
          'إكسسوارات شعر',
        ],
      }),
    },
    {
      type: 'SHOWROOM_COLLAGE',
      titleAr: 'تفضلوا بزيارة معرض متجر النور في عنجر',
      subtitleAr: 'البقاع — عنجر — الطريق العام بجانب حي الفردوس • آلاف الأصناف بانتظاركم',
      isActive: true,
      displayOrder: 10,
      configJson: JSON.stringify({
        ctaLabel: 'موقع المعرض وساعات العمل',
        ctaHref: '/contact',
      }),
    },
    {
      type: 'FEATURED_COLLECTIONS_SPLIT',
      titleAr: 'تشكيلاتنا المختارة',
      subtitleAr: 'استعرض أبرز أقسام المتجر وتعرف على منتجاتها المميزة',
      isActive: true,
      displayOrder: 11,
      configJson: JSON.stringify({
        categoryIds: featuredCollectionIds,
        ctaLabel: 'استكشف القسم',
      }),
    },
    {
      type: 'TRUST_MARQUEE',
      titleAr: 'لماذا متجر النور؟',
      subtitleAr: null,
      isActive: true,
      displayOrder: 12,
      configJson: JSON.stringify({
        items: [
          { icon: 'Truck', text: 'توصيل سريع إلى كافة المناطق اللبنانية' },
          { icon: 'ShieldCheck', text: 'جودة مضمونة وفحص دقيق قبل الشحن' },
          { icon: 'BadgePercent', text: 'أسعار منافسة وعروض متجددة أسبوعياً' },
          { icon: 'Headphones', text: 'دعم مباشر وسريع عبر واتساب' },
          { icon: 'Store', text: 'إمكانية الاستلام المباشر من معرض عنجر' },
        ],
      }),
    },
  ];

  await prisma.$transaction(
    defaultSections.map((section) => prisma.homeSection.create({ data: section }))
  );

  console.log(
    `[seed:home-sections] Successfully seeded ${defaultSections.length} default homepage sections.`
  );
}

seedHomeSections()
  .catch((err) => {
    console.error('[seed:home-sections] Failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
