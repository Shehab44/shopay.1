import type { Metadata } from "next";
import Link from "next/link";
import {
  MapPin,
  ChevronLeft,
  Award,
  Truck,
  ShieldCheck,
  ArrowLeft,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

export const metadata: Metadata = {
  title: "من نحن | ALNOOR STORE",
  description:
    "تعرف على قصة ALNOOR STORE للأدوات المنزلية والكهربائية ومستلزمات العائلة في لبنان / البقاع / عنجر / الطريق العام / بجانب حي الفردوس.",
};

export default function AboutPage() {
  return (
    <div className="min-h-[75vh] py-8 sm:py-12 md:py-14 w-full overflow-x-clip">
      <div className="container mx-auto px-4 max-w-4xl">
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
          <span className="text-[#1C1917] font-bold">من نحن</span>
        </nav>

        <div className="text-center mb-8 sm:mb-10">
          <div className="inline-flex justify-center mb-4">
            <BrandLogo size="md" theme="light" />
          </div>
          <div className="mb-3">
            <span className="inline-flex items-center gap-1.5 bg-[#FAF6F2] border border-stone-200/80 text-[#5C4033] text-xs font-bold px-3.5 py-1.5 rounded-full">
              <MapPin className="w-3.5 h-3.5 text-[#B87333] shrink-0" />
              <span>لبنان — البقاع — عنجر — الطريق العام — بجانب حي الفردوس</span>
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[#1C1917] mb-3">
            من <span className="text-[#5C4033]">نحن</span>
          </h1>
          <p className="text-[#57534E] max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
            مرحباً بكم في{" "}
            <strong dir="ltr" className="text-[#1C1917]">
              ALNOOR STORE
            </strong>
            ، وجهتكم الموثوقة لتجارة الأدوات المنزلية والكهربائية ومستلزمات العائلة بأفضل الأسعار.
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-stone-200/80 shadow-[0_2px_12px_rgba(28,25,23,0.03)] p-5 sm:p-8 md:p-10 space-y-8 text-[#57534E] leading-relaxed">
          <p className="text-sm sm:text-base text-[#1C1917] leading-relaxed">
            انطلق{" "}
            <strong dir="ltr" className="text-[#5C4033]">
              ALNOOR STORE
            </strong>{" "}
            من صالة عرضه ومستودعاته في{" "}
            <strong>
              لبنان — البقاع — عنجر — الطريق العام — بجانب حي الفردوس
            </strong>{" "}
            برؤية واضحة تهدف إلى توفير تشكيلة واسعة وموثوقة من الأصناف عالية الجودة التي تلبي كافة احتياجات البيوت والمتاجر في جميع المناطق اللبنانية بأسعار شفافة وخدمة سريعة.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-[#FAF6F2] border border-stone-200/80 p-5">
              <div className="w-10 h-10 rounded-xl bg-white border border-stone-200/80 text-[#B87333] flex items-center justify-center mb-3">
                <Award className="w-5 h-5" />
              </div>
              <h3 className="text-base font-extrabold text-[#5C4033] mb-2">
                رؤيتنا
              </h3>
              <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
                أن نكون الخيار الأول والأكثر موثوقية للتسوق الإلكتروني والأدوات المنزلية في لبنان.
              </p>
            </div>

            <div className="rounded-2xl bg-[#FAF6F2] border border-stone-200/80 p-5">
              <div className="w-10 h-10 rounded-xl bg-white border border-stone-200/80 text-[#B87333] flex items-center justify-center mb-3">
                <Truck className="w-5 h-5" />
              </div>
              <h3 className="text-base font-extrabold text-[#5C4033] mb-2">
                مهمتنا
              </h3>
              <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
                توفير أصناف متنوعة وعالية الجودة بأسعار شفافة ومباشرة، مع تجربة طلب سهلة وتوصيل موثوق.
              </p>
            </div>

            <div className="rounded-2xl bg-[#FAF6F2] border border-stone-200/80 p-5">
              <div className="w-10 h-10 rounded-xl bg-white border border-stone-200/80 text-[#B87333] flex items-center justify-center mb-3">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-base font-extrabold text-[#5C4033] mb-2">
                قيمنا
              </h3>
              <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
                الأمانة، الشفافية، جودة الأصناف، والالتزام الدائم بخدمة زبائننا قبل وبعد البيع.
              </p>
            </div>
          </div>

          <div className="pt-2">
            <h2 className="text-lg sm:text-xl font-extrabold text-[#1C1917] mb-3.5 border-b border-stone-100 pb-2.5">
              لماذا تختار ALNOOR STORE؟
            </h2>
            <ul className="space-y-2.5 text-xs sm:text-sm text-[#57534E]">
              <li className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#B87333] mt-2 shrink-0" />
                <span>
                  تشكيلة واسعة تضم آلاف الأصناف المختارة بعناية من مستودعاتنا المباشرة.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#B87333] mt-2 shrink-0" />
                <span>
                  أسعار منافسة وتشكيلة متجددة مع تحديث مستمر للكميات.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#B87333] mt-2 shrink-0" />
                <span>
                  توصيل إلى كافة المناطق اللبنانية مع خيار الدفع عند الاستلام (COD).
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#B87333] mt-2 shrink-0" />
                <span>
                  دعم مباشر وسريع عبر واتساب وصالة عرضنا الرئيسية في البقاع / عنجر.
                </span>
              </li>
            </ul>
          </div>

          <div className="rounded-2xl bg-[#FAF6F2] border border-stone-200/80 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-extrabold text-[#1C1917] mb-1">
                جاهز لاكتشاف تشكيلتنا؟
              </h3>
              <p className="text-xs sm:text-sm text-[#57534E]">
                تصفح المنتجات المتوفرة الآن أو تواصل معنا لأي استفسار أو طلبات خاصة.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link
                href="/category/all"
                className="alnoor-btn-primary px-5 py-2.5 text-xs sm:text-sm"
              >
                <span>تصفح المنتجات</span>
                <ArrowLeft className="w-4 h-4" />
              </Link>
              <Link
                href="/contact"
                className="alnoor-btn-secondary px-5 py-2.5 text-xs sm:text-sm"
              >
                تواصل معنا
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
