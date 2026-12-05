import { CURRENCY_SYMBOL } from "@/lib/constants";
import prisma from "@/lib/db";
import { notFound } from "next/navigation";
import OrderStatusSelect from "@/components/admin/OrderStatusSelect";
import OrderQuickActions from "@/components/admin/OrderQuickActions";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const orderId = parseInt(id, 10);

  if (isNaN(orderId)) return notFound();

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      user: true,
      address: true,
      items: {
        include: {
          product: true,
        },
      },
    },
  });

  if (!order) return notFound();

  const subtotal = order.subtotal ?? order.total ?? 0;
  const shippingFee = order.shippingFee ?? 0;
  const total = order.total ?? subtotal + shippingFee;

  return (
    <div className="max-w-5xl space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Link
            href="/admin/orders"
            className="p-1.5 rounded-md bg-white border border-[#E2E8F0] text-slate-600 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] transition-colors"
            title="العودة للطلبات"
          >
            <ArrowRight className="w-4 h-4" />
          </Link>
          <div>
            <h2 className="text-base font-bold text-[#0F172A] tabular-nums">
              طلب #{order.id}
            </h2>
            <p className="text-xs text-slate-500 tabular-nums">
              {new Date(order.createdAt).toLocaleString("ar-LB", {
                year: "numeric",
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <OrderQuickActions
            order={{
              orderId: order.id,
              customerName: order.user?.fullName || "زبون",
              customerPhone: order.user?.phone || null,
              city: order.address?.city || null,
              area: order.address?.area || null,
              fullAddress: order.address?.fullAddress || null,
              total,
            }}
          />
          <OrderStatusSelect orderId={order.id} initialStatus={order.status} />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="bg-white p-4 rounded-md border border-[#E2E8F0]">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide pb-2 mb-3 border-b border-[#E2E8F0]">
            بيانات الزبون
          </h3>
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 text-xs">الاسم الكامل</span>
              <span className="font-semibold text-[#0F172A]">
                {order.user?.fullName || "—"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 text-xs">رقم الهاتف</span>
              <span className="font-mono text-xs font-semibold text-[#0F172A] tabular-nums" dir="ltr">
                {order.user?.phone || "—"}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-md border border-[#E2E8F0]">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide pb-2 mb-3 border-b border-[#E2E8F0]">
            عنوان التوصيل
          </h3>
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 text-xs">المدينة / المنطقة</span>
              <span className="font-semibold text-[#0F172A]">
                {[order.address?.city, order.address?.area].filter(Boolean).join(" - ") || "—"}
              </span>
            </div>
            <div className="text-xs text-slate-700 bg-[#F8FAFC] border border-[#E2E8F0] rounded-md p-2.5 leading-relaxed">
              {order.address?.fullAddress || "—"}
            </div>
          </div>
        </div>
      </div>

      {order.notes && (
        <div className="bg-amber-50 border border-amber-200 rounded-md px-4 py-2.5 text-xs text-amber-950">
          <span className="font-bold">ملاحظات الزبون: </span>
          <span>{order.notes}</span>
        </div>
      )}

      <div className="bg-white rounded-md border border-[#E2E8F0] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC]">
          <h3 className="text-xs font-bold text-[#0F172A] tabular-nums">
            الأصناف المطلوبة ({order.items.length})
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead className="bg-white text-slate-500 text-xs border-b border-[#E2E8F0]">
              <tr>
                <th className="px-4 py-2.5 font-semibold">الصنف</th>
                <th className="px-4 py-2.5 font-semibold">كود المادة</th>
                <th className="px-4 py-2.5 font-semibold">سعر القطعة</th>
                <th className="px-4 py-2.5 font-semibold">الكمية</th>
                <th className="px-4 py-2.5 font-semibold text-left">الإجمالي</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {order.items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-2.5 font-semibold text-[#0F172A] text-[13px]">
                    {item.product?.nameAr || "منتج غير معروف"}
                  </td>
                  <td className="px-4 py-2.5 text-slate-600 font-mono text-xs tabular-nums">
                    {item.product?.matCode || "—"}
                  </td>
                  <td className="px-4 py-2.5 text-slate-700 tabular-nums" dir="ltr">
                    {CURRENCY_SYMBOL}
                    {(item.unitPriceAtOrder ?? 0).toFixed(2)}
                  </td>
                  <td className="px-4 py-2.5 font-semibold text-[#0F172A] tabular-nums">
                    {item.quantity}
                  </td>
                  <td className="px-4 py-2.5 font-bold text-[#0F172A] text-left tabular-nums" dir="ltr">
                    {CURRENCY_SYMBOL}
                    {((item.unitPriceAtOrder ?? 0) * item.quantity).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="p-4 bg-[#F8FAFC] border-t border-[#E2E8F0] space-y-1.5 text-xs max-w-xs mr-auto">
          <div className="flex items-center justify-between text-slate-600">
            <span>المجموع الفرعي</span>
            <span className="font-semibold tabular-nums" dir="ltr">
              {CURRENCY_SYMBOL}
              {subtotal.toFixed(2)}
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-600">
            <span>رسوم التوصيل</span>
            <span className="font-semibold tabular-nums" dir="ltr">
              {shippingFee === 0 ? "مجاني" : `${CURRENCY_SYMBOL}${shippingFee.toFixed(2)}`}
            </span>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-[#E2E8F0] text-sm font-extrabold text-[#0F172A]">
            <span>الإجمالي النهائي</span>
            <span className="text-[var(--brand-primary)] tabular-nums" dir="ltr">
              {CURRENCY_SYMBOL}
              {total.toFixed(2)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
