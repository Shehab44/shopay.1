"use client";

import { useState } from "react";
import { Copy, Check, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import { normalizeLebaneseCore } from "@/lib/phone";

export interface OrderQuickActionData {
  orderId: number;
  customerName: string;
  customerPhone: string | null;
  city: string | null;
  area?: string | null;
  fullAddress: string | null;
  total: number;
}

export default function OrderQuickActions({
  order,
  compact = false,
}: {
  order: OrderQuickActionData;
  compact?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopyDelivery = async () => {
    const addressParts = [order.city, order.area, order.fullAddress]
      .filter((v) => v && v.trim())
      .join(" - ");

    const text = [
      `طلب #${order.orderId}`,
      `الاسم: ${order.customerName || "—"}`,
      `الهاتف: ${order.customerPhone || "—"}`,
      `المدينة: ${order.city || "—"}`,
      `العنوان: ${addressParts || "—"}`,
      `الإجمالي: ${CURRENCY_SYMBOL}${(order.total ?? 0).toFixed(2)}`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success(`تم نسخ بيانات توصيل الطلب #${order.orderId}`);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("تعذّر النسخ");
    }
  };

  const buildWhatsappHref = (): string | null => {
    if (!order.customerPhone) return null;
    const core = normalizeLebaneseCore(order.customerPhone);
    const digits = core ? `961${core}` : order.customerPhone.replace(/\D/g, "");
    if (!digits) return null;

    const msg = `مرحباً ${order.customerName || ""}، نتواصل معك من متجر النور (ALNOOR STORE) بخصوص طلبك رقم #${order.orderId} بقيمة ${CURRENCY_SYMBOL}${(order.total ?? 0).toFixed(2)}.`;
    return `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
  };

  const waHref = buildWhatsappHref();

  return (
    <div className="inline-flex items-center gap-1.5 flex-wrap">
      <button
        type="button"
        onClick={handleCopyDelivery}
        title="نسخ بيانات التوصيل"
        className={`inline-flex items-center gap-1.5 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
          copied
            ? "bg-emerald-50 border-emerald-200 text-emerald-700"
            : "bg-white border-[#EAE4DC] text-slate-700 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
        } ${compact ? "px-2 py-1" : "px-3 py-1.5"}`}
      >
        {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
        <span>{copied ? "تم النسخ" : "نسخ التوصيل"}</span>
      </button>

      {waHref && (
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          title="مراسلة الزبون عبر واتساب"
          className={`inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white text-xs font-semibold transition-colors ${
            compact ? "px-2 py-1" : "px-3 py-1.5"
          }`}
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>واتساب</span>
        </a>
      )}
    </div>
  );
}
