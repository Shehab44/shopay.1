import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  BadgeDollarSign,
  ChevronLeft,
  Headphones,
  MapPin,
  Package,
  RefreshCw,
  Sparkles,
  Store,
  Truck,
} from "lucide-react";
import { getPublicStoreSettings } from "@/lib/store-settings";
import {
  OFFICIAL_WHATSAPP_NUMBER,
  buildWhatsAppUrl,
  cleanWhatsAppDigits,
} from "@/lib/social-links";
import { WhatsAppIcon } from "@/components/layout/SocialIcons";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "من نحن",
  description:
    "تعرّف على قصة متجر النور في عنجر — البقاع: تشكيلة متجددة من الأدوات المنزلية والهدايا والتنظيم بأسعار مفرق منافسة وتوصيل سريع في كافة المناطق اللبنانية.",
  alternates: {
    canonical: "/about",
  },
};

const HIGHLIGHTS = [
  { icon: Package, label: "أكثر من 5,000 صنف متوفر" },
  { icon: RefreshCw, label: "تشكيلة متجددة أسبوعياً" },
  { icon: Truck, label: "توصيل لكافة المناطق اللبنانية" },
  { icon: Store, label: "معرض دائم في عنجر" },
];

const FEATURES = [
  {
    icon: Award,
    title: "انتقاء الجودة بعناية",
    description:
      "نختار كل صنف من أدوات المطبخ والمنزل والديكور بعناية لنقدّم لك جودة عملية تدوم في الاستخدام اليومي.",
  },
  {
    icon: BadgeDollarSign,
    title: "شفافية الأسعار بالدولار",
    description:
      "أسعار مفرق واضحة وثابتة بالدولار الأمريكي دون رسوم مخفية، مع عروض حقيقية وتخفيضات متجددة.",
  },
  {
    icon: Truck,
    title: "سرعة التوصيل والتغليف",
    description:
      "تجهيز سريع للطلبات وتغليف آمن للأصناف الحساسة مع توصيل موثوق وخيار الدفع نقداً عند الاستلام.",
  },
  {
    icon: Headphones,
    title: "خدمة زبائن مباشرة",
    description:
      "فريقنا متواجد لمساعدتك في اختيار الأصناف المناسبة والإجابة عن استفساراتك مباشرة عبر واتساب أو في المعرض.",
  },
];

