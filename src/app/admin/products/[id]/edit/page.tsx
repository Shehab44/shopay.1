import Link from 'next/link';
import prisma from '@/lib/db';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { requireAdminPageAccess } from '@/lib/auth-guard';
import { STAFF_ROLES } from '@/lib/roles';
import EditProductClient from './EditProductClient';
import ProductImageUpload from '../../ProductImageUpload';

export const dynamic = 'force-dynamic';

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const staffUser = await requireAdminPageAccess(STAFF_ROLES);
  const { id } = await params;
  const productId = parseInt(id, 10);

  if (isNaN(productId)) {
    notFound();
  }

  const userRole = staffUser.role;
  const isPhotographer = userRole === 'PHOTOGRAPHER';
  const canUploadImages = userRole === 'ADMIN' || isPhotographer;

  const product = isPhotographer
    ? await prisma.product.findUnique({
        where: { id: productId },
        select: {
          id: true,
          matCode: true,
          barcode: true,
          nameAr: true,
          description: true,
          mainImageUrl: true,
          category: { select: { id: true, codePrefix: true, nameAr: true } },
        },
      })
    : await prisma.product.findUnique({
        where: { id: productId },
        include: { category: true },
      });

  if (!product) {
    notFound();
  }

  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex items-center gap-2.5">
        <Link
          href="/admin/products"
          className="p-1.5 rounded-md bg-white border border-[#EAE4DC] text-slate-600 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] transition-colors"
          title="العودة للمنتجات"
        >
          <ArrowRight className="w-4 h-4" />
        </Link>
        <div>
          <h2 className="text-base font-bold text-[#1C1917]">{product.nameAr}</h2>
          <p className="text-xs font-mono text-slate-500 tabular-nums">#{product.matCode}</p>
        </div>
      </div>

      {canUploadImages && (
        <div className="bg-white p-4 rounded-md border border-[#EAE4DC]">
          <h3 className="text-xs font-bold text-[#1C1917] mb-3 pb-2 border-b border-[#EAE4DC]">
            صور المنتج
          </h3>
          <ProductImageUpload
            productId={product.id}
            matCode={product.matCode}
            currentImageUrl={product.mainImageUrl}
          />
        </div>
      )}

      <div className="bg-white p-4 rounded-md border border-[#EAE4DC]">
        <EditProductClient product={product} userRole={userRole} />
      </div>
    </div>
  );
}
