import { CURRENCY_SYMBOL } from "@/lib/constants";
import prisma from "@/lib/db";
import { requireAdminPageAccess } from "@/lib/auth-guard";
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
  await requireAdminPageAccess(["ADMIN", "ACCOUNTANT"]);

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
  const resolvedName = order.shippingName || order.user?.fullName || "زبون";
  const resolvedPhone = order.shippingPhone || order.user?.phone || null;
  const resolvedCity = order.shippingCity || order.address?.city || null;
  const resolvedArea = order.address?.area || null;
  const resolvedFullAddress =
    order.shippingAddress || order.address?.fullAddress || null;
  const isGuestOrder = !order.userId;

  return (
    <div className="max-w-5xl space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Link
            href="/admin/orders"
            className="p-1.5 rounded-md bg-white border border-[#EAE4DC] text-slate-600 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] transition-colors"
            title="العودة للطلبات"
          >
            <ArrowRight className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-[#1C1917] tabular-nums">
                طلب #{order.id}
              </h2>
              {isGuestOrder && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-[4px] bg-[#FAF7F2] border border-[#EAE4DC] text-[#5C4033]">
                  طلب ضيف
                </span>
              )}
            </div>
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
              customerName: resolvedName,
              customerPhone: resolvedPhone,
              city: resolvedCity,
              area: resolvedArea,
              fullAddress: resolvedFullAddress,
              total,
            }}
          />
          <OrderStatusSelect orderId={order.id} initialStatus={order.status} />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="bg-white p-4 rounded-md border border-[#EAE4DC]">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide pb-2 mb-3 border-b border-[#EAE4DC]">
            بيانات الزبون
          </h3>
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 text-xs">الاسم الكامل</span>
              <span className="font-semibold text-[#1C1917]">
                {resolvedName}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 text-xs">رقم الهاتف</span>
              <span className="font-mono text-xs font-semibold text-[#1C1917] tabular-nums" dir="ltr">
                {resolvedPhone || "—"}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-md border border-[#EAE4DC]">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide pb-2 mb-3 border-b border-[#EAE4DC]">
            عنوان التوصيل
          </h3>
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 text-xs">المدينة / المنطقة</span>
              <span className="font-semibold text-[#1C1917]">
                {[resolvedCity, resolvedArea].filter(Boolean).join(" - ") || "—"}
              </span>
            </div>
            <div className="text-xs text-slate-700 bg-[#FAF7F2] border border-[#EAE4DC] rounded-md p-2.5 leading-relaxed">
              {resolvedFullAddress || "—"}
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

      <div className="bg-white rounded-md border border-[#EAE4DC] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#EAE4DC] bg-[#FAF7F2]">
          <h3 className="text-xs font-bold text-[#1C1917] tabular-nums">
            الأصناف المطلوبة ({order.items.length})
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead className="bg-white text-slate-500 text-xs border-b border-[#EAE4DC]">
              <tr>
                <th className="px-4 py-2.5 font-semibold">الصنف</th>
                <th className="px-4 py-2.5 font-semibold">كود المادة</th>
                <th className="px-4 py-2.5 font-semibold">سعر القطعة</th>
                <th className="px-4 py-2.5 font-semibold">الكمية</th>
                <th className="px-4 py-2.5 font-semibold text-left">الإجمالي</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE4DC] text-sm">
              {order.items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-2.5 font-semibold text-[#1C1917] text-[13px]">
                    {item.product?.nameAr || "منتج غير معروف"}
                  </td>
                  <td className="px-4 py-2.5 text-slate-600 font-mono text-xs tabular-nums">
                    {item.product?.matCode || "—"}
                  </td>
                  <td className="px-4 py-2.5 text-slate-700 tabular-nums" dir="ltr">
                    {CURRENCY_SYMBOL}
                    {(item.unitPriceAtOrder ?? 0).toFixed(2)}
                  </td>
                  <td className="px-4 py-2.5 font-semibold text-[#1C1917] tabular-nums">
                    {item.quantity}
                  </td>
                  <td className="px-4 py-2.5 font-bold text-[#1C1917] text-left tabular-nums" dir="ltr">
                    {CURRENCY_SYMBOL}
                    {((item.unitPriceAtOrder ?? 0) * item.quantity).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="p-4 bg-[#FAF7F2] border-t border-[#EAE4DC] space-y-1.5 text-xs max-w-xs mr-auto">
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
          <div className="flex items-center justify-between pt-2 border-t border-[#EAE4DC] text-sm font-extrabold text-[#1C1917]">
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
