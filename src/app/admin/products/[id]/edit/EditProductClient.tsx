/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { updateProduct } from '../../actions';
import { toast } from 'sonner';
import { Loader2, Save } from 'lucide-react';
import type { StaffRole } from '@/lib/roles';

export default function EditProductClient({
  product,
  userRole = 'ADMIN',
}: {
  product: any;
  userRole?: StaffRole;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const canEditBusinessFields = userRole === 'ADMIN' || userRole === 'ACCOUNTANT';

  const [formData, setFormData] = useState({
    nameAr: product.nameAr,
    description: product.description || '',
    price: product.price,
    isActive: product.isActive,
    allowOutOfStockOrder: Boolean(product.allowOutOfStockOrder),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = canEditBusinessFields
        ? formData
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
    <form onSubmit={handleSubmit} className="space-y-5 max-w-2xl">
      <div>
        <label className="block text-xs font-semibold text-gray-700 mb-1.5">
          اسم المنتج (عربي)
        </label>
        <input
          type="text"
          value={formData.nameAr}
          onChange={(e) => setFormData({ ...formData, nameAr: e.target.value })}
          className="w-full bg-white border border-gray-200 text-shopay-black px-3.5 py-2.5 rounded-lg text-sm focus:outline-none focus:border-shopay-purple focus:ring-2 focus:ring-shopay-purple/15"
          required
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-gray-700 mb-1.5">الوصف</label>
        <textarea
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          className="w-full bg-white border border-gray-200 text-shopay-black px-3.5 py-2.5 rounded-lg text-sm focus:outline-none focus:border-shopay-purple focus:ring-2 focus:ring-shopay-purple/15 min-h-[120px]"
          placeholder="اكتب وصفاً مختصراً وواضحاً للمنتج..."
        ></textarea>
      </div>

      {canEditBusinessFields && (
        <>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">السعر ($)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              dir="ltr"
              value={formData.price}
              onChange={(e) =>
                setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })
              }
              className="w-full bg-white border border-gray-200 text-shopay-black px-3.5 py-2.5 rounded-lg text-sm text-left font-bold focus:outline-none focus:border-shopay-purple focus:ring-2 focus:ring-shopay-purple/15"
              required
            />
          </div>

          <div className="space-y-3 pt-1">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isActive}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                className="rounded accent-shopay-purple w-4 h-4"
              />
              <span className="text-sm font-medium text-shopay-black">
                منتج منشور (يظهر في واجهة المتجر)
              </span>
            </label>

            <label className="flex items-start gap-2.5 p-3 rounded-lg bg-amber-50/70 border border-amber-200/80 cursor-pointer">
              <input
                id="allowOutOfStockOrder"
                type="checkbox"
                checked={formData.allowOutOfStockOrder}
                onChange={(e) =>
                  setFormData({ ...formData, allowOutOfStockOrder: e.target.checked })
                }
                className="rounded accent-shopay-purple w-4 h-4 mt-0.5"
              />
              <span className="text-xs font-semibold text-amber-900 leading-relaxed">
                السماح بالطلب عند نفاد الكمية (متوفر في مستودع خارجي رغم أن الكمية بالمنارة 0)
              </span>
            </label>
          </div>
        </>
      )}

      <div className="flex items-center gap-3 pt-4 border-t border-gray-100">
        <button
          type="submit"
          disabled={loading}
          className="bg-shopay-purple hover:bg-shopay-black text-white px-5 py-2.5 rounded-lg text-sm font-bold transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>حفظ التغييرات</span>
        </button>
        <button
          type="button"
          onClick={() => router.push('/admin/products')}
          className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer"
        >
          رجوع
        </button>
      </div>
    </form>
  );
}
