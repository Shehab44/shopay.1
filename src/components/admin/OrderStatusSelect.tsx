"use client";

import { useState } from "react";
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
  const [optimisticStatus, setOptimisticStatus] = useState<string | null>(null);
  const [prevInitialStatus, setPrevInitialStatus] = useState(initialStatus);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  if (initialStatus !== prevInitialStatus) {
    setPrevInitialStatus(initialStatus);
    setOptimisticStatus(null);
  }

  const status = optimisticStatus ?? initialStatus;

  const handleChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const prevStatus = status;
    const newStatus = e.target.value;
    setOptimisticStatus(newStatus);
    setLoading(true);

    try {
      const res = await fetch(`/api/v1/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      const data: { success?: boolean; error?: string } = await res
        .json()
        .catch(() => ({}));

      if (res.ok && data.success !== false) {
        onStatusChange?.(newStatus);
        toast.success("تم تحديث حالة الطلب");
        router.refresh();
      } else {
        setOptimisticStatus(prevStatus);
        toast.error(data.error || "فشل تحديث حالة الطلب");
      }
    } catch {
      setOptimisticStatus(prevStatus);
      toast.error("حدث خطأ في الاتصال");
    } finally {
      setLoading(false);
    }
  };

  const getStatusStyle = (s: string) => {
    if (s === "pending") return "bg-amber-50 text-amber-800 border-amber-200";
    if (s === "processing") return "bg-slate-100 text-slate-800 border-[#EAE4DC]";
    if (s === "shipped") return "bg-sky-50 text-sky-800 border-sky-200";
    if (s === "completed") return "bg-emerald-50 text-emerald-800 border-emerald-200";
    if (s === "cancelled") return "bg-red-50 text-red-700 border-red-200";
    return "bg-slate-100 text-slate-700 border-[#EAE4DC]";
  };

  return (
    <select
      value={status}
      onChange={handleChange}
      disabled={loading}
      className={`text-xs font-semibold rounded-md px-2.5 py-1 border focus:outline-none focus:border-[var(--brand-primary)] transition-colors cursor-pointer ${getStatusStyle(status)} ${loading ? "opacity-50" : ""}`}
    >
      <option value="pending" className="bg-white text-[#1C1917]">جديد</option>
      <option value="processing" className="bg-white text-[#1C1917]">قيد التجهيز</option>
      <option value="shipped" className="bg-white text-[#1C1917]">مع التوصيل</option>
      <option value="completed" className="bg-white text-[#1C1917]">مكتمل</option>
      <option value="cancelled" className="bg-white text-[#1C1917]">ملغي</option>
    </select>
  );
}
