import Link from "next/link";
import { redirect } from "next/navigation";
import prisma from "@/lib/db";
import { getCurrentStaffUser } from "@/lib/auth-guard";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import { ArrowUpLeft } from "lucide-react";

export const dynamic = "force-dynamic";

const ORDER_STATUS_META: Record<string, { label: string; className: string }> = {
  pending: { label: "جديد", className: "bg-amber-50 text-amber-800 border-amber-200" },
  processing: { label: "قيد التجهيز", className: "bg-slate-100 text-slate-800 border-[#E2E8F0]" },
  shipped: { label: "مع التوصيل", className: "bg-sky-50 text-sky-800 border-sky-200" },
  completed: { label: "مكتمل", className: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  cancelled: { label: "ملغي", className: "bg-red-50 text-red-700 border-red-200" },
};

export default async function AdminDashboard() {
  const currentUser = await getCurrentStaffUser();

  if (currentUser?.role === "PHOTOGRAPHER") {
    redirect("/admin/products");
  }

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [
    todaySalesAgg,
    pendingOrdersCount,
    publishedProductsCount,
    unreadMessagesCount,
    followUpOrders,
  ] = await Promise.all([
    prisma.order.aggregate({
      where: {
        createdAt: { gte: startOfToday },
        status: { not: "cancelled" },
      },
      _sum: { total: true },
      _count: { id: true },
    }),
    prisma.order.count({
      where: { status: "pending" },
    }),
    prisma.product.count({
      where: {
        isActive: true,
        price: { gt: 0 },
        OR: [
          {
            AND: [
              { mainImageUrl: { not: null } },
              { NOT: { mainImageUrl: "" } },
            ],
          },
          { images: { some: {} } },
        ],
      },
    }),
    prisma.contactMessage.count({
      where: { isRead: false },
    }),
    prisma.order.findMany({
      where: {
        status: { in: ["pending", "processing", "shipped"] },
      },
      take: 5,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { fullName: true, phone: true } },
        address: { select: { city: true } },
      },
    }),
  ]);

  const todaySalesTotal = todaySalesAgg._sum.total ?? 0;
  const todayOrdersCount = todaySalesAgg._count.id ?? 0;

  return (
    <div className="space-y-5">
      {/* 4 Flat High-Density KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="bg-white rounded-md border border-[#E2E8F0] p-4">
          <div className="text-xs font-semibold text-slate-500">مبيعات اليوم</div>
          <div
            className="text-2xl font-extrabold text-[#0F172A] mt-1.5 tabular-nums tracking-tight"
            dir="ltr"
          >
            {CURRENCY_SYMBOL}
            {todaySalesTotal.toFixed(2)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
            {todayOrdersCount === 0 ? "لا طلبات اليوم" : `${todayOrdersCount} طلب اليوم`}
          </div>
        </div>

        <Link
          href="/admin/orders?status=pending"
          className="bg-white rounded-md border border-[#E2E8F0] p-4 hover:border-[var(--brand-primary)] transition-colors block"
        >
          <div className="text-xs font-semibold text-slate-500">طلبات جديدة بانتظار التأكيد</div>
          <div className="text-2xl font-extrabold text-[#0F172A] mt-1.5 tabular-nums">
            {pendingOrdersCount.toLocaleString("en-US")}
          </div>
          <div className="text-[11px] text-[var(--brand-primary)] font-semibold mt-1">
            فتح الطلبات الجديدة
          </div>
        </Link>

        <Link
          href="/admin/products?tab=all"
          className="bg-white rounded-md border border-[#E2E8F0] p-4 hover:border-[var(--brand-primary)] transition-colors block"
        >
          <div className="text-xs font-semibold text-slate-500">أصناف منشورة في المتجر</div>
          <div className="text-2xl font-extrabold text-[#0F172A] mt-1.5 tabular-nums">
            {publishedProductsCount.toLocaleString("en-US")}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">مصوّرة ومسعّرة للزبائن</div>
        </Link>

        <Link
          href="/admin/messages"
          className="bg-white rounded-md border border-[#E2E8F0] p-4 hover:border-[var(--brand-primary)] transition-colors block"
        >
          <div className="text-xs font-semibold text-slate-500">رسائل زبائن غير مقروءة</div>
          <div className="text-2xl font-extrabold text-[#0F172A] mt-1.5 tabular-nums">
            {unreadMessagesCount.toLocaleString("en-US")}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">واردة من نموذج اتصل بنا</div>
        </Link>
      </div>

      {/* Latest 5 Follow-Up Orders */}
      <div className="bg-white rounded-md border border-[#E2E8F0] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between gap-4 bg-[#F8FAFC]">
          <h2 className="text-sm font-bold text-[#0F172A]">آخر 5 طلبات تحتاج متابعة</h2>
          <Link
            href="/admin/orders"
            className="text-xs font-semibold text-[var(--brand-primary)] hover:underline inline-flex items-center gap-1"
          >
            <span>جميع الطلبات</span>
            <ArrowUpLeft className="w-3.5 h-3.5" />
          </Link>
        </div>

        {followUpOrders.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead className="bg-white text-slate-500 text-xs border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">رقم الطلب</th>
                  <th className="px-4 py-2.5 font-semibold">الزبون</th>
                  <th className="px-4 py-2.5 font-semibold">المدينة</th>
                  <th className="px-4 py-2.5 font-semibold">الإجمالي</th>
                  <th className="px-4 py-2.5 font-semibold">الحالة</th>
                  <th className="px-4 py-2.5 font-semibold">التاريخ</th>
                  <th className="px-4 py-2.5 font-semibold text-left">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {followUpOrders.map((order) => {
                  const statusMeta = ORDER_STATUS_META[order.status] || {
                    label: order.status,
                    className: "bg-slate-100 text-slate-700 border-[#E2E8F0]",
                  };
                  return (
                    <tr key={order.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-2.5 font-mono font-bold text-[#0F172A] tabular-nums">
                        #{order.id}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="font-semibold text-[#0F172A] text-[13px]">
                          {order.user?.fullName || "زبون"}
                        </div>
                        {order.user?.phone && (
                          <div className="text-[11px] text-slate-500 font-mono tabular-nums" dir="ltr">
                            {order.user.phone}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600 text-xs">
                        {order.address?.city || "—"}
                      </td>
                      <td className="px-4 py-2.5 font-bold text-[#0F172A] tabular-nums" dir="ltr">
                        {CURRENCY_SYMBOL}
                        {(order.total ?? 0).toFixed(2)}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-[4px] text-[11px] font-semibold border ${statusMeta.className}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-500 whitespace-nowrap tabular-nums">
                        {new Date(order.createdAt).toLocaleDateString("ar-LB", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="px-4 py-2.5 text-left">
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E2E8F0] bg-white hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] text-xs font-semibold text-slate-700 transition-colors"
                        >
                          <span>فتح</span>
                          <ArrowUpLeft className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-10 text-center text-xs font-medium text-slate-500">
            لا توجد طلبات بانتظار المتابعة حالياً.
          </div>
        )}
      </div>
    </div>
  );
}
