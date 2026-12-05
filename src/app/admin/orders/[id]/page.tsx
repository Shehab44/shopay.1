import { CURRENCY_SYMBOL } from "@/lib/constants";
import prisma from "@/lib/db";
import { notFound } from "next/navigation";
import OrderStatusSelect from "@/components/admin/OrderStatusSelect";
import OrderQuickActions from "@/components/admin/OrderQuickActions";
import Link from "next/link";
import { ArrowRight, MapPin, User, Package, FileText } from "lucide-react";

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
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/orders"
            className="p-2 rounded-lg bg-white border border-gray-200 text-gray-600 hover:border-shopay-purple hover:text-shopay-purple transition-colors"
            title="العودة لقائمة الطلبات"
          >
            <ArrowRight className="w-4 h-4" />
          </Link>
          <div>
            <h2 className="text-xl font-bold text-shopay-black">تفاصيل الطلب #{order.id}</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              {new Date(order.createdAt).toLocaleString("ar-LB", {
                year: "numeric",
                month: "long",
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

      {/* Customer & Delivery Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white p-5 rounded-xl border border-gray-200/80 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <h3 className="text-sm font-bold text-shopay-black mb-4 flex items-center gap-2 pb-2.5 border-b border-gray-100">
            <User className="w-4 h-4 text-shopay-purple" />
            <span>بيانات الزبون</span>
          </h3>
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-gray-500 text-xs">الاسم الكامل</span>
              <span className="font-semibold text-shopay-black">
                {order.user?.fullName || "—"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-500 text-xs">رقم الهاتف</span>
              <span className="font-semibold font-mono text-shopay-black" dir="ltr">
                {order.user?.phone || "—"}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200/80 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <h3 className="text-sm font-bold text-shopay-black mb-4 flex items-center gap-2 pb-2.5 border-b border-gray-100">
            <MapPin className="w-4 h-4 text-shopay-purple" />
            <span>عنوان التوصيل</span>
          </h3>
          <div className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-gray-500 text-xs">المدينة / المنطقة</span>
              <span className="font-semibold text-shopay-black">
                {[order.address?.city, order.address?.area].filter(Boolean).join(" - ") || "—"}
              </span>
            </div>
            <div>
              <span className="text-gray-500 text-xs block mb-1">العنوان التفصيلي</span>
              <p className="font-medium text-shopay-black leading-relaxed bg-gray-50 rounded-lg p-2.5 text-xs">
                {order.address?.fullAddress || "—"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {order.notes && (
        <div className="bg-amber-50/70 border border-amber-200/80 rounded-xl p-4 flex items-start gap-2.5">
          <FileText className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-950">
            <span className="font-bold">ملاحظات الزبون: </span>
            <span>{order.notes}</span>
          </div>
        </div>
      )}

      {/* Items Card */}
      <div className="bg-white rounded-xl border border-gray-200/80 shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-shopay-black flex items-center gap-2">
            <Package className="w-4 h-4 text-shopay-purple" />
            <span>الأصناف المطلوبة ({order.items.length})</span>
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead className="bg-gray-50/80 text-gray-500 text-xs border-b border-gray-100">
              <tr>
                <th className="px-5 py-3 font-semibold">المنتج</th>
                <th className="px-5 py-3 font-semibold">الكود</th>
                <th className="px-5 py-3 font-semibold">سعر القطعة</th>
                <th className="px-5 py-3 font-semibold">الكمية</th>
                <th className="px-5 py-3 font-semibold text-left">الإجمالي</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {order.items.map((item) => (
                <tr key={item.id}>
                  <td className="px-5 py-3.5 font-semibold text-shopay-black">
                    {item.product?.nameAr || "منتج غير معروف"}
                  </td>
                  <td className="px-5 py-3.5 text-gray-500 font-mono text-xs">
                    {item.product?.matCode || "—"}
                  </td>
                  <td className="px-5 py-3.5 text-gray-700" dir="ltr">
                    {CURRENCY_SYMBOL}
                    {(item.unitPriceAtOrder ?? 0).toFixed(2)}
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-shopay-black">
                    {item.quantity}
                  </td>
                  <td className="px-5 py-3.5 font-bold text-shopay-black text-left" dir="ltr">
                    {CURRENCY_SYMBOL}
                    {((item.unitPriceAtOrder ?? 0) * item.quantity).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="p-5 bg-gray-50/60 border-t border-gray-100 space-y-2 text-sm max-w-xs mr-auto">
          <div className="flex items-center justify-between text-gray-600">
            <span>المجموع الفرعي</span>
            <span className="font-semibold" dir="ltr">
              {CURRENCY_SYMBOL}
              {subtotal.toFixed(2)}
            </span>
          </div>
          <div className="flex items-center justify-between text-gray-600">
            <span>رسوم التوصيل</span>
            <span className="font-semibold" dir="ltr">
              {shippingFee === 0 ? "مجاني" : `${CURRENCY_SYMBOL}${shippingFee.toFixed(2)}`}
            </span>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-gray-200 text-base font-black text-shopay-black">
            <span>الإجمالي النهائي</span>
            <span className="text-shopay-purple" dir="ltr">
              {CURRENCY_SYMBOL}
              {total.toFixed(2)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
