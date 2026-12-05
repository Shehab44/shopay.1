import Link from 'next/link';
import prisma from '@/lib/db';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { getCurrentStaffUser } from '@/lib/auth-guard';
import EditProductClient from './EditProductClient';
import ProductImageUpload from '../../ProductImageUpload';

export const dynamic = 'force-dynamic';

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, staffUser] = await Promise.all([params, getCurrentStaffUser()]);
  const productId = parseInt(id, 10);

  if (isNaN(productId)) {
    notFound();
  }

  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: { category: true },
  });

  if (!product) {
    notFound();
  }

  const userRole = staffUser?.role || 'ADMIN';
  const canUploadImages = userRole === 'ADMIN' || userRole === 'PHOTOGRAPHER';

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex items-center gap-3">
        <Link
          href="/admin/products"
          className="p-2 rounded-lg bg-white border border-gray-200 text-gray-600 hover:border-shopay-purple hover:text-shopay-purple transition-colors"
          title="العودة للمنتجات"
        >
          <ArrowRight className="w-4 h-4" />
        </Link>
        <div>
          <h2 className="text-xl font-bold text-shopay-black">{product.nameAr}</h2>
          <p className="text-xs font-mono text-gray-500 mt-0.5">#{product.matCode}</p>
        </div>
      </div>

      {canUploadImages && (
        <div className="bg-white p-5 rounded-xl border border-gray-200/80 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <h3 className="text-sm font-bold text-shopay-black mb-3 pb-2.5 border-b border-gray-100">
            صور المنتج
          </h3>
          <ProductImageUpload
            productId={product.id}
            matCode={product.matCode}
            currentImageUrl={product.mainImageUrl}
          />
        </div>
      )}

      <div className="bg-white p-5 rounded-xl border border-gray-200/80 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <EditProductClient product={product} userRole={userRole} />
      </div>
    </div>
  );
}
