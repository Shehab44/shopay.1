"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, Search, X } from "lucide-react";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import OrderStatusSelect from "@/components/admin/OrderStatusSelect";
import OrderQuickActions from "@/components/admin/OrderQuickActions";
import Pagination from "@/components/ui/Pagination";

export interface AdminOrderRow {
  id: number;
  status: string;
  total: number;
  createdAt: string;
  customerName: string;
  customerPhone: string | null;
  city: string | null;
  area: string | null;
  fullAddress: string | null;
  itemsCount: number;
  isGuest?: boolean;
}

export type OrderStatusTabId =
  | "all"
  | "pending"
  | "processing"
  | "shipped"
  | "completed"
  | "cancelled";

export type AdminOrderStatusCounts = Record<OrderStatusTabId, number>;

const STATUS_TABS: { id: OrderStatusTabId; label: string }[] = [
  { id: "all", label: "الكل" },
  { id: "pending", label: "جديد" },
  { id: "processing", label: "قيد التجهيز" },
  { id: "shipped", label: "مع التوصيل" },
  { id: "completed", label: "مكتمل" },
  { id: "cancelled", label: "ملغي" },
];

export default function OrdersClient({
  orders,
  counts,
  activeStatus,
  searchQuery,
  currentPage,
  totalPages,
  totalFiltered,
}: {
  orders: AdminOrderRow[];
  counts: AdminOrderStatusCounts;
  activeStatus: OrderStatusTabId;
  searchQuery: string;
  currentPage: number;
  totalPages: number;
  totalFiltered: number;
}) {
  const router = useRouter();
  const [searchInput, setSearchInput] = useState(searchQuery);
  const [prevSearchQuery, setPrevSearchQuery] = useState(searchQuery);

  if (searchQuery !== prevSearchQuery) {
    setPrevSearchQuery(searchQuery);
    setSearchInput(searchQuery);
  }

  const buildOrdersUrl = ({
    status = activeStatus,
    q = searchQuery,
    page = 1,
  }: {
    status?: OrderStatusTabId;
    q?: string;
    page?: number | string;
  }) => {
    const params = new URLSearchParams();
    if (status && status !== "all") params.set("status", status);
    if (q.trim()) params.set("q", q.trim());
    if (Number(page) > 1) params.set("page", String(page));
    const qs = params.toString();
    return qs ? `/admin/orders?${qs}` : "/admin/orders";
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(
      buildOrdersUrl({ status: activeStatus, q: searchInput, page: 1 })
    );
  };

  const handleClearSearch = () => {
    setSearchInput("");
    router.push(buildOrdersUrl({ status: activeStatus, q: "", page: 1 }));
  };

  return (
    <div className="space-y-4">
      {/* Server-Driven Segmented Control Status Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="تصفية الطلبات حسب الحالة"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 border border-[#EAE4DC] rounded-md"
        >
          {STATUS_TABS.map((tab) => {
            const isActive = activeStatus === tab.id;
            return (
              <Link
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                href={buildOrdersUrl({ status: tab.id, q: searchQuery, page: 1 })}
                className={`px-3 py-1.5 rounded-[4px] text-xs transition-colors inline-flex items-center gap-2 whitespace-nowrap ${
                  isActive
                    ? "bg-[var(--brand-primary)] text-white font-semibold"
                    : "text-slate-700 hover:bg-white hover:text-slate-950 font-medium"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`tabular-nums text-[11px] px-1.5 py-0.5 rounded-[4px] leading-none ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-white text-slate-600 border border-[#EAE4DC]"
                  }`}
                >
                  {counts[tab.id].toLocaleString("en-US")}
                </span>
              </Link>
            );
          })}
        </div>

        <div className="text-xs text-slate-500 tabular-nums">
          المطابق للعرض:{" "}
          <span className="font-bold text-[#1C1917]">
            {totalFiltered.toLocaleString("en-US")}
          </span>
          {totalPages > 1 && (
            <span className="mr-2 text-slate-400">
              (صفحة {currentPage} من {totalPages})
            </span>
          )}
        </div>
      </div>

      {/* Main Orders Surface */}
      <div className="bg-white rounded-md border border-[#EAE4DC] overflow-hidden">
        <div className="p-3 border-b border-[#EAE4DC] bg-[#FAF7F2]">
          <form
            onSubmit={handleSearchSubmit}
            noValidate
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 max-w-xl"
          >
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="ابحث برقم الطلب، اسم الزبون، الهاتف، أو المدينة..."
                className="w-full bg-white border border-[#EAE4DC] text-[#1C1917] pr-9 pl-3 py-1.5 rounded-md text-sm focus:outline-none focus:border-[var(--brand-primary)]"
              />
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="submit"
                className="bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white px-4 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer"
              >
                بحث
              </button>
              {searchQuery && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-[#EAE4DC] bg-white text-xs font-semibold text-slate-600 hover:text-slate-950 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>مسح</span>
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead className="bg-white text-slate-500 text-xs border-b border-[#EAE4DC]">
              <tr>
                <th className="px-4 py-2.5 font-semibold">الطلب</th>
                <th className="px-4 py-2.5 font-semibold">التاريخ</th>
                <th className="px-4 py-2.5 font-semibold">الزبون والعنوان</th>
                <th className="px-4 py-2.5 font-semibold">الإجمالي</th>
                <th className="px-4 py-2.5 font-semibold">الحالة</th>
                <th className="px-4 py-2.5 font-semibold">إجراءات سريعة</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#EAE4DC] text-sm">
              {orders.map((order) => (
                <tr
                  key={order.id}
                  className="hover:bg-slate-50/80 transition-colors"
                >
                  <td className="px-4 py-2.5 whitespace-nowrap">
                    <Link
                      href={`/admin/orders/${order.id}`}
                      className="font-mono font-bold text-[#1C1917] hover:text-[var(--brand-primary)] tabular-nums"
                    >
                      #{order.id}
                    </Link>
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      {order.itemsCount} صنف
                    </div>
                  </td>

                  <td className="px-4 py-2.5 text-xs text-slate-500 whitespace-nowrap tabular-nums">
                    {new Date(order.createdAt).toLocaleDateString("ar-LB", {
                      calendar: "gregory",
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </td>

                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-semibold text-[#1C1917] text-[13px]">
                        {order.customerName}
                      </span>
                      {order.isGuest && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-[4px] bg-[#FAF7F2] border border-[#EAE4DC] text-[#5C4033]">
                          ضيف
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
                      {order.customerPhone && (
                        <span className="font-mono tabular-nums" dir="ltr">
                          {order.customerPhone}
                        </span>
                      )}
                      {order.city && <span>• {order.city}</span>}
                    </div>
                  </td>

                  <td
                    className="px-4 py-2.5 font-bold text-[#1C1917] whitespace-nowrap tabular-nums"
                    dir="ltr"
                  >
                    {CURRENCY_SYMBOL}
                    {order.total.toFixed(2)}
                  </td>

                  <td className="px-4 py-2.5 whitespace-nowrap">
                    <OrderStatusSelect
                      orderId={order.id}
                      initialStatus={order.status}
                    />
                  </td>

                  <td className="px-4 py-2.5 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <OrderQuickActions
                        compact
                        order={{
                          orderId: order.id,
                          customerName: order.customerName,
                          customerPhone: order.customerPhone,
                          city: order.city,
                          area: order.area,
                          fullAddress: order.fullAddress,
                          total: order.total,
                        }}
                      />
                      <Link
                        href={`/admin/orders/${order.id}`}
                        title="عرض التفاصيل"
                        className="inline-flex items-center justify-center p-1.5 rounded-md border border-[#EAE4DC] bg-white text-slate-600 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {orders.length === 0 && (
            <div className="py-12 text-center text-sm text-slate-500">
              لا توجد طلبات مطابقة في هذا التصنيف حالياً.
            </div>
          )}
        </div>

        {totalPages > 1 && (
          <div className="px-4 py-4 border-t border-[#EAE4DC] bg-[#FAF7F2]/60">
            <Pagination
              totalPages={totalPages}
              currentPage={currentPage}
              createPageURL={(pageNumber) =>
                buildOrdersUrl({
                  status: activeStatus,
                  q: searchQuery,
                  page: pageNumber,
                })
              }
            />
          </div>
        )}
      </div>
    </div>
  );
}
