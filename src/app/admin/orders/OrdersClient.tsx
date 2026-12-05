"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Eye, Search } from "lucide-react";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import OrderStatusSelect from "@/components/admin/OrderStatusSelect";
import OrderQuickActions from "@/components/admin/OrderQuickActions";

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
}

type StatusTabId = "all" | "pending" | "processing" | "shipped" | "completed" | "cancelled";

const STATUS_TABS: { id: StatusTabId; label: string }[] = [
  { id: "all", label: "الكل" },
  { id: "pending", label: "جديد" },
  { id: "processing", label: "قيد التجهيز" },
  { id: "shipped", label: "مع التوصيل" },
  { id: "completed", label: "مكتمل" },
  { id: "cancelled", label: "ملغي" },
];

export default function OrdersClient({
  initialOrders,
  initialTab = "all",
}: {
  initialOrders: AdminOrderRow[];
  initialTab?: StatusTabId;
}) {
  const [orders, setOrders] = useState<AdminOrderRow[]>(initialOrders);
  const [activeTab, setActiveTab] = useState<StatusTabId>(initialTab);
  const [search, setSearch] = useState("");

  const counts = useMemo(() => {
    const map: Record<StatusTabId, number> = {
      all: orders.length,
      pending: 0,
      processing: 0,
      shipped: 0,
      completed: 0,
      cancelled: 0,
    };
    for (const o of orders) {
      if (o.status in map) {
        map[o.status as StatusTabId]++;
      }
    }
    return map;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (activeTab !== "all" && o.status !== activeTab) return false;
      if (!q) return true;
      return (
        String(o.id).includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        (o.customerPhone || "").toLowerCase().includes(q) ||
        (o.city || "").toLowerCase().includes(q)
      );
    });
  }, [orders, activeTab, search]);

  const handleStatusUpdated = (orderId: number, nextStatus: string) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
    );
  };

  return (
    <div className="space-y-4">
      {/* Segmented Control Status Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div
          role="tablist"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 border border-[#E2E8F0] rounded-md"
        >
          {STATUS_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-[4px] text-xs transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer ${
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
                      : "bg-white text-slate-600 border border-[#E2E8F0]"
                  }`}
                >
                  {counts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="text-xs text-slate-500 tabular-nums">
          الإجمالي المعروض: <span className="font-bold text-[#0F172A]">{filteredOrders.length}</span>
        </div>
      </div>

      {/* Main Orders Surface */}
      <div className="bg-white rounded-md border border-[#E2E8F0] overflow-hidden">
        <div className="p-3 border-b border-[#E2E8F0] bg-[#F8FAFC]">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث برقم الطلب، اسم الزبون، الهاتف، أو المدينة..."
              className="w-full bg-white border border-[#E2E8F0] text-[#0F172A] pr-9 pl-3 py-1.5 rounded-md text-sm focus:outline-none focus:border-[var(--brand-primary)]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead className="bg-white text-slate-500 text-xs border-b border-[#E2E8F0]">
              <tr>
                <th className="px-4 py-2.5 font-semibold">الطلب</th>
                <th className="px-4 py-2.5 font-semibold">التاريخ</th>
                <th className="px-4 py-2.5 font-semibold">الزبون والعنوان</th>
                <th className="px-4 py-2.5 font-semibold">الإجمالي</th>
                <th className="px-4 py-2.5 font-semibold">الحالة</th>
                <th className="px-4 py-2.5 font-semibold">إجراءات سريعة</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {filteredOrders.map((order) => (
                <tr key={order.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-4 py-2.5 whitespace-nowrap">
                    <Link
                      href={`/admin/orders/${order.id}`}
                      className="font-mono font-bold text-[#0F172A] hover:text-[var(--brand-primary)] tabular-nums"
                    >
                      #{order.id}
                    </Link>
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      {order.itemsCount} صنف
                    </div>
                  </td>

                  <td className="px-4 py-2.5 text-xs text-slate-500 whitespace-nowrap tabular-nums">
                    {new Date(order.createdAt).toLocaleDateString("ar-LB", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </td>

                  <td className="px-4 py-2.5">
                    <div className="font-semibold text-[#0F172A] text-[13px]">
                      {order.customerName}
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
                    className="px-4 py-2.5 font-bold text-[#0F172A] whitespace-nowrap tabular-nums"
                    dir="ltr"
                  >
                    {CURRENCY_SYMBOL}
                    {order.total.toFixed(2)}
                  </td>

                  <td className="px-4 py-2.5 whitespace-nowrap">
                    <OrderStatusSelect
                      orderId={order.id}
                      initialStatus={order.status}
                      onStatusChange={(next) => handleStatusUpdated(order.id, next)}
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
                        className="inline-flex items-center justify-center p-1.5 rounded-md border border-[#E2E8F0] bg-white text-slate-600 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredOrders.length === 0 && (
            <div className="py-12 text-center text-sm text-slate-500">
              لا توجد طلبات في هذا التبويب حالياً.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
