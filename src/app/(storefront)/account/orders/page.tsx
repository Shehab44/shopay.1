import prisma from "@/lib/db";
import { Package, Search, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import { requireCustomerPage } from "@/lib/customer-auth";
import { formatOrderDateLB, getOrderStatusMeta } from "@/lib/order-status";

export const dynamic = "force-dynamic";

export default async function AccountOrdersPage() {
  const customer = await requireCustomerPage();

  const orders = await prisma.order.findMany({
    where: { userId: customer.id },
    orderBy: { createdAt: "desc" },
    include: {
      items: {
        include: {
          product: {
            select: { nameAr: true, mainImageUrl: true },
          },
        },
      },
    },
  });

  return (
    <div className="rounded-2xl bg-white border border-stone-200/80 shadow-[0_2px_12px_rgba(28,25,23,0.03)] overflow-hidden min-h-[460px]">
      <div className="p-5 sm:p-6 border-b border-stone-100 flex items-center justify-between">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-[#1C1917]">
            سجل الطلبات
          </h2>
          <p className="text-xs text-[#57534E] mt-0.5 tabular-nums">
            إجمالي الطلبات المسجّلة: {orders.length}
          </p>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="p-12 text-center text-[#57534E] flex flex-col items-center justify-center">
          <div className="w-16 h-16 rounded-2xl bg-[#FAF6F2] border border-stone-200/80 flex items-center justify-center mb-4 text-[#B87333]">
            <Package className="w-8 h-8" />
          </div>
          <p className="text-base font-extrabold text-[#1C1917] mb-1">
            ليس لديك أي طلبات سابقة
          </p>
          <p className="text-xs sm:text-sm mb-6">
            عندما تقوم بإنشاء طلب، سيظهر هنا لتتمكن من متابعة تفاصيله وحالة التوصيل.
          </p>
          <Link href="/" className="alnoor-btn-primary px-6 py-3 text-sm">
            <Search className="w-4 h-4" />
            <span>تصفح المنتجات</span>
          </Link>
        </div>
      ) : (
        <div className="divide-y divide-stone-100">
          {orders.map((order) => {
            const statusMeta = getOrderStatusMeta(order.status);
            return (
              <div
                key={order.id}
                className="p-4 sm:p-6 hover:bg-[#FAF6F2]/40 transition-colors"
              >
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between mb-4">
                  <div>
                    <div className="font-extrabold text-[#1C1917] text-lg mb-1 tabular-nums">
                      طلب #{order.id}
                    </div>
                    <div className="text-xs sm:text-sm text-[#57534E]">
                      {formatOrderDateLB(order.createdAt, true)}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold ${statusMeta.badgeClass}`}
                    >
                      {statusMeta.label}
                    </span>
                    <div
                      className="font-extrabold text-[#5C4033] text-lg tabular-nums"
                      dir="ltr"
                    >
                      {CURRENCY_SYMBOL}
                      {(order.total ?? 0).toFixed(2)}
                    </div>
                    <Link
                      href={`/account/orders/${order.id}`}
                      className="alnoor-btn-secondary px-3.5 py-1.5 text-xs"
                    >
                      <span>التفاصيل</span>
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>

                <div className="bg-[#FAF6F2] border border-stone-200/70 rounded-xl p-4">
                  <div className="text-xs sm:text-sm font-bold text-[#1C1917] mb-2.5">
                    محتويات الطلب ({order.items.length} عناصر)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {order.items.map((item) => (
                      <div
                        key={item.id}
                        className="bg-white border border-stone-200/80 rounded-lg px-3 py-1.5 text-xs flex items-center gap-2"
                      >
                        <span className="font-bold text-[#1C1917] truncate max-w-[180px]">
                          {item.product?.nameAr || "منتج"}
                        </span>
                        <span className="text-[#B87333] font-extrabold tabular-nums">
                          ×{item.quantity}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
