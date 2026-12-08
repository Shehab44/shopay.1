import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  MapPin,
  Package,
  CreditCard,
  Clock,
  CheckCircle2,
  XCircle,
  Truck,
} from "lucide-react";
import prisma from "@/lib/db";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import { requireCustomerPage } from "@/lib/customer-auth";
import {
  formatOrderDateLB,
  getOrderStatusMeta,
  type OrderStatusTone,
} from "@/lib/order-status";

export const dynamic = "force-dynamic";

function renderStatusIcon(tone: OrderStatusTone) {
  switch (tone) {
    case "success":
      return <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />;
    case "danger":
      return <XCircle className="w-5 h-5 text-red-600 shrink-0" />;
    case "copper":
      return <Truck className="w-5 h-5 text-[#B87333] shrink-0" />;
    default:
      return <Clock className="w-5 h-5 text-[#5C4033] shrink-0" />;
  }
}

export default async function CustomerOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const customer = await requireCustomerPage();
  const { id } = await params;
  const orderId = parseInt(id, 10);

  if (isNaN(orderId) || orderId <= 0) {
    notFound();
  }

  // Strict Anti-IDOR Ownership Lock: order MUST belong to the authenticated customer
  const order = await prisma.order.findFirst({
    where: {
      id: orderId,
      userId: customer.id,
    },
    include: {
      address: {
        select: {
          label: true,
          city: true,
          area: true,
          fullAddress: true,
        },
      },
      items: {
        include: {
          product: {
            select: {
              id: true,
              nameAr: true,
              matCode: true,
              mainImageUrl: true,
            },
          },
        },
      },
    },
  });

  if (!order) {
    notFound();
  }

  const statusMeta = getOrderStatusMeta(order.status);
  const subtotal = order.subtotal ?? order.total ?? 0;
  const shippingFee = order.shippingFee ?? 0;
  const total = order.total ?? subtotal + shippingFee;
  const paymentLabel =
    !order.paymentMethod || order.paymentMethod === "cod"
      ? "الدفع عند الاستلام (COD)"
      : order.paymentMethod;

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/account/orders"
            className="w-9 h-9 rounded-xl bg-white border border-stone-200/80 hover:border-[#B87333] text-[#5C4033] flex items-center justify-center transition-colors shrink-0"
            aria-label="العودة إلى سجل الطلبات"
          >
            <ArrowRight className="w-4 h-4" />
          </Link>
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#1C1917] tabular-nums">
              تفاصيل الطلب #{order.id}
            </h2>
            <p className="text-xs text-[#57534E] mt-0.5">
              تاريخ الطلب: {formatOrderDateLB(order.createdAt, true)}
            </p>
          </div>
        </div>

        <span
          className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold self-start sm:self-center ${statusMeta.badgeClass}`}
        >
          {statusMeta.label}
        </span>
      </div>

      {/* Status Explanation Card */}
      <div className="rounded-2xl bg-[#FAF6F2] border border-stone-200/80 p-4 sm:p-5 flex items-start gap-3">
        {renderStatusIcon(statusMeta.tone)}
        <div>
          <div className="font-extrabold text-sm text-[#1C1917]">
            {statusMeta.label}
          </div>
          <p className="text-xs sm:text-sm text-[#57534E] mt-1 leading-relaxed">
            {statusMeta.description}
          </p>
        </div>
      </div>

      {/* Delivery & Payment Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white border border-stone-200/80 p-5 shadow-[0_2px_10px_rgba(28,25,23,0.03)]">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#5C4033] mb-3 pb-2 border-b border-stone-100">
            <MapPin className="w-4 h-4 text-[#B87333]" />
            <span>عنوان التوصيل</span>
          </div>
          {order.address ? (
            <div className="space-y-1.5 text-sm">
              {order.address.label && (
                <div className="text-xs font-bold text-[#B87333]">
                  {order.address.label}
                </div>
              )}
              <div className="font-bold text-[#1C1917]">
                {[order.address.city, order.address.area]
                  .filter(Boolean)
                  .join(" — ") || "—"}
              </div>
              <div className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
                {order.address.fullAddress || "—"}
              </div>
            </div>
          ) : (
            <div className="text-xs text-[#57534E]">
              تم حفظ عنوان التوصيل لدى فريق الشحن.
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-white border border-stone-200/80 p-5 shadow-[0_2px_10px_rgba(28,25,23,0.03)]">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#5C4033] mb-3 pb-2 border-b border-stone-100">
            <CreditCard className="w-4 h-4 text-[#B87333]" />
            <span>معلومات الدفع والتواصل</span>
          </div>
          <div className="space-y-2 text-xs sm:text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#57534E]">طريقة الدفع</span>
              <span className="font-bold text-[#1C1917]">{paymentLabel}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#57534E]">الاسم</span>
              <span className="font-bold text-[#1C1917]">
                {customer.fullName}
              </span>
            </div>
            {customer.phone && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#57534E]">الهاتف</span>
                <span
                  className="font-mono font-bold text-[#1C1917] tabular-nums"
                  dir="ltr"
                >
                  {customer.phone}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {order.notes && (
        <div className="rounded-2xl bg-amber-50/80 border border-amber-200 px-5 py-3.5 text-xs sm:text-sm text-amber-950">
          <span className="font-extrabold">ملاحظاتك للطلب: </span>
          <span>{order.notes}</span>
        </div>
      )}

      {/* Items & Totals Card */}
      <div className="rounded-2xl bg-white border border-stone-200/80 shadow-[0_2px_12px_rgba(28,25,23,0.03)] overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-100 bg-[#FAF6F2]">
          <h3 className="text-sm font-extrabold text-[#1C1917] tabular-nums">
            الأصناف المطلوبة ({order.items.length})
          </h3>
        </div>

        <div className="divide-y divide-stone-100">
          {order.items.map((item) => {
            const productHref = item.product?.matCode
              ? `/product/${item.product.matCode}`
              : null;

            return (
              <div
                key={item.id}
                className="p-4 sm:p-5 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-14 h-14 aspect-square rounded-xl bg-[#F7F3EF] border border-stone-200/70 shrink-0 overflow-hidden flex items-center justify-center p-1.5">
                    {item.product?.mainImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.product.mainImageUrl}
                        alt={item.product.nameAr}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <Package className="w-5 h-5 text-stone-300" />
                    )}
                  </div>

                  <div className="min-w-0">
                    {productHref ? (
                      <Link
                        href={productHref}
                        className="font-bold text-sm text-[#1C1917] hover:text-[#5C4033] transition-colors line-clamp-2"
                      >
                        {item.product?.nameAr || "منتج"}
                      </Link>
                    ) : (
                      <div className="font-bold text-sm text-[#1C1917] line-clamp-2">
                        {item.product?.nameAr || "منتج"}
                      </div>
                    )}
                    <div className="text-xs text-[#57534E] mt-1 tabular-nums flex flex-wrap items-center gap-2">
                      <span>
                        الكمية: {item.quantity} ×{" "}
                        {item.unitPriceAtOrder.toFixed(2)} {CURRENCY_SYMBOL}
                      </span>
                      {item.product?.matCode && (
                        <span className="font-mono text-[11px] text-stone-400">
                          #{item.product.matCode}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div
                  className="font-extrabold text-[#5C4033] text-sm sm:text-base shrink-0 tabular-nums"
                  dir="ltr"
                >
                  {CURRENCY_SYMBOL}
                  {(item.unitPriceAtOrder * item.quantity).toFixed(2)}
                </div>
              </div>
            );
          })}
        </div>

        <div className="p-5 bg-[#FAF6F2] border-t border-stone-200/80 space-y-2 text-sm">
          <div className="flex items-center justify-between text-[#57534E]">
            <span>المجموع الفرعي</span>
            <span className="font-bold text-[#1C1917] tabular-nums" dir="ltr">
              {CURRENCY_SYMBOL}
              {subtotal.toFixed(2)}
            </span>
          </div>
          <div className="flex items-center justify-between text-[#57534E]">
            <span>رسوم التوصيل</span>
            <span className="font-bold text-[#5C4033] tabular-nums" dir="ltr">
              {shippingFee === 0
                ? "مجاني"
                : `${CURRENCY_SYMBOL}${shippingFee.toFixed(2)}`}
            </span>
          </div>
          <div className="flex items-center justify-between pt-3 border-t border-stone-200/80 text-base sm:text-lg font-extrabold text-[#1C1917]">
            <span>الإجمالي النهائي</span>
            <span className="text-[#5C4033] tabular-nums" dir="ltr">
              {CURRENCY_SYMBOL}
              {total.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      <div className="text-center pt-1">
        <Link
          href="/contact"
          className="text-xs font-bold text-[#B87333] hover:text-[#5C4033] hover:underline transition-colors"
        >
          هل لديك استفسار حول هذا الطلب؟ تواصل مع فريق خدمة العملاء
        </Link>
      </div>
    </div>
  );
}
