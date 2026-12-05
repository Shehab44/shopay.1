import Link from "next/link";
import { redirect } from "next/navigation";
import prisma from "@/lib/db";
import { getCurrentStaffUser } from "@/lib/auth-guard";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import {
  DollarSign,
  ShoppingBag,
  PackageCheck,
  Mail,
  ArrowUpLeft,
  Clock,
} from "lucide-react";

export const dynamic = "force-dynamic";

const ORDER_STATUS_META: Record<string, { label: string; className: string }> = {
  pending: { label: "جديد", className: "bg-amber-50 text-amber-700 border-amber-200" },
  processing: { label: "قيد التجهيز", className: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  shipped: { label: "مع التوصيل", className: "bg-sky-50 text-sky-700 border-sky-200" },
  completed: { label: "مكتمل", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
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
    <div className="space-y-6">
      {/* 4 Clean KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200/80 p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-gray-500">مبيعات اليوم</span>
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-shopay-black tracking-tight" dir="ltr">
            {CURRENCY_SYMBOL}{todaySalesTotal.toFixed(2)}
          </div>
          <div className="text-xs text-gray-500 mt-1">
            {todayOrdersCount === 0
              ? "لا توجد طلبات مسجّلة اليوم"
              : `${todayOrdersCount} طلب خلال اليوم`}
          </div>
        </div>

        <Link
          href="/admin/orders?status=pending"
          className="bg-white rounded-xl border border-gray-200/80 p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:border-shopay-purple/40 transition-colors block"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-gray-500">طلبات جديدة بانتظار التأكيد</span>
            <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-shopay-black">{pendingOrdersCount}</div>
          <div className="text-xs text-shopay-purple font-semibold mt-1">مراجعة الطلبات الجديدة</div>
        </Link>

        <Link
          href="/admin/products?tab=published"
          className="bg-white rounded-xl border border-gray-200/80 p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:border-shopay-purple/40 transition-colors block"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-gray-500">أصناف منشورة في المتجر</span>
            <div className="w-9 h-9 rounded-lg bg-shopay-purple/10 text-shopay-purple flex items-center justify-center">
              <PackageCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-shopay-black">
            {publishedProductsCount.toLocaleString("en-US")}
          </div>
          <div className="text-xs text-gray-500 mt-1">مصوّرة ومسعّرة وظاهرة للزبائن</div>
        </Link>

        <Link
          href="/admin/messages"
          className="bg-white rounded-xl border border-gray-200/80 p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:border-shopay-purple/40 transition-colors block"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-gray-500">رسائل زبائن غير مقروءة</span>
            <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Mail className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-shopay-black">{unreadMessagesCount}</div>
          <div className="text-xs text-gray-500 mt-1">واردة من نموذج اتصل بنا</div>
        </Link>
      </div>

      {/* Latest 5 Orders Needing Follow-Up */}
      <div className="bg-white rounded-xl border border-gray-200/80 shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-shopay-black">آخر 5 طلبات تحتاج متابعة</h2>
            <p className="text-xs text-gray-500 mt-0.5">الطلبات الجديدة أو قيد التجهيز والتوصيل</p>
          </div>
          <Link
            href="/admin/orders"
            className="text-xs font-bold text-shopay-purple hover:underline inline-flex items-center gap-1"
          >
            <span>عرض جميع الطلبات</span>
            <ArrowUpLeft className="w-3.5 h-3.5" />
          </Link>
        </div>

        {followUpOrders.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-right">
              <thead className="bg-gray-50/80 text-gray-500 text-xs border-b border-gray-100">
                <tr>
                  <th className="px-5 py-3 font-semibold">رقم الطلب</th>
                  <th className="px-5 py-3 font-semibold">الزبون</th>
                  <th className="px-5 py-3 font-semibold">المدينة</th>
                  <th className="px-5 py-3 font-semibold">الإجمالي</th>
                  <th className="px-5 py-3 font-semibold">الحالة</th>
                  <th className="px-5 py-3 font-semibold">التاريخ</th>
                  <th className="px-5 py-3 font-semibold text-left">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {followUpOrders.map((order) => {
                  const statusMeta = ORDER_STATUS_META[order.status] || {
                    label: order.status,
                    className: "bg-gray-100 text-gray-700 border-gray-200",
                  };
                  return (
                    <tr key={order.id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="px-5 py-3.5 font-mono font-bold text-shopay-black">
                        #{order.id}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-shopay-black">
                          {order.user?.fullName || "زبون"}
                        </div>
                        {order.user?.phone && (
                          <div className="text-xs text-gray-500 font-mono" dir="ltr">
                            {order.user.phone}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-gray-600 text-xs">
                        {order.address?.city || "—"}
                      </td>
                      <td className="px-5 py-3.5 font-bold text-shopay-black" dir="ltr">
                        {CURRENCY_SYMBOL}{(order.total ?? 0).toFixed(2)}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusMeta.className}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-gray-500 whitespace-nowrap">
                        {new Date(order.createdAt).toLocaleDateString("ar-LB", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="px-5 py-3.5 text-left">
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-shopay-purple hover:text-white text-xs font-bold text-gray-700 transition-colors"
                        >
                          <span>فتح</span>
                          <ArrowUpLeft className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-12 text-center text-gray-400 flex flex-col items-center gap-2">
            <Clock className="w-8 h-8 text-gray-300" />
            <span className="text-sm font-medium text-gray-500">
              لا توجد طلبات بانتظار المتابعة حالياً
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
