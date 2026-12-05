"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export default function OrderStatusSelect({
  orderId,
  initialStatus,
  onStatusChange,
}: {
  orderId: number;
  initialStatus: string;
  onStatusChange?: (nextStatus: string) => void;
}) {
  const [status, setStatus] = useState(initialStatus);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setStatus(initialStatus);
  }, [initialStatus]);

  const handleChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const prevStatus = status;
    const newStatus = e.target.value;
    setStatus(newStatus);
    setLoading(true);

    try {
      const res = await fetch(`/api/v1/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        onStatusChange?.(newStatus);
        toast.success("تم تحديث حالة الطلب");
        router.refresh();
      } else {
        setStatus(prevStatus);
        toast.error("فشل تحديث حالة الطلب");
      }
    } catch {
      setStatus(prevStatus);
      toast.error("حدث خطأ في الاتصال");
    } finally {
      setLoading(false);
    }
  };

  const getStatusStyle = (s: string) => {
    if (s === "pending") return "bg-amber-50 text-amber-800 border-amber-200";
    if (s === "processing") return "bg-indigo-50 text-indigo-800 border-indigo-200";
    if (s === "shipped") return "bg-sky-50 text-sky-800 border-sky-200";
    if (s === "completed") return "bg-emerald-50 text-emerald-800 border-emerald-200";
    if (s === "cancelled") return "bg-red-50 text-red-700 border-red-200";
    return "bg-gray-100 text-gray-700 border-gray-200";
  };

  return (
    <select
      value={status}
      onChange={handleChange}
      disabled={loading}
      className={`text-xs font-bold rounded-full px-3 py-1.5 border focus:outline-none focus:ring-2 focus:ring-shopay-purple/20 transition-colors cursor-pointer ${getStatusStyle(status)} ${loading ? "opacity-50" : ""}`}
    >
      <option value="pending" className="bg-white text-shopay-black">جديد</option>
      <option value="processing" className="bg-white text-shopay-black">قيد التجهيز</option>
      <option value="shipped" className="bg-white text-shopay-black">مع التوصيل</option>
      <option value="completed" className="bg-white text-shopay-black">مكتمل</option>
      <option value="cancelled" className="bg-white text-shopay-black">ملغي</option>
    </select>
  );
}
