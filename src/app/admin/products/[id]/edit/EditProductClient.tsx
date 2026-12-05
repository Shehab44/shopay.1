/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { updateProduct } from '../../actions';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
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
      toast.success('تم تحديث المنتج بنجاح');
      router.push('/admin/products');
    } catch (err: any) {
      toast.error(err?.message || 'حدث خطأ أثناء التحديث');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
      {!canEditBusinessFields && (
        <div className="p-3 rounded-xl bg-shopay-purple/10 border border-shopay-purple/20 text-xs font-semibold text-shopay-purple">
          وضع المصوّر: يمكنك تعديل اسم المنتج والوصف فقط. تعديل السعر أو حالة التوفر متاح للمدير والمحاسب.
        </div>
      )}

      <div>
        <label className="block text-sm font-semibold text-shopay-black mb-2">اسم المنتج (عربي)</label>
        <input 
          type="text" 
          value={formData.nameAr}
          onChange={(e) => setFormData({...formData, nameAr: e.target.value})}
          className="w-full bg-shopay-gray-light text-shopay-black px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-shopay-purple/50"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-shopay-black mb-2">الوصف</label>
        <textarea 
          value={formData.description}
          onChange={(e) => setFormData({...formData, description: e.target.value})}
          className="w-full bg-shopay-gray-light text-shopay-black px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-shopay-purple/50 min-h-[120px]"
          placeholder="اكتب وصف المنتج هنا لتشجيع العميل على الشراء..."
        ></textarea>
      </div>

      {canEditBusinessFields && (
        <>
          <div>
            <label className="block text-sm font-semibold text-shopay-black mb-2">السعر</label>
            <input 
              type="number" 
              step="0.01"
              value={formData.price}
              onChange={(e) => setFormData({...formData, price: parseFloat(e.target.value) || 0})}
              className="w-full bg-shopay-gray-light text-shopay-black px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-shopay-purple/50"
              required
            />
          </div>

          <div className="flex items-center gap-2">
            <input 
              type="checkbox" 
              checked={formData.isActive}
              onChange={(e) => setFormData({...formData, isActive: e.target.checked})}
              className="rounded text-shopay-purple focus:ring-shopay-purple w-5 h-5"
            />
            <label className="text-sm font-semibold text-shopay-black">منتج نشط (يظهر في المتجر)</label>
          </div>

          <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-400/10 border border-amber-400/40">
            <input 
              id="allowOutOfStockOrder"
              type="checkbox" 
              checked={formData.allowOutOfStockOrder}
              onChange={(e) => setFormData({...formData, allowOutOfStockOrder: e.target.checked})}
              className="rounded text-shopay-purple focus:ring-shopay-purple w-5 h-5 mt-0.5"
            />
            <label htmlFor="allowOutOfStockOrder" className="text-sm font-semibold text-shopay-black cursor-pointer">
              السماح بالطلب عند نفاد الكمية (متوفر في مستودع خارجي رغم أن الكمية بالمنارة 0)
            </label>
          </div>
        </>
      )}

      <div className="flex gap-4 pt-4 border-t border-shopay-gray-light">
        <button 
          type="submit" 
          disabled={loading}
          className="bg-shopay-purple text-shopay-white px-6 py-2 rounded-lg font-bold hover:bg-shopay-black transition-colors flex items-center gap-2"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          حفظ التغييرات
        </button>
        <button 
          type="button" 
          onClick={() => router.push('/admin/products')}
          className="bg-shopay-gray-light text-shopay-black px-6 py-2 rounded-lg font-bold hover:bg-black/5 transition-colors"
        >
          إلغاء
        </button>
      </div>
    </form>
  );
}
