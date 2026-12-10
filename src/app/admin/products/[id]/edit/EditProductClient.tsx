/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { updateProduct } from '../../actions';
import { toast } from 'sonner';
import { Camera, Image as ImageIcon, Loader2, Save } from 'lucide-react';
import type { StaffRole } from '@/lib/roles';
import QuickPhotoStudioModal from '@/components/admin/QuickPhotoStudioModal';

export default function EditProductClient({
  product,
  userRole = 'ADMIN',
}: {
  product: any;
  userRole?: StaffRole;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [isStudioOpen, setIsStudioOpen] = useState(false);
  const [mainImageUrl, setMainImageUrl] = useState<string | null>(
    product.mainImageUrl || null
  );
  const [imagesCount, setImagesCount] = useState<number>(
    product._count?.images ?? (product.mainImageUrl ? 1 : 0)
  );
  const canEditBusinessFields = userRole === 'ADMIN' || userRole === 'ACCOUNTANT';
  const canManagePhotos = userRole === 'ADMIN' || userRole === 'PHOTOGRAPHER';

  const [formData, setFormData] = useState({
    nameAr: product.nameAr,
    description: product.description || '',
    price: product.price ?? 0,
    compareAtPrice:
      product.compareAtPrice !== null &&
      product.compareAtPrice !== undefined &&
      Number(product.compareAtPrice) > 0
        ? String(product.compareAtPrice)
        : '',
    isActive: Boolean(product.isActive),
    allowOutOfStockOrder: Boolean(product.allowOutOfStockOrder),
  });

  const parsedCompareAt =
    formData.compareAtPrice.trim() === '' ? null : parseFloat(formData.compareAtPrice);
  const hasActiveDiscount =
    parsedCompareAt !== null &&
    Number.isFinite(parsedCompareAt) &&
    parsedCompareAt > formData.price &&
    formData.price > 0;
  const discountPercent = hasActiveDiscount
    ? Math.round(((parsedCompareAt - formData.price) / parsedCompareAt) * 100)
    : 0;
  const hasInvalidDiscount =
    parsedCompareAt !== null &&
    Number.isFinite(parsedCompareAt) &&
    parsedCompareAt > 0 &&
    parsedCompareAt <= formData.price;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nameAr.trim()) {
      toast.error('يرجى إدخال اسم المنتج باللغة العربية');
      return;
    }
    setLoading(true);
    try {
      const normalizedCompareAt =
        formData.compareAtPrice.trim() === ''
          ? null
          : parseFloat(formData.compareAtPrice);

      const payload = canEditBusinessFields
        ? {
            ...formData,
            compareAtPrice: normalizedCompareAt,
          }
        : {
            nameAr: formData.nameAr,
            description: formData.description,
          };

      await updateProduct(product.id, payload);
      toast.success('تم حفظ التغييرات بنجاح');
      router.push('/admin/products');
    } catch (err: any) {
      toast.error(err?.message || 'حدث خطأ أثناء الحفظ');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5 max-w-2xl">
      {canManagePhotos && (
        <div className="rounded-lg border border-[#EAE4DC] bg-[#FAF6F2] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-16 h-16 rounded-md border border-[#EAE4DC] bg-white overflow-hidden flex items-center justify-center shrink-0">
              {mainImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={mainImageUrl}
                  alt={product.nameAr}
                  className="w-full h-full object-contain p-1"
                />
              ) : (
                <ImageIcon className="w-5 h-5 text-slate-300" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-xs font-bold text-[#1C1917]">
                  صور المنتج ومعرض الاستوديو
                </h3>
                <span className="text-[11px] font-semibold bg-white border border-[#EAE4DC] text-[#5C4033] px-2 py-0.5 rounded-full tabular-nums">
                  {imagesCount} صورة
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                ارفع عدة صور دفعة واحدة، صنّفها (خلفية بيضاء / في الاستخدام)، وحدّد الصورة الرئيسية والترتيب.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsStudioOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md bg-[#5C4033] hover:bg-[#4a3328] text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
          >
            <Camera className="w-3.5 h-3.5 text-[#E5B887]" />
            <span>فتح استوديو المصوّر السريع</span>
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">
          اسم المنتج (عربي)
        </label>
        <input
          type="text"
          value={formData.nameAr}
          onChange={(e) => setFormData({ ...formData, nameAr: e.target.value })}
          className="w-full bg-white border border-[#EAE4DC] text-[#1C1917] px-3 py-2 rounded-md text-sm focus:outline-none focus:border-[var(--brand-primary)]"
          required
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">الوصف</label>
        <textarea
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          className="w-full bg-white border border-[#EAE4DC] text-[#1C1917] px-3 py-2 rounded-md text-sm focus:outline-none focus:border-[var(--brand-primary)] min-h-[110px]"
          placeholder="وصف مختصر وواضح للمنتج..."
        ></textarea>
      </div>

      {canEditBusinessFields && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="product-price"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                السعر ($)
              </label>
              <input
                id="product-price"
                type="number"
                step="0.01"
                min="0"
                dir="ltr"
                value={formData.price}
                onChange={(e) =>
                  setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })
                }
                className="w-full bg-white border border-[#EAE4DC] text-[#1C1917] px-3 py-2 rounded-md text-sm text-left font-bold tabular-nums focus:outline-none focus:border-[var(--brand-primary)]"
                required
              />
            </div>

            <div>
              <label
                htmlFor="product-compare-at-price"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                السعر قبل الخصم ($)
              </label>
              <input
                id="product-compare-at-price"
                type="number"
                step="0.01"
                min="0"
                dir="ltr"
                value={formData.compareAtPrice}
                onChange={(e) =>
                  setFormData({ ...formData, compareAtPrice: e.target.value })
                }
                placeholder="اتركه فارغاً لإلغاء العرض"
                className="w-full bg-white border border-[#EAE4DC] text-[#1C1917] px-3 py-2 rounded-md text-sm text-left font-bold tabular-nums focus:outline-none focus:border-[#B87333]"
              />
              {hasActiveDiscount ? (
                <p className="mt-1 text-[11px] font-bold text-[#B87333]">
                  عرض فعّال (-{discountPercent}%) — سيظهر المنتج تلقائياً في تبويب وقسم العروض بالواجهة.
                </p>
              ) : hasInvalidDiscount ? (
                <p className="mt-1 text-[11px] font-semibold text-amber-700">
                  لتفعيل العرض يجب أن يكون السعر قبل الخصم أعلى من السعر الحالي.
                </p>
              ) : (
                <p className="mt-1 text-[11px] text-slate-400">
                  اختياري — اتركه فارغاً لإلغاء العرض.
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isActive}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                className="rounded accent-[var(--brand-primary)] w-4 h-4"
              />
              <span className="text-xs font-semibold text-[#1C1917]">
                منتج منشور في المتجر
              </span>
            </label>

            <label className="flex items-start gap-2 p-3 rounded-md bg-amber-50 border border-amber-200 cursor-pointer">
              <input
                id="allowOutOfStockOrder"
                type="checkbox"
                checked={formData.allowOutOfStockOrder}
                onChange={(e) =>
                  setFormData({ ...formData, allowOutOfStockOrder: e.target.checked })
                }
                className="rounded accent-[var(--brand-primary)] w-4 h-4 mt-0.5"
              />
              <span className="text-xs font-semibold text-amber-950">
                السماح بالطلب عند نفاد الكمية (متوفر في مستودع خارجي رغم أن الكمية 0)
              </span>
            </label>
          </div>
        </>
      )}

      <div className="flex items-center gap-2 pt-3 border-t border-[#EAE4DC]">
        <button
          type="submit"
          disabled={loading}
          className="bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white px-4 py-2 rounded-md text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
        >
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          <span>حفظ</span>
        </button>
        <button
          type="button"
          onClick={() => router.push('/admin/products')}
          className="bg-white border border-[#EAE4DC] hover:bg-slate-50 text-slate-700 px-4 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer"
        >
          رجوع
        </button>
      </div>
    </form>

      {canManagePhotos && (
        <QuickPhotoStudioModal
          isOpen={isStudioOpen}
          onClose={() => setIsStudioOpen(false)}
          productId={product.id}
          productName={formData.nameAr || product.nameAr}
          matCode={product.matCode}
          initialMainImageUrl={mainImageUrl}
          onSynced={({ mainImageUrl: nextMain, imagesCount: nextCount }) => {
            setMainImageUrl(nextMain);
            setImagesCount(nextCount);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
