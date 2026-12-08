export type OrderStatusTone = "warning" | "info" | "copper" | "success" | "danger";

export interface OrderStatusMeta {
  code: string;
  label: string;
  description: string;
  badgeClass: string;
  tone: OrderStatusTone;
}

/**
 * Unified order status labels & ALNOOR STORE styling across
 * /account, /account/orders, /account/orders/[id], and /track-order.
 * Treats both "completed" (admin standard) and legacy "delivered" identically.
 */
export function getOrderStatusMeta(rawStatus: string | null | undefined): OrderStatusMeta {
  const status = (rawStatus || "").trim().toLowerCase();

  switch (status) {
    case "pending":
      return {
        code: "pending",
        label: "قيد المراجعة",
        description:
          "تم استلام طلبك بنجاح وهو حالياً قيد المراجعة من فريق ALNOOR STORE.",
        badgeClass:
          "bg-amber-50 text-amber-800 border border-amber-200",
        tone: "warning",
      };
    case "processing":
      return {
        code: "processing",
        label: "جاري التجهيز",
        description:
          "يجري تجهيز وتغليف أصناف طلبك في مستودعاتنا تمهيداً لتسليمه للتوصيل.",
        badgeClass:
          "bg-[#FAF6F2] text-[#5C4033] border border-stone-200",
        tone: "info",
      };
    case "shipped":
      return {
        code: "shipped",
        label: "مع التوصيل",
        description:
          "تم تسليم طلبك لشركة التوصيل وهو في طريقه إلى عنوانك.",
        badgeClass:
          "bg-[#B87333]/12 text-[#9A5F28] border border-[#B87333]/35",
        tone: "copper",
      };
    case "completed":
    case "delivered":
      return {
        code: "completed",
        label: "مكتمل / تم التسليم",
        description:
          "تم تجهيز وتسليم طلبك بنجاح. شكراً لتسوقك من ALNOOR STORE.",
        badgeClass:
          "bg-emerald-50 text-emerald-800 border border-emerald-200",
        tone: "success",
      };
    case "cancelled":
      return {
        code: "cancelled",
        label: "ملغي",
        description:
          "تم إلغاء هذا الطلب. للاستفسار يرجى التواصل مع خدمة العملاء.",
        badgeClass:
          "bg-red-50 text-red-700 border border-red-200",
        tone: "danger",
      };
    default:
      return {
        code: status || "pending",
        label: "قيد المتابعة",
        description:
          "طلبك مسجّل لدينا ويجري متابعته من قبل فريق خدمة العملاء.",
        badgeClass:
          "bg-[#FAF6F2] text-[#57534E] border border-stone-200",
        tone: "info",
      };
  }
}

/**
 * Formats dates consistently in Arabic (Lebanon) with Gregorian calendar.
 */
export function formatOrderDateLB(
  dateInput: Date | string,
  includeTime: boolean = false
): string {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("ar-LB", {
    calendar: "gregory",
    year: "numeric",
    month: "long",
    day: "numeric",
    ...(includeTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}
