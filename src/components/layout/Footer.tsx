import Link from 'next/link';
import { Phone, Mail, MapPin } from 'lucide-react';
import FooterActions from './FooterActions';
import type { PublicStoreSettings } from '@/lib/store-settings';

export default function Footer({ settings }: { settings?: PublicStoreSettings }) {
  const storeName = settings?.storeName || 'شركة النور';
  const storeAddress =
    settings?.storeAddress || 'لبنان / البقاع / عنجر / الطريق العام / بجانب حي الفردوس';
  const whatsappNumber = settings?.whatsappNumber || '96181473454';

  return (
    <footer className="bg-[#1C1917] text-white pt-12 pb-6 mt-auto border-t border-[#5C4033]/30">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-10">
          {/* Brand Info */}
          <div>
            <div className="mb-4 inline-flex flex-col">
              <span className="text-2xl font-extrabold text-white tracking-tight leading-none">
                {storeName}
              </span>
              <span
                className="text-[11px] font-bold text-[#B87333] tracking-[0.22em] uppercase mt-1"
                dir="ltr"
              >
                AL-NOOR
              </span>
            </div>
            <p className="text-[#EAE4DC]/80 text-sm leading-relaxed mb-6">
              {storeName} (Al-Noor) — خيارك الموثوق لتجارة الأدوات المنزلية والكهربائية ومستلزمات العائلة بأسعار المفرق والجملة وتوصيل سريع في كافة المناطق اللبنانية.
            </p>
            <FooterActions whatsappNumber={whatsappNumber} storeName={storeName} />
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-base font-bold mb-4 border-b border-white/10 pb-2 text-white">
              روابط سريعة
            </h3>
            <ul className="space-y-2.5">
              <li>
                <Link href="/about" className="text-[#EAE4DC]/80 hover:text-[#B87333] text-sm transition-colors">
                  من نحن
                </Link>
              </li>
              <li>
                <Link href="/track-order" className="text-[#EAE4DC]/80 hover:text-[#B87333] text-sm font-semibold transition-colors">
                  تتبع طلبك
                </Link>
              </li>
              <li>
                <Link href="/faq" className="text-[#EAE4DC]/80 hover:text-[#B87333] text-sm transition-colors">
                  الأسئلة الشائعة
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-[#EAE4DC]/80 hover:text-[#B87333] text-sm transition-colors">
                  تواصل معنا
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer Service */}
          <div>
            <h3 className="text-base font-bold mb-4 border-b border-white/10 pb-2 text-white">
              خدمة العملاء والسياسات
            </h3>
            <ul className="space-y-2.5">
              <li>
                <Link href="/account" className="text-[#EAE4DC]/80 hover:text-[#B87333] text-sm transition-colors">
                  حسابي
                </Link>
              </li>
              <li>
                <Link href="/shipping-policy" className="text-[#EAE4DC]/80 hover:text-[#B87333] text-sm transition-colors">
                  سياسة الشحن والتوصيل
                </Link>
              </li>
              <li>
                <Link href="/return-policy" className="text-[#EAE4DC]/80 hover:text-[#B87333] text-sm transition-colors">
                  سياسة الاستبدال والإرجاع
                </Link>
              </li>
              <li>
                <Link href="/terms" className="text-[#EAE4DC]/80 hover:text-[#B87333] text-sm transition-colors">
                  الشروط والأحكام
                </Link>
              </li>
              <li>
                <Link href="/privacy-policy" className="text-[#EAE4DC]/80 hover:text-[#B87333] text-sm transition-colors">
                  سياسة الخصوصية
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="text-base font-bold mb-4 border-b border-white/10 pb-2 text-white">
              تواصل معنا
            </h3>
            <ul className="space-y-3.5">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#B87333] shrink-0 mt-1" />
                <span className="text-[#EAE4DC]/85 text-sm leading-relaxed">{storeAddress}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#B87333] shrink-0" />
                <a
                  href={`https://wa.me/${whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#EAE4DC]/85 hover:text-[#B87333] text-sm transition-colors tabular-nums"
                  dir="ltr"
                >
                  +{whatsappNumber}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#B87333] shrink-0" />
                <span className="text-[#EAE4DC]/85 text-sm">info@alnoor-lb.com</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 pt-5 text-center">
          <p className="text-[#EAE4DC]/60 text-xs">
            &copy; {new Date().getFullYear()} {storeName} (Al-Noor). جميع الحقوق محفوظة.
          </p>
        </div>
      </div>
    </footer>
  );
}
