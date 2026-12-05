import { Phone, Mail, Clock, MessageCircle, MapPin } from "lucide-react";
import ContactForm from "@/components/contact/ContactForm";
import { getPublicStoreSettings } from "@/lib/store-settings";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "تواصل معنا | متجر النور (ALNOOR STORE)",
  description:
    "تواصل مع فريق خدمة العملاء في متجر النور (ALNOOR STORE) — لبنان / البقاع / عنجر / الطريق العام / بجانب حي الفردوس.",
};

export default async function ContactPage() {
  const settings = await getPublicStoreSettings();
  const cleanDigits = (settings.whatsappNumber || "").replace(/[^\d]/g, "");
  const message = encodeURIComponent(`مرحباً، لدي استفسار بخصوص منتجات ${settings.storeName}.`);
  const whatsappLink = cleanDigits ? `https://wa.me/${cleanDigits}?text=${message}` : null;

  return (
    <div className="min-h-screen py-12 md:py-16">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="text-center mb-12">
          <h1 className="text-3xl md:text-4xl font-extrabold text-[#1C1917] mb-3">
            يسعدنا <span className="text-[#5C4033]">تواصلك</span> معنا
          </h1>
          <p className="text-[#57534E] max-w-2xl mx-auto text-base">
            فريق {settings.storeName} متاح دائماً للإجابة على استفساراتك، ومساعدتك في طلبات المفرق والجملة، ومتابعة التوصيل.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          <div className="space-y-4">
            <div className="bg-white p-5 rounded-lg border border-[#EAE4DC] flex items-start gap-4">
              <div className="w-10 h-10 rounded-lg bg-[#FAF7F2] border border-[#EAE4DC] text-[#5C4033] flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5 text-[#B87333]" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#1C1917] mb-1">العنوان الرسمي</h3>
                <p className="text-sm text-[#57534E] leading-relaxed">{settings.storeAddress}</p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-lg border border-[#EAE4DC] flex items-start gap-4">
              <div className="w-10 h-10 rounded-lg bg-[#FAF7F2] border border-[#EAE4DC] text-[#5C4033] flex items-center justify-center shrink-0">
                <Phone className="w-5 h-5 text-[#B87333]" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#1C1917] mb-1">خدمة العملاء والواتساب</h3>
                <p className="text-sm text-[#57534E]">
                  {cleanDigits ? (
                    <span dir="ltr" className="font-mono font-bold text-[#5C4033] tabular-nums">
                      +{cleanDigits}
                    </span>
                  ) : (
                    "متاح للمراسلة عبر واتساب"
                  )}
                </p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-lg border border-[#EAE4DC] flex items-start gap-4">
              <div className="w-10 h-10 rounded-lg bg-[#FAF7F2] border border-[#EAE4DC] text-[#5C4033] flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5 text-[#B87333]" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#1C1917] mb-1">البريد الإلكتروني</h3>
                <p className="text-sm text-[#57534E]">info@alnoor-lb.com</p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-lg border border-[#EAE4DC] flex items-start gap-4">
              <div className="w-10 h-10 rounded-lg bg-[#FAF7F2] border border-[#EAE4DC] text-[#5C4033] flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5 text-[#B87333]" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#1C1917] mb-1">ساعات العمل</h3>
                <p className="text-sm text-[#57534E]">الإثنين - السبت: 9:00 صباحاً - 6:00 مساءً</p>
                <p className="text-xs text-[#57534E]/80 mt-0.5">الأحد: عطلة أسبوعية</p>
              </div>
            </div>

            {whatsappLink && (
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2.5 w-full bg-[#5C4033] hover:bg-[#463026] text-white py-3.5 px-6 rounded-lg font-bold text-base transition-colors"
              >
                <MessageCircle className="w-5 h-5 text-[#B87333]" />
                تحدث معنا عبر واتساب الآن
              </a>
            )}
          </div>

          <div className="bg-white rounded-lg border border-[#EAE4DC] p-6">
            <ContactForm />
          </div>
        </div>
      </div>
    </div>
  );
}
