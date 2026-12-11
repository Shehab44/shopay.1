import Link from "next/link";
import { ArrowLeft, Headphones, ShieldCheck, Truck } from "lucide-react";

const TRUST_CARDS = [
  {
    icon: Truck,
    title: "توصيل سريع لكافة المناطق اللبنانية",
    description:
      "نجهّز طلبك بعناية ونوصله إلى باب منزلك في جميع المحافظات مع إمكانية الدفع النقدي عند الاستلام.",
    href: "/shipping-policy",
    linkLabel: "سياسة الشحن والتوصيل",
  },
  {
    icon: ShieldCheck,
    title: "استبدال وإرجاع واضح ومضمون",
    description:
      "نفحص كل صنف قبل الشحن ونوفر سياسة استبدال وإرجاع واضحة تضمن راحتك وثقتك الكاملة.",
    href: "/return-policy",
    linkLabel: "سياسة الإرجاع والاستبدال",
  },
  {
    icon: Headphones,
    title: "خدمة زبائن مباشرة ومعرض في عنجر",
    description:
      "فريقنا جاهز للرد على استفساراتك عبر واتساب، ويمكنك أيضاً زيارة صالة العرض والاستلام مباشرة.",
    href: "/contact",
    linkLabel: "تواصل معنا وموقع المعرض",
  },
] as const;

export default function ProductTrustColumns() {
  return (
    <section
      aria-label="مزايا التسوق من متجر النور"
      className="max-w-7xl mx-auto px-4 mt-14"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {TRUST_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.href}
              className="rounded-2xl bg-[#FAF6F2] border border-[#E7E0D8] p-6 flex flex-col justify-between gap-4 text-right"
            >
              <div className="space-y-3">
                <span className="w-11 h-11 rounded-2xl bg-white border border-[#E7E0D8] text-[#B87333] inline-flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </span>
                <h3 className="text-base font-extrabold text-[#5C4033]">
                  {card.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#5C4033]/75 leading-relaxed">
                  {card.description}
                </p>
              </div>

              <Link
                href={card.href}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B87333] hover:text-[#5C4033] transition-colors duration-150"
              >
                <span>{card.linkLabel}</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </Link>
            </div>
          );
        })}
      </div>
    </section>
  );
}
