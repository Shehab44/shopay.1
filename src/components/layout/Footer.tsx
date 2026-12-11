import Link from "next/link";
import {
  ArrowLeft,
  Clock,
  Headphones,
  MapPin,
  Phone,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import TrustMarquee from "@/components/layout/TrustMarquee";
import FooterSubscribeForm from "@/components/layout/FooterSubscribeForm";
import { SocialLinks } from "@/components/layout/SocialIcons";
import {
  getCachedHeaderCategories,
  getCachedHomeSections,
} from "@/lib/storefront-stock";
import type { PublicStoreSettings } from "@/lib/store-settings";
import {
  OFFICIAL_WHATSAPP_NUMBER,
  buildWhatsAppUrl,
  cleanWhatsAppDigits,
} from "@/lib/social-links";

export default async function Footer({
  settings,
}: {
  settings?: PublicStoreSettings;
}) {
  const [homeSections, categoryTree] = await Promise.all([
    getCachedHomeSections(),
    getCachedHeaderCategories(),
  ]);

  const marqueeSection = homeSections.find((s) => s.type === "TRUST_MARQUEE");
  const topCategories = categoryTree.slice(0, 6);

  const storeName = settings?.storeName || "متجر النور";
  const storeAddress =
    settings?.storeAddress ||
    "لبنان / البقاع / عنجر / الطريق العام / بجانب حي الفردوس";
  const whatsappNumber = cleanWhatsAppDigits(
    settings?.whatsappNumber || OFFICIAL_WHATSAPP_NUMBER
  );
  const whatsappUrl = buildWhatsAppUrl(whatsappNumber);

  return (
    <div className="mt-auto w-full">
      {/* Infinite Trust Marquee (Admin-Controlled via /admin/homepage) */}
      <TrustMarquee
        isActive={Boolean(marqueeSection)}
        config={marqueeSection?.config}
      />

      <footer className="w-full bg-white text-[#5C4033]">
        {/* 1. Top 4-Column Contact Info Strip */}
        <div className="bg-[#FAF6F2] border-y border-[#E7E0D8]">
          <div className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Hours */}
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-full bg-white text-[#B87333] border border-[#E7E0D8] flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-[#5C4033]">
                  ساعات العمل
                </p>
                <p className="text-xs text-[#5C4033]/75 mt-0.5 leading-relaxed">
                  يومياً في خدمتكم • الإثنين – السبت: 9:00 ص – 6:00 م
                </p>
              </div>
            </div>

            {/* WhatsApp / Phone */}
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-full bg-white text-[#B87333] border border-[#E7E0D8] flex items-center justify-center shrink-0">
                <Phone className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-[#5C4033]">
                  اتصل بنا / واتساب
                </p>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  dir="ltr"
                  aria-label="تواصل عبر واتساب"
                  className="inline-block text-xs font-mono font-bold text-[#5C4033] hover:text-[#B87333] mt-0.5 tabular-nums transition-colors"
                >
                  +{whatsappNumber}
                </a>
              </div>
            </div>

            {/* Customer Care */}
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-full bg-white text-[#B87333] border border-[#E7E0D8] flex items-center justify-center shrink-0">
                <Headphones className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-[#5C4033]">
                  خدمة الزبائن
                </p>
                <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs">
                  <Link
                    href="/contact"
                    className="font-semibold text-[#5C4033]/80 hover:text-[#B87333] transition-colors"
                  >
                    تواصل معنا
                  </Link>
                  <span className="text-[#E7E0D8]">•</span>
                  <Link
                    href="/faq"
                    className="font-semibold text-[#5C4033]/80 hover:text-[#B87333] transition-colors"
                  >
                    الأسئلة الشائعة
                  </Link>
                </div>
              </div>
            </div>

            {/* Showroom Location */}
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-full bg-white text-[#B87333] border border-[#E7E0D8] flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-[#5C4033]">
                  موقع المعرض
                </p>
                <p className="text-xs text-[#5C4033]/75 mt-0.5 leading-relaxed line-clamp-2">
                  {storeAddress}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Main Footer Body */}
        <div className="bg-white border-b border-[#E7E0D8]">
          <div className="max-w-7xl mx-auto px-4 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8">
            {/* Brand Identity + Socials + Live Subscriber Form */}
            <div className="lg:col-span-4 space-y-4">
              <Link
                href="/"
                className="inline-flex items-center"
                aria-label={storeName}
              >
                <BrandLogo size="md" theme="light" />
              </Link>

              <p className="text-xs sm:text-sm text-[#5C4033]/75 leading-relaxed max-w-sm">
                وجهتك العصرية للأدوات المنزلية، المطبخ، الديكور، والهدايا بأسعار مفرق واضحة وتوصيل سريع لكافة المناطق اللبنانية.
              </p>

              <SocialLinks
                variant="footer"
                whatsappNumber={whatsappNumber}
                instagramUrl={settings?.instagramUrl}
                tiktokUrl={settings?.tiktokUrl}
                facebookUrl={settings?.facebookUrl}
              />

              <FooterSubscribeForm />
            </div>

            {/* Dynamic Top Categories */}
            <div className="lg:col-span-3">
              <h3 className="text-sm font-extrabold text-[#5C4033] mb-4 pb-2 border-b border-[#E7E0D8]/80">
                أشهر الأقسام
              </h3>
              <ul className="space-y-2.5 text-xs sm:text-sm">
                {topCategories.map((cat) => (
                  <li key={cat.id}>
                    <Link
                      href={`/category/${cat.codePrefix}`}
                      className="text-[#5C4033]/80 hover:text-[#B87333] font-medium transition-colors"
                    >
                      {cat.nameAr}
                    </Link>
                  </li>
                ))}
                <li className="pt-1">
                  <Link
                    href="/collections"
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#B87333] hover:text-[#5C4033] transition-colors"
                  >
                    <span>عرض جميع الأقسام</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </Link>
                </li>
              </ul>
            </div>

            {/* Shopping Links */}
            <div className="lg:col-span-2">
              <h3 className="text-sm font-extrabold text-[#5C4033] mb-4 pb-2 border-b border-[#E7E0D8]/80">
                التسوّق السريع
              </h3>
              <ul className="space-y-2.5 text-xs sm:text-sm">
                <li>
                  <Link
                    href="/"
                    className="text-[#5C4033]/80 hover:text-[#B87333] font-medium transition-colors"
                  >
                    الرئيسية
                  </Link>
                </li>
                <li>
                  <Link
                    href="/category/all?sort=popular"
                    className="text-[#5C4033]/80 hover:text-[#B87333] font-medium transition-colors"
                  >
                    الأكثر مبيعاً
                  </Link>
                </li>
                <li>
                  <Link
                    href="/category/all?maxPrice=10"
                    className="text-[#B87333] hover:text-[#5C4033] font-bold transition-colors"
                  >
                    أقل من $10
                  </Link>
                </li>
                <li>
                  <Link
                    href="/category/all?sort=newest"
                    className="text-[#5C4033]/80 hover:text-[#B87333] font-medium transition-colors"
                  >
                    وصل حديثاً
                  </Link>
                </li>
                <li>
                  <Link
                    href="/track-order"
                    className="text-[#5C4033]/80 hover:text-[#B87333] font-semibold transition-colors"
                  >
                    تتبّع الطلب
                  </Link>
                </li>
              </ul>
            </div>

            {/* Information & Policies */}
            <div className="lg:col-span-3">
              <h3 className="text-sm font-extrabold text-[#5C4033] mb-4 pb-2 border-b border-[#E7E0D8]/80">
                المعلومات والسياسات
              </h3>
              <ul className="space-y-2.5 text-xs sm:text-sm">
                <li>
                  <Link
                    href="/about"
                    className="text-[#5C4033]/80 hover:text-[#B87333] font-medium transition-colors"
                  >
                    من نحن
                  </Link>
                </li>
                <li>
                  <Link
                    href="/contact"
                    className="text-[#5C4033]/80 hover:text-[#B87333] font-medium transition-colors"
                  >
                    تواصل معنا
                  </Link>
                </li>
                <li>
                  <Link
                    href="/faq"
                    className="text-[#5C4033]/80 hover:text-[#B87333] font-medium transition-colors"
                  >
                    الأسئلة الشائعة
                  </Link>
                </li>
                <li>
                  <Link
                    href="/shipping-policy"
                    className="text-[#5C4033]/80 hover:text-[#B87333] font-medium transition-colors"
                  >
                    سياسة الشحن والتوصيل
                  </Link>
                </li>
                <li>
                  <Link
                    href="/return-policy"
                    className="text-[#5C4033]/80 hover:text-[#B87333] font-medium transition-colors"
                  >
                    سياسة الإرجاع والاستبدال
                  </Link>
                </li>
                <li>
                  <Link
                    href="/terms"
                    className="text-[#5C4033]/80 hover:text-[#B87333] font-medium transition-colors"
                  >
                    الشروط والأحكام
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* 3. Bottom Copyright Bar */}
        <div className="bg-[#FAF6F2] py-4">
          <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#5C4033]/75">
            <p className="font-semibold">
              &copy; {new Date().getFullYear()} {storeName}. جميع الحقوق محفوظة.
            </p>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#E7E0D8] px-3.5 py-1 text-[11px] font-bold text-[#5C4033]">
              <span>الأسعار بالدولار الأمريكي ($)</span>
              <span className="text-[#B87333]">•</span>
              <span>الدفع عند الاستلام</span>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
