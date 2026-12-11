import Link from "next/link";
import {
  ArrowLeft,
  ChevronLeft,
  Clock,
  HelpCircle,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import ContactForm from "@/components/contact/ContactForm";
import { getPublicStoreSettings } from "@/lib/store-settings";
import {
  OFFICIAL_WHATSAPP_NUMBER,
  buildWhatsAppUrl,
  cleanWhatsAppDigits,
} from "@/lib/social-links";
import { SocialLinks, WhatsAppIcon } from "@/components/layout/SocialIcons";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "تواصل معنا",
  description:
    "تواصل مع فريق خدمة الزبائن في متجر النور — عنجر، البقاع، لبنان. أرسل رسالتك أو تحدث معنا مباشرة عبر واتساب.",
  alternates: {
    canonical: "/contact",
  },
};

export default async function ContactPage() {
  const settings = await getPublicStoreSettings();
  const storeName = settings.storeName || "متجر النور";
  const storeAddress =
    settings.storeAddress ||
    "لبنان / البقاع / عنجر / الطريق العام / بجانب حي الفردوس";
  const cleanDigits = cleanWhatsAppDigits(
    settings.whatsappNumber || OFFICIAL_WHATSAPP_NUMBER
  );
  const whatsappChatLink = buildWhatsAppUrl(
    cleanDigits,
    `مرحباً، لدي استفسار بخصوص أصناف ${storeName}.`
  );
  const whatsappDirectLink = buildWhatsAppUrl(cleanDigits);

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
          <span className="text-[#5C4033] font-bold">تواصل معنا</span>
        </nav>

        {/* Page Title */}
        <div className="mb-8 sm:mb-10 max-w-2xl">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[#5C4033]">
            يسعدنا تواصلك معنا
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-[#5C4033]/75 leading-relaxed">
            فريق خدمة الزبائن في {storeName} جاهز للإجابة عن استفساراتك، ومساعدتك في اختيار الأصناف المناسبة، ومتابعة التوصيل في كافة المناطق اللبنانية.
          </p>
        </div>

        {/* Two-Column Layout (RTL: Right = 7 cols Form, Left = 5 cols Quick Help Panel) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Right Column (RTL): Message Form */}
          <div className="lg:col-span-7">
            <ContactForm />
          </div>

          {/* Left Column (RTL): "تحتاج مساعدة سريعة؟" Panel */}
          <aside className="lg:col-span-5">
            <div className="rounded-3xl bg-[#FAF6F2] border border-[#E7E0D8] p-6 lg:p-8 space-y-5">
              <div>
                <h2 className="text-xl font-extrabold text-[#5C4033]">
                  تحتاج مساعدة سريعة؟
                </h2>
                <p className="text-xs sm:text-sm text-[#5C4033]/75 mt-1.5 leading-relaxed">
                  يمكنك التواصل معنا مباشرة عبر واتساب للرد الفوري أو زيارة معرضنا في عنجر خلال ساعات العمل.
                </p>
              </div>

              {/* Direct WhatsApp CTA */}
              <a
                href={whatsappChatLink}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="تحدث معنا عبر واتساب الآن"
                className="w-full h-12 rounded-full bg-[#25D366] hover:bg-[#1FB858] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                <WhatsAppIcon className="w-5 h-5" />
                <span>تحدث معنا عبر واتساب الآن</span>
              </a>

              {/* Structured Info Cards */}
              <div className="space-y-3">
                <div className="rounded-2xl bg-white border border-[#E7E0D8] p-4 flex items-start gap-3">
                  <span className="w-10 h-10 rounded-xl bg-[#FAF6F2] border border-[#E7E0D8] text-[#B87333] flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-xs font-extrabold text-[#5C4033]">
                      عنوان المعرض (عنجر)
                    </h3>
                    <p className="text-xs text-[#5C4033]/75 mt-1 leading-relaxed">
                      {storeAddress}
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-white border border-[#E7E0D8] p-4 flex items-start gap-3">
                  <span className="w-10 h-10 rounded-xl bg-[#FAF6F2] border border-[#E7E0D8] text-[#B87333] flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-xs font-extrabold text-[#5C4033]">
                      الهاتف والواتساب
                    </h3>
                    <a
                      href={whatsappDirectLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      dir="ltr"
                      className="inline-block text-xs sm:text-sm font-mono font-bold text-[#5C4033] hover:text-[#B87333] mt-1 tabular-nums transition-colors"
                    >
                      +{cleanDigits}
                    </a>
                  </div>
                </div>

                <div className="rounded-2xl bg-white border border-[#E7E0D8] p-4 flex items-start gap-3">
                  <span className="w-10 h-10 rounded-xl bg-[#FAF6F2] border border-[#E7E0D8] text-[#B87333] flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-xs font-extrabold text-[#5C4033]">
                      ساعات العمل
                    </h3>
                    <p className="text-xs text-[#5C4033]/75 mt-1">
                      الإثنين – السبت: 9:00 صباحاً – 6:00 مساءً
                    </p>
                    <p className="text-[11px] text-[#5C4033]/55 mt-0.5">
                      الأحد: عطلة أسبوعية
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-white border border-[#E7E0D8] p-4 flex items-start gap-3">
                  <span className="w-10 h-10 rounded-xl bg-[#FAF6F2] border border-[#E7E0D8] text-[#B87333] flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-xs font-extrabold text-[#5C4033]">
                      البريد الإلكتروني
                    </h3>
                    <p dir="ltr" className="text-xs font-semibold text-[#5C4033]/75 mt-1 text-right">
                      info@alnoor-lb.com
                    </p>
                  </div>
                </div>
              </div>

              {/* Social Icons for @alnoor.lb */}
              <div className="pt-2 border-t border-[#E7E0D8]">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <p className="text-xs font-extrabold text-[#5C4033]">
                      تابعنا على منصات التواصل
                    </p>
                    <p dir="ltr" className="text-[11px] font-bold text-[#B87333] text-right">
                      @alnoor.lb
                    </p>
                  </div>
                  <SocialLinks
                    variant="footer"
                    whatsappNumber={cleanDigits}
                    instagramUrl={settings.instagramUrl}
                    tiktokUrl={settings.tiktokUrl}
                    facebookUrl={settings.facebookUrl}
                  />
                </div>
              </div>

              {/* Quick FAQ Box */}
              <Link
                href="/faq"
                className="group rounded-2xl bg-white border border-[#E7E0D8] hover:border-[#B87333] p-4 flex items-center justify-between gap-3 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-full bg-[#FAF6F2] text-[#B87333] flex items-center justify-center shrink-0">
                    <HelpCircle className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#5C4033] group-hover:text-[#B87333] transition-colors">
                      هل لديك سؤال شائع؟
                    </p>
                    <p className="text-[11px] text-[#5C4033]/65">
                      راجع الأسئلة الشائعة حول التوصيل والدفع
                    </p>
                  </div>
                </div>
                <ArrowLeft className="w-4 h-4 text-[#B87333] shrink-0 transition-transform duration-150 group-hover:-translate-x-0.5" />
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
