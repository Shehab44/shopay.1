import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/db";
import { requireRoles } from "@/lib/auth-guard";

const ALLOWED_STATUSES = [
  "pending",
  "processing",
  "shipped",
  "completed",
  "cancelled",
] as const;

type AllowedStatus = (typeof ALLOWED_STATUSES)[number];

class OrderStatusTransitionError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "OrderStatusTransitionError";
    this.status = status;
  }
}

function isAllowedStatus(value: unknown): value is AllowedStatus {
  return (
    typeof value === "string" &&
    (ALLOWED_STATUSES as readonly string[]).includes(value)
  );
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await requireRoles(["ADMIN", "ACCOUNTANT"]);
    if (authResult instanceof NextResponse) return authResult;

    const { id } = await params;
    const body: { status?: unknown } = await request.json().catch(() => ({}));
    const nextStatus = body.status;

    if (!isAllowedStatus(nextStatus)) {
      return NextResponse.json(
        { success: false, error: "حالة الطلب غير صالحة" },
        { status: 400 }
      );
    }

    const orderId = parseInt(id, 10);
    if (isNaN(orderId) || orderId <= 0) {
      return NextResponse.json(
        { success: false, error: "رقم الطلب غير صالح" },
        { status: 400 }
      );
    }

    const { updatedOrder, affectedMatCodes, stockAdjusted } =
      await prisma.$transaction(async (tx) => {
        const existingOrder = await tx.order.findUnique({
          where: { id: orderId },
          select: {
            id: true,
            status: true,
            items: {
              select: {
                productId: true,
                quantity: true,
                product: {
                  select: {
                    id: true,
                    matCode: true,
                    nameAr: true,
                  },
                },
              },
            },
          },
        });

        if (!existingOrder) {
          throw new OrderStatusTransitionError("الطلب غير موجود", 404);
        }

        const previousStatus = existingOrder.status;

        // Idempotent no-op if status is unchanged
        if (previousStatus === nextStatus) {
          const currentOrder = await tx.order.findUnique({
            where: { id: orderId },
          });
          return {
            updatedOrder: currentOrder,
            affectedMatCodes: [] as string[],
            stockAdjusted: false,
          };
        }

        // Atomic optimistic status lock FIRST to prevent Double Restock / Double Deduct races
        const lockResult = await tx.order.updateMany({
          where: {
            id: orderId,
            status: previousStatus,
          },
          data: {
            status: nextStatus,
          },
        });

        if (lockResult.count !== 1) {
          throw new OrderStatusTransitionError(
            "تم تعديل حالة الطلب مسبقاً، يرجى تحديث الصفحة",
            409
          );
        }

        // Aggregate positive quantities per productId in deterministic ascending order (prevents deadlocks)
        const quantityByProduct = new Map<number, number>();
        const matCodes = new Set<string>();
        for (const item of existingOrder.items) {
          if (item.product?.matCode) {
            matCodes.add(item.product.matCode);
          }
          if (item.productId !== null && item.quantity > 0) {
            quantityByProduct.set(
              item.productId,
              (quantityByProduct.get(item.productId) || 0) + item.quantity
            );
          }
        }

        const sortedQuantityEntries = Array.from(quantityByProduct.entries()).sort(
          (a, b) => a[0] - b[0]
        );

        let didAdjustStock = false;

        // Case 1: Active -> Cancelled => Restore reserved/deducted stock atomically
        if (previousStatus !== "cancelled" && nextStatus === "cancelled") {
          for (const [productId, qty] of sortedQuantityEntries) {
            await tx.product.updateMany({
              where: { id: productId },
              data: { stockQuantity: { increment: qty } },
            });
          }
          didAdjustStock = sortedQuantityEntries.length > 0;
        }

        // Case 2: Cancelled -> Active => Verify sufficient stock (409 on shortage), then re-deduct
        if (previousStatus === "cancelled" && nextStatus !== "cancelled") {
          const productIds = sortedQuantityEntries.map(([pid]) => pid);
          const freshProducts = await tx.product.findMany({
            where: { id: { in: productIds } },
            select: {
              id: true,
              nameAr: true,
              matCode: true,
              stockQuantity: true,
              allowOutOfStockOrder: true,
            },
          });

          const productMap = new Map(freshProducts.map((p) => [p.id, p]));

          // Pre-check availability across all items before mutating any row
          for (const [productId, qty] of sortedQuantityEntries) {
            const product = productMap.get(productId);
            if (!product) {
              throw new OrderStatusTransitionError(
                "لا يمكن إعادة تفعيل الطلب لأن أحد الأصناف لم يعد موجوداً في النظام.",
                409
              );
            }

            if (!product.allowOutOfStockOrder && product.stockQuantity < qty) {
              throw new OrderStatusTransitionError(
                `لا يمكن إعادة تفعيل الطلب لعدم توفر كمية كافية في المخزون للصنف "${product.nameAr}" (المطلوب: ${qty}، المتوفر: ${product.stockQuantity}).`,
                409
              );
            }
          }

          // Atomic decrement in ascending productId order (prevents race condition, deadlocks & negative stock)
          for (const [productId, qty] of sortedQuantityEntries) {
            const product = productMap.get(productId)!;

            if (product.allowOutOfStockOrder) {
              const safeDec = Math.min(Math.max(0, product.stockQuantity), qty);
              if (safeDec > 0) {
                const decRes = await tx.product.updateMany({
                  where: { id: productId, stockQuantity: { gte: safeDec } },
                  data: { stockQuantity: { decrement: safeDec } },
                });
                if (decRes.count === 0) {
                  await tx.product.updateMany({
                    where: { id: productId, stockQuantity: { gt: 0, lte: qty } },
                    data: { stockQuantity: 0 },
                  });
                }
              }
            } else {
              const result = await tx.product.updateMany({
                where: {
                  id: productId,
                  stockQuantity: { gte: qty },
                },
                data: {
                  stockQuantity: { decrement: qty },
                },
              });

              if (result.count !== 1) {
                throw new OrderStatusTransitionError(
                  `تعذّر إعادة تفعيل الطلب لتغيّر توفر المخزون للصنف "${product.nameAr}" أثناء المعالجة.`,
                  409
                );
              }
            }
          }
          didAdjustStock = sortedQuantityEntries.length > 0;
        }

        const updated = await tx.order.findUnique({
          where: { id: orderId },
        });

        return {
          updatedOrder: updated,
          affectedMatCodes: Array.from(matCodes),
          stockAdjusted: didAdjustStock,
        };
      });

    // Revalidate admin & storefront caches after status/stock update
    revalidatePath("/admin");
    revalidatePath("/admin/orders");
    revalidatePath(`/admin/orders/${orderId}`);
    if (stockAdjusted) {
      revalidatePath("/");
      revalidatePath("/category/all");
      revalidatePath("/admin/products");
      for (const matCode of affectedMatCodes) {
        revalidatePath(`/product/${matCode}`);
      }
    }

    return NextResponse.json({
      success: true,
      order: updatedOrder,
      stockAdjusted,
    });
  } catch (error: unknown) {
    if (error instanceof OrderStatusTransitionError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.status }
      );
    }

    console.error("Update order status error:", error);
    return NextResponse.json(
      { success: false, error: "حدث خطأ أثناء تحديث حالة الطلب" },
      { status: 500 }
    );
  }
}
