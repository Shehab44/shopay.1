/* eslint-disable @typescript-eslint/no-explicit-any */
import { notFound } from "next/navigation";
import prisma from "@/lib/db";
import ProductClient from "@/components/product/ProductClient";

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const numId = parseInt(id, 10);
  
  const product = await prisma.product.findFirst({
    where: {
      OR: [
        { matCode: id },
        ...(!isNaN(numId) ? [{ id: numId }] : []),
      ]
    },
    include: {
      category: true,
      _count: { select: { images: true } },
    }
  });

  if (!product || !product.isActive || product.price <= 0) {
    notFound();
  }

  const hasImage =
    Boolean(product.mainImageUrl && product.mainImageUrl.trim() !== "") ||
    product._count.images > 0;

  // Keep pictured + priced out-of-stock items visible with "نفد من المخزون" and WhatsApp CTA
  if (product.stockQuantity <= 0 && !product.allowOutOfStockOrder && !hasImage) {
    notFound();
  }

  return <ProductClient product={product as any} />;
}
