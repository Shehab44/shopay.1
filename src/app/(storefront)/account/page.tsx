import prisma from "@/lib/db";
import { Package, MapPin, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import { requireCustomerPage } from "@/lib/customer-auth";
import { formatOrderDateLB, getOrderStatusMeta } from "@/lib/order-status";

export const dynamic = "force-dynamic";

export default async function AccountDashboardPage() {
  const customer = await requireCustomerPage();

  const [totalOrders, savedAddressCount, recentOrders] = await Promise.all([
    prisma.order.count({ where: { userId: customer.id } }),
    prisma.address.count({ where: { userId: customer.id } }),
    prisma.order.findMany({
      where: { userId: customer.id },
      orderBy: { createdAt: "desc" },
      take: 3,
      include: {
        _count: { select: { items: true } },
      },
    }),
  ]);

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
        <div className="sm:col-span-2 bg-[#5C4033] text-white p-6 rounded-2xl border border-[#4A3328] shadow-[0_4px_18px_rgba(92,64,51,0.16)]">
          <div className="text-xs font-bold text-[#E5B887] mb-1">
            مرحباً بك في ALNOOR STORE
          </div>
          <div className="text-xl sm:text-2xl font-extrabold truncate mb-2">
            {customer.fullName || "عميلنا العزيز"}
          </div>
          <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
            يمكنك متابعة حالات طلباتك، إدارة عناوين التوصيل، وتحديث بياناتك الشخصية بكل سهولة.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-1 gap-3">
          <Link
            href="/account/orders"
            className="rounded-2xl bg-white border border-stone-200/80 hover:border-[#B87333]/60 p-4 flex items-center justify-between transition-colors shadow-[0_2px_10px_rgba(28,25,23,0.03)]"
          >
            <div>
              <div className="text-xs font-bold text-[#57534E]">
                إجمالي الطلبات
              </div>
              <div className="text-2xl font-extrabold text-[#1C1917] tabular-nums mt-0.5">
                {totalOrders}
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#FAF6F2] border border-stone-200/80 flex items-center justify-center text-[#5C4033]">
              <Package className="w-5 h-5" />
            </div>
          </Link>

          <Link
            href="/account/addresses"
            className="rounded-2xl bg-white border border-stone-200/80 hover:border-[#B87333]/60 p-4 flex items-center justify-between transition-colors shadow-[0_2px_10px_rgba(28,25,23,0.03)]"
          >
            <div>
              <div className="text-xs font-bold text-[#57534E]">
                العناوين المحفوظة
              </div>
              <div className="text-2xl font-extrabold text-[#1C1917] tabular-nums mt-0.5">
                {savedAddressCount}
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#FAF6F2] border border-stone-200/80 flex items-center justify-center text-[#B87333]">
              <MapPin className="w-5 h-5" />
            </div>
          </Link>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="rounded-2xl bg-white border border-stone-200/80 shadow-[0_2px_12px_rgba(28,25,23,0.03)] overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-stone-100 flex justify-between items-center">
          <h2 className="text-lg sm:text-xl font-extrabold text-[#1C1917]">
            أحدث الطلبات
          </h2>
          {totalOrders > 0 && (
            <Link
              href="/account/orders"
              className="inline-flex items-center gap-1 text-xs sm:text-sm text-[#5C4033] hover:text-[#B87333] font-bold transition-colors"
            >
              <span>عرض الكل</span>
              <ArrowLeft className="w-4 h-4" />
            </Link>
          )}
        </div>

        {recentOrders.length === 0 ? (
          <div className="p-12 text-center text-[#57534E]">
            <div className="w-14 h-14 rounded-2xl bg-[#FAF6F2] border border-stone-200/80 flex items-center justify-center mx-auto mb-3 text-[#B87333]">
              <Package className="w-7 h-7" />
            </div>
            <p className="font-bold text-[#1C1917] mb-1">
              لا توجد طلبات سابقة في حسابك.
            </p>
            <p className="text-xs sm:text-sm mb-4">
              ابدأ التسوق وستظهر جميع طلباتك هنا لمتابعتها لحظة بلحظة.
            </p>
            <Link href="/" className="alnoor-btn-primary px-6 py-2.5 text-sm">
              تصفح المنتجات
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-stone-100">
            {recentOrders.map((order) => {
              const statusMeta = getOrderStatusMeta(order.status);
              return (
                <div
                  key={order.id}
                  className="p-4 sm:p-6 hover:bg-[#FAF6F2]/50 transition-colors flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap mb-1">
                      <span className="font-extrabold text-[#1C1917] text-base sm:text-lg tabular-nums">
                        طلب #{order.id}
                      </span>
                      <span className="text-xs text-[#57534E] bg-[#FAF6F2] border border-stone-200/80 px-2 py-0.5 rounded-md tabular-nums">
                        {order._count.items} أصناف
                      </span>
                    </div>
                    <div className="text-xs text-[#57534E] mb-2">
                      {formatOrderDateLB(order.createdAt, true)}
                    </div>
                    <div
                      className="font-extrabold text-[#5C4033] text-base tabular-nums"
                      dir="ltr"
                    >
                      {CURRENCY_SYMBOL}
                      {(order.total ?? 0).toFixed(2)}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold ${statusMeta.badgeClass}`}
                    >
                      {statusMeta.label}
                    </span>
                    <Link
                      href={`/account/orders/${order.id}`}
                      className="alnoor-btn-secondary px-4 py-2 text-xs sm:text-sm"
                    >
                      التفاصيل
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