export default async function AboutPage() {
  const settings = await getPublicStoreSettings();
  const storeName = settings.storeName || "متجر النور";
  const storeAddress =
    settings.storeAddress ||
    "لبنان / البقاع / عنجر / الطريق العام / بجانب حي الفردوس";
  const cleanDigits = cleanWhatsAppDigits(
    settings.whatsappNumber || OFFICIAL_WHATSAPP_NUMBER
  );
  const whatsappUrl = buildWhatsAppUrl(
    cleanDigits,
    `مرحباً، أود الاستفسار عن أصناف ${storeName}.`
  );

  return (
    <div className="min-h-[75vh] py-8 sm:py-10 md:py-12 w-full overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4">
        {/* Breadcrumb */}
        <nav
          aria-label="مسار التنقل"
          className="text-xs sm:text-sm text-[#5C4033]/65 mb-6 flex items-center gap-1.5"
        >
          <Link
            href="/"
            className="hover:text-[#B87333] font-semibold transition-colors"
          >
            الرئيسية
          </Link>
          <ChevronLeft className="w-3.5 h-3.5 text-[#5C4033]/35" />
          <span className="text-[#5C4033] font-bold">من نحن</span>
        </nav>

        {/* 1. Hero Banner */}
        <section className="rounded-3xl bg-[#5C4033] text-white p-8 sm:p-10 lg:p-14 relative overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-l from-[#5C4033] via-[#5C4033] to-[#B87333]/35 pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-10 pointer-events-none"
            style={{
              backgroundImage:
                "radial-gradient(circle at 20% 30%, #FFFFFF 1.5px, transparent 1.5px), radial-gradient(circle at 80% 70%, #FFFFFF 1.5px, transparent 1.5px)",
              backgroundSize: "32px 32px",
            }}
          />

          <div className="relative z-10 max-w-3xl mx-auto text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-xs border border-white/20 px-4 py-1.5 text-xs font-bold text-[#FAF6F2]">
              <Sparkles className="w-3.5 h-3.5 text-[#E5B887]" />
              <span>قصة متجر النور • عنجر، البقاع</span>
            </span>

            <h1 className="mt-5 text-2xl sm:text-4xl lg:text-5xl font-extrabold leading-tight">
              تفاصيل عملية وأنيقة لكل زاوية في منزلك
            </h1>

            <p className="mt-4 text-sm sm:text-base text-white/85 leading-relaxed max-w-2xl mx-auto">
              في <strong className="text-white">{storeName}</strong> نجمع لك تحت سقف واحد تشكيلة متكاملة من الأدوات المنزلية، مستلزمات المطبخ، التنظيم والتخزين، والهدايا المنتقاة بعناية بأسعار مفرق منافسة وجودة موثوقة تخدم بيوت لبنان يومياً.
            </p>
          </div>
        </section>

        {/* 2. Four Floating Pill Highlights */}
        <div className="flex flex-wrap justify-center gap-3 -mt-5 relative z-10 px-2">
          {HIGHLIGHTS.map(({ icon: Icon, label }) => (
            <div
              key={label}
              className="inline-flex items-center gap-2 rounded-full bg-white border border-[#E7E0D8] shadow-sm px-5 py-2.5 text-xs font-bold text-[#5C4033]"
            >
              <Icon className="w-4 h-4 text-[#B87333] shrink-0" />
              <span>{label}</span>
            </div>
          ))}
        </div>

        {/* 3. Four Feature Cards Grid */}
        <section
          aria-label="لماذا متجر النور"
          className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
        >
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <article
              key={title}
              className="rounded-2xl bg-[#FAF6F2] border border-[#E7E0D8] p-6 space-y-3 hover:border-[#B87333]/60 transition-colors"
            >
              <div className="w-11 h-11 rounded-xl bg-white text-[#B87333] border border-[#E7E0D8] flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="text-base font-extrabold text-[#5C4033]">
                {title}
              </h2>
              <p className="text-xs sm:text-sm text-[#5C4033]/75 leading-relaxed">
                {description}
              </p>
            </article>
          ))}
        </section>

        {/* 4. Showroom Visit & Shopping CTA Card */}
        <section className="mt-12 rounded-3xl bg-white border border-[#E7E0D8] p-6 sm:p-8 lg:p-10 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF6F2] border border-[#E7E0D8] px-3.5 py-1 text-xs font-bold text-[#B87333]">
              <MapPin className="w-3.5 h-3.5" />
              <span>زوروا معرضنا في عنجر</span>
            </span>

            <h2 className="text-xl sm:text-2xl font-extrabold text-[#5C4033]">
              تسوّق أونلاين أو تفضل بزيارة صالة العرض مباشرة
            </h2>

            <p className="text-xs sm:text-sm text-[#5C4033]/75 leading-relaxed">
              {storeAddress}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/collections"
              className="rounded-full bg-[#5C4033] hover:bg-[#B87333] text-white px-6 py-3 text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors"
            >
              <span>استكشف جميع الأقسام</span>
              <ArrowLeft className="w-4 h-4" />
            </Link>

            <Link
              href="/contact"
              className="rounded-full bg-[#FAF6F2] hover:bg-[#F3EFEA] border border-[#E7E0D8] text-[#5C4033] px-6 py-3 text-xs sm:text-sm font-bold transition-colors"
            >
              تواصل معنا
            </Link>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="تواصل معنا عبر واتساب"
              className="rounded-full bg-[#25D366] hover:bg-[#1FB858] text-white px-5 py-3 text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors"
            >
              <WhatsAppIcon className="w-4 h-4" />
              <span>واتساب</span>
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
