"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Eye, Clock, Search } from "lucide-react";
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
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-shopay-black">الطلبات</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            تتبع حالات الطلبات، انسخ بيانات التوصيل بضغطة واحدة، وتواصل مع الزبائن عبر واتساب.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200/80 shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden">
        {/* Clean Status Tabs */}
        <div className="px-4 pt-3 border-b border-gray-200/80 flex items-center gap-1 overflow-x-auto">
          {STATUS_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative px-3.5 py-2.5 text-sm whitespace-nowrap inline-flex items-center gap-2 rounded-t-lg transition-colors cursor-pointer ${
                  isActive
                    ? "text-shopay-purple font-bold"
                    : "text-gray-600 hover:text-gray-900 font-medium"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[11px] px-2 py-0.5 rounded-full font-bold ${
                    isActive
                      ? "bg-shopay-purple/10 text-shopay-purple"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {counts[tab.id]}
                </span>
                {isActive && (
                  <span className="absolute bottom-0 right-2 left-2 h-0.5 bg-shopay-purple rounded-full" />
                )}
              </button>
            );
          })}
        </div>

        {/* Search Bar */}
        <div className="p-4 border-b border-gray-100 bg-gray-50/40">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث برقم الطلب، اسم الزبون، الهاتف، أو المدينة..."
              className="w-full bg-white border border-gray-200 text-shopay-black pr-9 pl-3 py-2 rounded-lg text-sm focus:outline-none focus:border-shopay-purple focus:ring-2 focus:ring-shopay-purple/15"
            />
          </div>
        </div>

        {/* Orders Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead className="bg-gray-50/80 text-gray-500 text-xs border-b border-gray-100">
              <tr>
                <th className="px-4 py-3 font-semibold">الطلب</th>
                <th className="px-4 py-3 font-semibold">التاريخ</th>
                <th className="px-4 py-3 font-semibold">الزبون والعنوان</th>
                <th className="px-4 py-3 font-semibold">الإجمالي</th>
                <th className="px-4 py-3 font-semibold">الحالة</th>
                <th className="px-4 py-3 font-semibold">إجراءات سريعة</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 text-sm">
              {filteredOrders.map((order) => (
                <tr key={order.id} className="hover:bg-gray-50/70 transition-colors">
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <Link
                      href={`/admin/orders/${order.id}`}
                      className="font-mono font-bold text-shopay-black hover:text-shopay-purple"
                    >
                      #{order.id}
                    </Link>
                    <div className="text-[11px] text-gray-400 mt-0.5">
                      {order.itemsCount} صنف
                    </div>
                  </td>

                  <td className="px-4 py-3.5 text-xs text-gray-500 whitespace-nowrap">
                    {new Date(order.createdAt).toLocaleDateString("ar-LB", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </td>

                  <td className="px-4 py-3.5">
                    <div className="font-semibold text-shopay-black">{order.customerName}</div>
                    <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5 flex-wrap">
                      {order.customerPhone && (
                        <span className="font-mono" dir="ltr">
                          {order.customerPhone}
                        </span>
                      )}
                      {order.city && <span>• {order.city}</span>}
                    </div>
                  </td>

                  <td className="px-4 py-3.5 font-bold text-shopay-black whitespace-nowrap" dir="ltr">
                    {CURRENCY_SYMBOL}
                    {order.total.toFixed(2)}
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <OrderStatusSelect
                      orderId={order.id}
                      initialStatus={order.status}
                      onStatusChange={(next) => handleStatusUpdated(order.id, next)}
                    />
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap">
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
                        title="عرض تفاصيل الطلب"
                        className="inline-flex items-center justify-center p-1.5 rounded-lg border border-gray-200 bg-white text-gray-600 hover:border-shopay-purple hover:text-shopay-purple transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredOrders.length === 0 && (
            <div className="py-14 text-center text-gray-400 flex flex-col items-center gap-2">
              <Clock className="w-8 h-8 text-gray-300" />
              <span className="text-sm font-medium text-gray-500">
                لا توجد طلبات في هذا التبويب حالياً
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
