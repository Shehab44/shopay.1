import Link from "next/link";
import { Phone, Mail, Clock, MapPin, ChevronLeft } from "lucide-react";
import ContactForm from "@/components/contact/ContactForm";
import { getPublicStoreSettings } from "@/lib/store-settings";
import {
  OFFICIAL_FACEBOOK_URL,
  OFFICIAL_INSTAGRAM_URL,
  OFFICIAL_TIKTOK_URL,
  buildWhatsAppUrl,
  cleanWhatsAppDigits,
  normalizeExternalUrl,
} from "@/lib/social-links";
import {
  WhatsAppIcon,
  InstagramIcon,
  TikTokIcon,
  FacebookIcon,
} from "@/components/layout/SocialIcons";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "تواصل معنا | ALNOOR STORE",
  description:
    "تواصل مع فريق خدمة العملاء في ALNOOR STORE — لبنان / البقاع / عنجر / الطريق العام / بجانب حي الفردوس.",
};

export default async function ContactPage() {
  const settings = await getPublicStoreSettings();
  const cleanDigits = cleanWhatsAppDigits(settings.whatsappNumber);
  const whatsappChatLink = buildWhatsAppUrl(
    cleanDigits,
    `مرحباً، لدي استفسار بخصوص منتجات ALNOOR STORE.`
  );
  const whatsappDirectLink = buildWhatsAppUrl(cleanDigits);
  const instagramUrl = normalizeExternalUrl(
    settings.instagramUrl,
    OFFICIAL_INSTAGRAM_URL
  );
  const tiktokUrl = normalizeExternalUrl(
    settings.tiktokUrl,
    OFFICIAL_TIKTOK_URL
  );
  const facebookUrl = normalizeExternalUrl(
    settings.facebookUrl,
    OFFICIAL_FACEBOOK_URL
  );

  const socialChannels = [
    {
      key: "whatsapp",
      name: "واتساب",
      handle: `+${cleanDigits}`,
      href: whatsappDirectLink,
      ariaLabel: "تواصل معنا عبر واتساب ALNOOR STORE",
      Icon: WhatsAppIcon,
    },
    {
      key: "instagram",
      name: "إنستغرام",
      handle: "@alnoor.lb",
      href: instagramUrl,
      ariaLabel: "حساب ALNOOR STORE على إنستغرام",
      Icon: InstagramIcon,
    },
    {
      key: "tiktok",
      name: "تيك توك",
      handle: "@alnoor.lb",
      href: tiktokUrl,
      ariaLabel: "حساب ALNOOR STORE على تيك توك",
      Icon: TikTokIcon,
    },
    {
      key: "facebook",
      name: "فيسبوك",
      handle: "ALNOOR STORE",
      href: facebookUrl,
      ariaLabel: "صفحة ALNOOR STORE على فيسبوك",
      Icon: FacebookIcon,
    },
  ];

  return (
    <div className="min-h-[75vh] py-8 sm:py-12 md:py-14 w-full overflow-x-clip">
      <div className="container mx-auto px-4 max-w-6xl">
        <nav
          aria-label="مسار التنقل"
          className="text-xs sm:text-sm text-[#57534E] mb-6 flex items-center gap-1.5"
        >
          <Link
            href="/"
            className="hover:text-[#5C4033] font-semibold transition-colors"
          >
            الرئيسية
          </Link>
          <ChevronLeft className="w-3.5 h-3.5 text-stone-300" />
          <span className="text-[#1C1917] font-bold">تواصل معنا</span>
        </nav>

        <div className="text-center mb-8 sm:mb-12">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[#1C1917] mb-3">
            يسعدنا <span className="text-[#5C4033]">تواصلك</span> معنا
          </h1>
          <p className="text-[#57534E] max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
            فريق{" "}
            <span dir="ltr" className="font-bold text-[#1C1917]">
              ALNOOR STORE
            </span>{" "}
            متاح دائماً للإجابة على استفساراتك، ومساعدتك في طلبات المفرق والجملة، ومتابعة التوصيل.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Contact Information & Verified Social Platforms */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl bg-white border border-stone-200/80 p-5 shadow-[0_2px_12px_rgba(28,25,23,0.03)] space-y-4">
              <div className="flex items-start gap-3.5 pb-4 border-b border-stone-100">
                <div className="w-10 h-10 rounded-xl bg-[#FAF6F2] border border-stone-200/80 text-[#B87333] flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#1C1917] mb-1">
                    العنوان الرسمي
                  </h3>
                  <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
                    {settings.storeAddress}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 pb-4 border-b border-stone-100">
                <div className="w-10 h-10 rounded-xl bg-[#FAF6F2] border border-stone-200/80 text-[#B87333] flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#1C1917] mb-1">
                    خدمة العملاء والواتساب
                  </h3>
                  <a
                    href={whatsappDirectLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    dir="ltr"
                    aria-label="رقم واتساب خدمة العملاء"
                    className="text-sm font-mono font-bold text-[#5C4033] hover:text-[#B87333] tabular-nums transition-colors"
                  >
                    +{cleanDigits}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5 pb-4 border-b border-stone-100">
                <div className="w-10 h-10 rounded-xl bg-[#FAF6F2] border border-stone-200/80 text-[#B87333] flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#1C1917] mb-1">
                    البريد الإلكتروني
                  </h3>
                  <p className="text-xs sm:text-sm text-[#57534E]">
                    info@alnoor-lb.com
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#FAF6F2] border border-stone-200/80 text-[#B87333] flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#1C1917] mb-1">
                    ساعات العمل
                  </h3>
                  <p className="text-xs sm:text-sm text-[#57534E]">
                    الإثنين - السبت: 9:00 صباحاً - 6:00 مساءً
                  </p>
                  <p className="text-xs text-stone-400 mt-0.5">
                    الأحد: عطلة أسبوعية
                  </p>
                </div>
              </div>
            </div>

            {/* Verified Social Media Accounts */}
            <div className="rounded-2xl bg-[#FAF6F2] border border-stone-200/80 p-5">
              <h3 className="text-sm font-extrabold text-[#1C1917] mb-3.5">
                منصات التواصل الاجتماعي الرسمية
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {socialChannels.map(
                  ({ key, name, handle, href, ariaLabel, Icon }) => (
                    <a
                      key={key}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={ariaLabel}
                      className="group flex items-center gap-3 p-3 rounded-xl bg-white border border-stone-200/80 hover:border-[#B87333] transition-all"
                    >
                      <span className="w-9 h-9 rounded-xl bg-[#FAF6F2] border border-stone-200/80 group-hover:bg-[#5C4033] group-hover:text-white group-hover:border-[#5C4033] text-[#5C4033] flex items-center justify-center shrink-0 transition-colors">
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-extrabold text-[#1C1917] group-hover:text-[#5C4033]">
                          {name}
                        </span>
                        <span
                          dir="ltr"
                          className="block text-[11px] text-[#57534E] truncate"
                        >
                          {handle}
                        </span>
                      </span>
                    </a>
                  )
                )}
              </div>
            </div>

            <a
              href={whatsappChatLink}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="تحدث معنا عبر واتساب الآن"
              className="alnoor-btn-primary w-full h-12 px-6 text-sm"
            >
              <WhatsAppIcon className="w-5 h-5 text-[#E5B887]" />
              <span>تحدث معنا عبر واتساب الآن</span>
            </a>
          </div>

          {/* Contact Form (Single Clean Card) */}
          <div className="lg:col-span-7">
            <ContactForm />
          </div>
        </div>
      </div>
    </div>
  );
}
