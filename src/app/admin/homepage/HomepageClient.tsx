'use client';

import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  ExternalLink,
  Loader2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import {
  HOME_SECTION_META,
  type HomeSectionConfig,
  type HomeSectionType,
  type TrustMarqueeItem,
} from '@/lib/home-sections';

export interface AdminHomeSectionItem {
  id: number;
  type: HomeSectionType;
  titleAr: string | null;
  subtitleAr: string | null;
  isActive: boolean;
  displayOrder: number;
  config: HomeSectionConfig;
  updatedAt: string;
}

export interface HomepageCategoryOption {
  id: number;
  codePrefix: string;
  nameAr: string;
  isActive: boolean;
  parentId: number | null;
}

const TRUST_ICON_OPTIONS = [
  { value: 'Truck', label: 'شاحنة توصيل' },
  { value: 'ShieldCheck', label: 'درع ضمان' },
  { value: 'BadgePercent', label: 'نسبة خصم' },
  { value: 'Headphones', label: 'دعم فني' },
  { value: 'Store', label: 'صالة عرض' },
  { value: 'Sparkles', label: 'جودة مميزة' },
  { value: 'PackageCheck', label: 'تغليف وفحص' },
  { value: 'Clock', label: 'سرعة التجهيز' },
] as const;

export default function HomepageClient({
  initialSections,
  categories,
}: {
  initialSections: AdminHomeSectionItem[];
  categories: HomepageCategoryOption[];
}) {
  const [sections, setSections] = useState<AdminHomeSectionItem[]>(initialSections);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [reordering, setReordering] = useState(false);

  const activeCount = sections.filter((s) => s.isActive).length;

  const handleReorder = async (sectionId: number, direction: 'up' | 'down') => {
    setReordering(true);
    setBusyId(sectionId);
    try {
      const res = await fetch('/api/v1/admin/homepage', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reorder', sectionId, direction }),
      });
      const data: { sections?: AdminHomeSectionItem[]; error?: string } = await res
        .json()
        .catch(() => ({}));
      if (!res.ok || !data.sections) {
        throw new Error(data.error || 'تعذّر إعادة ترتيب الأقسام');
      }
      setSections(data.sections);
      toast.success('تم تحديث ترتيب أقسام الصفحة الرئيسية');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'فشل إعادة الترتيب');
    } finally {
      setReordering(false);
      setBusyId(null);
    }
  };

  const handleToggleActive = async (section: AdminHomeSectionItem) => {
    setBusyId(section.id);
    try {
      const res = await fetch('/api/v1/admin/homepage', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: section.id,
          isActive: !section.isActive,
        }),
      });
      const data: { section?: AdminHomeSectionItem; error?: string } = await res
        .json()
        .catch(() => ({}));
      if (!res.ok || !data.section) {
        throw new Error(data.error || 'فشل تغيير حالة القسم');
      }
      setSections((prev) =>
        prev.map((s) => (s.id === section.id ? data.section! : s))
      );
      toast.success(
        data.section.isActive ? 'تم إظهار القسم في الواجهة' : 'تم إخفاء القسم عن الواجهة'
      );
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'فشل تغيير حالة القسم');
    } finally {
      setBusyId(null);
    }
  };

  const handleSectionSaved = (updated: AdminHomeSectionItem) => {
    setSections((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
  };

  return (
    <div className="space-y-4">
      {/* Header Summary Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-md border border-[#EAE4DC] p-4">
        <div>
          <h2 className="text-sm font-bold text-[#1C1917]">
            تصميم وترتيب وحدات الصفحة الرئيسية
          </h2>
          <p className="text-xs text-[#57534E] mt-0.5">
            تحكّم بظهور وترتيب وإعدادات كل وحدة في الواجهة الرئيسية للمتجر؛ التغييرات تُطبّق فوراً مع تحديث الكاش.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs tabular-nums">
          <span className="px-2.5 py-1 rounded-md bg-[#FAF6F2] border border-[#EAE4DC] text-[#5C4033] font-semibold">
            إجمالي الوحدات: {sections.length} • مفعّلة: {activeCount}
          </span>
          <Link
            href="/admin/banners"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-[#EAE4DC] bg-white hover:bg-[#FAF6F2] text-[#5C4033] font-semibold transition-colors"
          >
            <span>إدارة البانرات</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Sections List */}
      <div className="space-y-2.5">
        {sections.map((section, index) => {
          const meta = HOME_SECTION_META[section.type];
          const isExpanded = expandedId === section.id;
          const isBusy = busyId === section.id;

          return (
            <div
              key={section.id}
              className={`rounded-md border transition-colors ${
                section.isActive
                  ? 'bg-white border-[#EAE4DC]'
                  : 'bg-[#FAF6F2]/60 border-amber-200/80'
              }`}
            >
              <div className="p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <span className="w-7 h-7 rounded-md bg-[#FAF6F2] border border-[#EAE4DC] text-[#5C4033] text-xs font-bold tabular-nums flex items-center justify-center shrink-0 mt-0.5">
                    {index + 1}
                  </span>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-[#1C1917]">
                        {meta.labelAr}
                      </h3>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#F3EFEA] text-[#5C4033] border border-[#EAE4DC]">
                        {meta.badgeAr}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                          section.isActive
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-stone-100 text-stone-600 border-stone-200'
                        }`}
                      >
                        {section.isActive ? 'ظاهر' : 'مخفي'}
                      </span>
                    </div>

                    <p className="text-xs text-[#57534E] mt-0.5">
                      {section.titleAr ? (
                        <>
                          <span className="font-semibold text-[#5C4033]">العنوان:</span>{' '}
                          {section.titleAr}
                        </>
                      ) : (
                        meta.descriptionAr
                      )}
                    </p>
                  </div>
                </div>

                {/* Row Actions */}
                <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                  <button
                    type="button"
                    disabled={reordering || isBusy || index === 0}
                    onClick={() => handleReorder(section.id, 'up')}
                    title="نقل للأعلى"
                    className="p-1.5 rounded-md border border-[#EAE4DC] bg-white hover:bg-[#FAF6F2] text-[#5C4033] disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    disabled={reordering || isBusy || index === sections.length - 1}
                    onClick={() => handleReorder(section.id, 'down')}
                    title="نقل للأسفل"
                    className="p-1.5 rounded-md border border-[#EAE4DC] bg-white hover:bg-[#FAF6F2] text-[#5C4033] disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleToggleActive(section)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#EAE4DC] bg-white hover:bg-[#FAF6F2] text-xs font-semibold text-[#1C1917] disabled:opacity-50 cursor-pointer"
                  >
                    {isBusy && !reordering ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : section.isActive ? (
                      <EyeOff className="w-3.5 h-3.5 text-stone-500" />
                    ) : (
                      <Eye className="w-3.5 h-3.5 text-emerald-600" />
                    )}
                    <span>{section.isActive ? 'إخفاء' : 'إظهار'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedId((prev) => (prev === section.id ? null : section.id))
                    }
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                      isExpanded
                        ? 'bg-[#5C4033] text-white border-[#5C4033]'
                        : 'bg-white text-[#5C4033] border-[#EAE4DC] hover:border-[#5C4033]'
                    }`}
                  >
                    <span>تخصيص</span>
                    {isExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {isExpanded && (
                <SectionConfigEditor
                  section={section}
                  categories={categories}
                  onSaved={handleSectionSaved}
                  onClose={() => setExpandedId(null)}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SectionConfigEditor({
  section,
  categories,
  onSaved,
  onClose,
}: {
  section: AdminHomeSectionItem;
  categories: HomepageCategoryOption[];
  onSaved: (updated: AdminHomeSectionItem) => void;
  onClose: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [titleAr, setTitleAr] = useState(section.titleAr || '');
  const [subtitleAr, setSubtitleAr] = useState(section.subtitleAr || '');
  const [config, setConfig] = useState<HomeSectionConfig>(() => ({
    ...section.config,
  }));
  const [newSearchTerm, setNewSearchTerm] = useState('');
  const [newPerk, setNewPerk] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (section.type === 'UNDER_PRICE_GRID') {
      const priceVal = Number(config.maxPrice);
      if (!Number.isFinite(priceVal) || priceVal < 1 || priceVal > 1000) {
        toast.error('سقف السعر يجب أن يكون بين 1$ و 1000$');
        return;
      }
    }

    setSaving(true);
    try {
      const res = await fetch('/api/v1/admin/homepage', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: section.id,
          titleAr: titleAr.trim() || null,
          subtitleAr: subtitleAr.trim() || null,
          config,
        }),
      });
      const data: { section?: AdminHomeSectionItem; error?: string } = await res
        .json()
        .catch(() => ({}));
      if (!res.ok || !data.section) {
        throw new Error(data.error || 'تعذّر حفظ إعدادات القسم');
      }
      onSaved(data.section);
      toast.success(`تم حفظ إعدادات «${HOME_SECTION_META[section.type].labelAr}»`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'حدث خطأ أثناء الحفظ');
    } finally {
      setSaving(false);
    }
  };

  const toggleCategoryInList = (catId: number, maxCount: number) => {
    const current = config.categoryIds || [];
    if (current.includes(catId)) {
      setConfig((prev) => ({
        ...prev,
        categoryIds: current.filter((id) => id !== catId),
      }));
      return;
    }
    if (current.length >= maxCount) {
      toast.error(`يمكنك اختيار ${maxCount} أقسام كحد أقصى لهذه الوحدة`);
      return;
    }
    setConfig((prev) => ({
      ...prev,
      categoryIds: [...current, catId],
    }));
  };

  const addSearchTerm = () => {
    const term = newSearchTerm.trim();
    if (!term) return;
    const current = config.terms || [];
    if (current.includes(term)) {
      toast.error('هذا المصطلح مضاف بالفعل');
      return;
    }
    if (current.length >= 20) {
      toast.error('الحد الأقصى 20 مصطلح بحث شائع');
      return;
    }
    setConfig((prev) => ({ ...prev, terms: [...current, term] }));
    setNewSearchTerm('');
  };

  const addPerk = () => {
    const perk = newPerk.trim();
    if (!perk) return;
    const current = config.perks || [];
    if (current.length >= 5) {
      toast.error('الحد الأقصى 5 نقاط مزايا');
      return;
    }
    setConfig((prev) => ({ ...prev, perks: [...current, perk] }));
    setNewPerk('');
  };

  const updateMarqueeItem = (
    index: number,
    patch: Partial<TrustMarqueeItem>
  ) => {
    const items = [...(config.items || [])];
    items[index] = { ...items[index], ...patch };
    setConfig((prev) => ({ ...prev, items }));
  };

  const addMarqueeItem = () => {
    const items = [...(config.items || [])];
    if (items.length >= 12) {
      toast.error('الحد الأقصى 12 عنصراً في شريط الثقة');
      return;
    }
    items.push({ icon: 'Sparkles', text: '' });
    setConfig((prev) => ({ ...prev, items }));
  };

  const removeMarqueeItem = (index: number) => {
    const items = (config.items || []).filter((_, i) => i !== index);
    setConfig((prev) => ({ ...prev, items }));
  };

  return (
    <form
      onSubmit={handleSave}
      noValidate
      className="border-t border-[#EAE4DC] bg-[#FAF6F2]/70 p-4 space-y-4"
    >
      {/* Common Title & Subtitle */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-[#1C1917] mb-1">
            العنوان الرئيسي للقسم (عربي)
          </label>
          <input
            type="text"
            value={titleAr}
            onChange={(e) => setTitleAr(e.target.value)}
            placeholder="اتركه فارغاً لاستخدام العنوان الافتراضي"
            className="w-full rounded-md border border-[#EAE4DC] bg-white px-3 py-2 text-xs text-[#1C1917] focus:outline-none focus:border-[#5C4033]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1C1917] mb-1">
            العنوان الفرعي / الوصف المختصر (اختياري)
          </label>
          <input
            type="text"
            value={subtitleAr}
            onChange={(e) => setSubtitleAr(e.target.value)}
            placeholder="وصف مختصر يظهر أسفل العنوان"
            className="w-full rounded-md border border-[#EAE4DC] bg-white px-3 py-2 text-xs text-[#1C1917] focus:outline-none focus:border-[#5C4033]"
          />
        </div>
      </div>

      {/* Type-Specific Settings */}
      {section.type === 'CATEGORY_CIRCLES' && (
        <div className="max-w-xs">
          <label className="block text-xs font-semibold text-[#1C1917] mb-1">
            الحد الأقصى لعدد الدوائر المعروضة
          </label>
          <input
            type="number"
            min={4}
            max={24}
            value={config.maxItems ?? 12}
            onChange={(e) =>
              setConfig((prev) => ({
                ...prev,
                maxItems: parseInt(e.target.value, 10) || 12,
              }))
            }
            className="w-full rounded-md border border-[#EAE4DC] bg-white px-3 py-2 text-xs tabular-nums focus:outline-none focus:border-[#5C4033]"
          />
        </div>
      )}

      {section.type === 'HERO_BANNER' && (
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="w-full max-w-xs">
            <label className="block text-xs font-semibold text-[#1C1917] mb-1">
              مدة التبديل التلقائي بين الشرائح (بالملي ثانية)
            </label>
            <input
              type="number"
              min={2500}
              max={15000}
              step={500}
              value={config.autoplayMs ?? 5500}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  autoplayMs: parseInt(e.target.value, 10) || 5500,
                }))
              }
              className="w-full rounded-md border border-[#EAE4DC] bg-white px-3 py-2 text-xs tabular-nums focus:outline-none focus:border-[#5C4033]"
            />
          </div>
          <Link
            href="/admin/banners"
            className="text-xs font-semibold text-[#B87333] hover:underline"
          >
            إدارة صور شرائح الهيرو ←
          </Link>
        </div>
      )}

      {(section.type === 'PRODUCT_TABS' || section.type === 'SECONDARY_TABS') && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#1C1917] mb-1">
              عدد المنتجات في كل تبويب
            </label>
            <input
              type="number"
              min={4}
              max={20}
              value={config.limit ?? 10}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  limit: parseInt(e.target.value, 10) || 10,
                }))
              }
              className="w-full rounded-md border border-[#EAE4DC] bg-white px-3 py-2 text-xs tabular-nums focus:outline-none focus:border-[#5C4033]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917] mb-1">
              عناوين التبويبات الثلاثة (مفصولة بفاصلة)
            </label>
            <input
              type="text"
              value={(config.tabLabels || []).join('، ')}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  tabLabels: e.target.value
                    .split(/[,،]/)
                    .map((s) => s.trim())
                    .filter(Boolean),
                }))
              }
              placeholder="الأكثر طلباً، وصل حديثاً، عروض التوفير"
              className="w-full rounded-md border border-[#EAE4DC] bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#5C4033]"
            />
          </div>
        </div>
      )}

      {section.type === 'SPOTLIGHT_SPLIT' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                القسم المسلّط عليه الضوء
              </label>
              <select
                value={config.categoryId ?? ''}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    categoryId: e.target.value ? Number(e.target.value) : null,
                  }))
                }
                className="w-full rounded-md border border-[#EAE4DC] bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#5C4033]"
              >
                <option value="">تلقائي (أغنى قسم متوفر بالصور)</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nameAr} (#{c.codePrefix})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                شارة القسم (Badge)
              </label>
              <input
                type="text"
                value={config.badgeText || ''}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, badgeText: e.target.value }))
                }
                placeholder="مثال: الأكثر تميزاً"
                className="w-full rounded-md border border-[#EAE4DC] bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#5C4033]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                الجزء الملوّن بالنحاسي من العنوان
              </label>
              <input
                type="text"
                value={config.highlightText || ''}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, highlightText: e.target.value }))
                }
                placeholder="مثال: تشكيلة المنزل والمطبخ"
                className="w-full rounded-md border border-[#EAE4DC] bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#5C4033]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                نص زر الإجراء (CTA)
              </label>
              <input
                type="text"
                value={config.ctaLabel || ''}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, ctaLabel: e.target.value }))
                }
                placeholder="تسوّق التشكيلة"
                className="w-full rounded-md border border-[#EAE4DC] bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#5C4033]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                عدد البطاقات الطولية
              </label>
              <input
                type="number"
                min={2}
                max={10}
                value={config.limit ?? 4}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    limit: parseInt(e.target.value, 10) || 4,
                  }))
                }
                className="w-full rounded-md border border-[#EAE4DC] bg-white px-3 py-2 text-xs tabular-nums focus:outline-none focus:border-[#5C4033]"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#1C1917]">
              نقاط المزايا (3 نقاط مقترحة)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {(config.perks || []).map((perk, idx) => (
                <span
                  key={`${perk}-${idx}`}
                  className="inline-flex items-center gap-1.5 bg-white border border-[#EAE4DC] rounded-full px-3 py-1 text-xs text-[#1C1917]"
                >
                  <span>{perk}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setConfig((prev) => ({
                        ...prev,
                        perks: (prev.perks || []).filter((_, i) => i !== idx),
                      }))
                    }
                    className="text-red-500 hover:text-red-700 cursor-pointer"
                    aria-label="حذف الميزة"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex items-center gap-2 max-w-md">
              <input
                type="text"
                value={newPerk}
                onChange={(e) => setNewPerk(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addPerk();
                  }
                }}
                placeholder="أضف نقطة ميزة جديدة..."
                className="flex-1 rounded-md border border-[#EAE4DC] bg-white px-3 py-1.5 text-xs focus:outline-none focus:border-[#5C4033]"
              />
              <button
                type="button"
                onClick={addPerk}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-white border border-[#EAE4DC] hover:border-[#5C4033] text-xs font-semibold text-[#5C4033] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {section.type === 'UNDER_PRICE_GRID' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#1C1917] mb-1">
              سقف السعر الأعلى ($) *
            </label>
            <input
              type="number"
              min={1}
              max={1000}
              step="0.5"
              dir="ltr"
              value={config.maxPrice ?? 10}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  maxPrice: parseFloat(e.target.value) || 10,
                }))
              }
              className="w-full rounded-md border border-[#EAE4DC] bg-white px-3 py-2 text-xs text-left font-bold tabular-nums focus:outline-none focus:border-[#B87333]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917] mb-1">
              عدد البطاقات المعروضة (3×2 = 6)
            </label>
            <input
              type="number"
              min={3}
              max={12}
              value={config.limit ?? 6}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  limit: parseInt(e.target.value, 10) || 6,
                }))
              }
              className="w-full rounded-md border border-[#EAE4DC] bg-white px-3 py-2 text-xs tabular-nums focus:outline-none focus:border-[#5C4033]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C1917] mb-1">
              نص زر عرض الكل
            </label>
            <input
              type="text"
              value={config.ctaLabel || ''}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, ctaLabel: e.target.value }))
              }
              placeholder="عرض الكل أقل من $10"
              className="w-full rounded-md border border-[#EAE4DC] bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#5C4033]"
            />
          </div>
        </div>
      )}

      {(section.type === 'BENTO_CATEGORIES' ||
        section.type === 'LIFESTYLE_4_CARDS' ||
        section.type === 'FEATURED_COLLECTIONS_SPLIT') && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold text-[#1C1917]">
              {section.type === 'BENTO_CATEGORIES'
                ? 'اختر 3 أقسام لشبكة البينتو (الأول = البطاقة الرئيسية الكبيرة، الثاني والثالث = البطاقتان الجانبيتان):'
                : section.type === 'LIFESTYLE_4_CARDS'
                  ? 'اختر حتى 4 أقسام لبطاقات أنماط الحياة:'
                  : 'اختر 3 إلى 4 أقسام لقسم التشكيلات المختارة التفاعلية:'}
            </label>
            <span className="text-[11px] font-bold text-[#B87333] tabular-nums">
              المختار: {(config.categoryIds || []).length} /{' '}
              {section.type === 'BENTO_CATEGORIES' ? 3 : 4}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {categories.map((cat) => {
              const selectedList = config.categoryIds || [];
              const pos = selectedList.indexOf(cat.id);
              const isSelected = pos !== -1;
              const maxAllowed = section.type === 'BENTO_CATEGORIES' ? 3 : 4;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => toggleCategoryInList(cat.id, maxAllowed)}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-md border text-right text-xs transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#5C4033] text-white border-[#5C4033] font-semibold'
                      : 'bg-white text-[#1C1917] border-[#EAE4DC] hover:border-[#5C4033]'
                  }`}
                >
                  <span className="truncate">{cat.nameAr}</span>
                  {isSelected && (
                    <span className="w-5 h-5 rounded-full bg-white/20 text-white text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                      {pos + 1}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {(section.type === 'BENTO_CATEGORIES' ||
            section.type === 'FEATURED_COLLECTIONS_SPLIT') && (
            <div className="max-w-xs">
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                نص زر البطاقات
              </label>
              <input
                type="text"
                value={config.ctaLabel || ''}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, ctaLabel: e.target.value }))
                }
                placeholder="تسوّق الآن"
                className="w-full rounded-md border border-[#EAE4DC] bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#5C4033]"
              />
            </div>
          )}
        </div>
      )}

      {section.type === 'POPULAR_SEARCHES' && (
        <div className="space-y-2.5">
          <label className="block text-xs font-semibold text-[#1C1917]">
            مصطلحات البحث الشائعة (تظهر كأزرار سريعة للزبائن)
          </label>
          <div className="flex flex-wrap gap-1.5">
            {(config.terms || []).map((term, idx) => (
              <span
                key={`${term}-${idx}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#EAE4DC] px-3 py-1 text-xs font-medium text-[#5C4033]"
              >
                <span>✓ {term}</span>
                <button
                  type="button"
                  onClick={() =>
                    setConfig((prev) => ({
                      ...prev,
                      terms: (prev.terms || []).filter((_, i) => i !== idx),
                    }))
                  }
                  className="text-red-500 hover:text-red-700 cursor-pointer"
                  aria-label={`حذف ${term}`}
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>

          <div className="flex items-center gap-2 max-w-md">
            <input
              type="text"
              value={newSearchTerm}
              onChange={(e) => setNewSearchTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSearchTerm();
                }
              }}
              placeholder="مثال: أدوات مطبخ"
              className="flex-1 rounded-md border border-[#EAE4DC] bg-white px-3 py-1.5 text-xs focus:outline-none focus:border-[#5C4033]"
            />
            <button
              type="button"
              onClick={addSearchTerm}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-white border border-[#EAE4DC] hover:border-[#5C4033] text-xs font-semibold text-[#5C4033] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة وسم</span>
            </button>
          </div>
        </div>
      )}

      {(section.type === 'COUNTDOWN_BANNER' || section.type === 'SHOWROOM_COLLAGE') && (
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 max-w-xl">
            <div>
              <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                نص الزر الافتراضي (في حال لم يُحدد بالبانر)
              </label>
              <input
                type="text"
                value={config.ctaLabel || ''}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, ctaLabel: e.target.value }))
                }
                placeholder="تسوّق الآن"
                className="w-full rounded-md border border-[#EAE4DC] bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#5C4033]"
              />
            </div>

            {section.type === 'SHOWROOM_COLLAGE' && (
              <div>
                <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                  رابط الزر
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={config.ctaHref || ''}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, ctaHref: e.target.value }))
                  }
                  placeholder="/contact"
                  className="w-full rounded-md border border-[#EAE4DC] bg-white px-3 py-2 text-xs font-mono text-left focus:outline-none focus:border-[#5C4033]"
                />
              </div>
            )}
          </div>

          <Link
            href="/admin/banners"
            className="text-xs font-semibold text-[#B87333] hover:underline"
          >
            {section.type === 'COUNTDOWN_BANNER'
              ? 'ضبط توقيت العد التنازلي من صفحة البانرات ←'
              : 'رفع صور كولاج المعرض من صفحة البانرات ←'}
          </Link>
        </div>
      )}

      {section.type === 'TRUST_MARQUEE' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-[#1C1917]">
              عناصر شريط الثقة المتحرك
            </label>
            <button
              type="button"
              onClick={addMarqueeItem}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#EAE4DC] hover:border-[#5C4033] text-xs font-semibold text-[#5C4033] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة عنصر</span>
            </button>
          </div>

          <div className="space-y-2">
            {(config.items || []).map((item, idx) => (
              <div
                key={idx}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
              >
                <select
                  value={item.icon || 'Sparkles'}
                  onChange={(e) =>
                    updateMarqueeItem(idx, { icon: e.target.value })
                  }
                  className="sm:w-40 rounded-md border border-[#EAE4DC] bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#5C4033]"
                >
                  {TRUST_ICON_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={item.text}
                  onChange={(e) =>
                    updateMarqueeItem(idx, { text: e.target.value })
                  }
                  placeholder="نص رسالة الثقة..."
                  className="flex-1 rounded-md border border-[#EAE4DC] bg-white px-3 py-1.5 text-xs focus:outline-none focus:border-[#5C4033]"
                />
                <button
                  type="button"
                  onClick={() => removeMarqueeItem(idx)}
                  className="p-1.5 rounded-md border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer self-end sm:self-auto"
                  aria-label="حذف العنصر"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Save Actions */}
      <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#EAE4DC]">
        <button
          type="button"
          onClick={onClose}
          className="px-3 py-1.5 rounded-md border border-[#EAE4DC] bg-white hover:bg-stone-50 text-xs font-semibold text-[#57534E] cursor-pointer"
        >
          إغلاق
        </button>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md bg-[#5C4033] hover:bg-[#463026] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer transition-colors"
        >
          {saving ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Save className="w-3.5 h-3.5" />
          )}
          <span>حفظ إعدادات الوحدة</span>
        </button>
      </div>
    </form>
  );
}
