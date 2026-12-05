import type { Metadata } from "next";
import { MapPin } from "lucide-react";

export const metadata: Metadata = {
  title: "من نحن | شركة النور (Al-Noor)",
  description:
    "تعرف على قصة شركة النور (Al-Noor) لتجارة الجملة والمفرق في لبنان / البقاع / عنجر / الطريق العام / بجانب حي الفردوس.",
};

export default function AboutPage() {
  return (
    <div className="min-h-screen py-12 md:py-16">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="text-center mb-10">
          <span className="inline-flex items-center gap-1.5 bg-[#FAF7F2] border border-[#EAE4DC] text-[#5C4033] text-xs font-bold px-3 py-1 rounded-lg mb-3">
            <MapPin className="w-3.5 h-3.5 text-[#B87333]" />
            لبنان / البقاع / عنجر / الطريق العام / بجانب حي الفردوس
          </span>
          <h1 className="text-3xl md:text-4xl font-extrabold text-[#1C1917] mb-3">
            من <span className="text-[#5C4033]">نحن</span>
          </h1>
          <p className="text-[#57534E] max-w-2xl mx-auto text-base leading-relaxed">
            مرحباً بكم في المتجر الإلكتروني الرسمي لـ <strong>شركة النور (Al-Noor)</strong>، وجهتكم الموثوقة لتجارة الأدوات المنزلية والكهربائية ومستلزمات العائلة بأسعار المفرق والجملة.
          </p>
        </div>

        <div className="bg-white border border-[#EAE4DC] rounded-lg p-6 md:p-10 space-y-8 text-[#57534E] leading-relaxed">
          <p className="text-base text-[#1C1917]">
            انطلقت <strong>شركة النور</strong> من مقرها الرئيسي في <strong>لبنان / البقاع / عنجر / الطريق العام / بجانب حي الفردوس</strong> برؤية واضحة تهدف إلى توفير تشكيلة واسعة وموثوقة من المنتجات عالية الجودة التي تلبي كافة احتياجات البيوت والمتاجر في جميع المناطق اللبنانية بأسعار عادلة وخدمة سريعة.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-[#FAF7F2] border border-[#EAE4DC] p-5 rounded-lg">
              <h3 className="text-base font-bold text-[#5C4033] mb-2">رؤيتنا</h3>
              <p className="text-sm text-[#57534E]">
                أن نكون الخيار الأول والأكثر موثوقية للتسوق الإلكتروني وتوريد الجملة والمفرق في لبنان.
              </p>
            </div>
            <div className="bg-[#FAF7F2] border border-[#EAE4DC] p-5 rounded-lg">
              <h3 className="text-base font-bold text-[#5C4033] mb-2">مهمتنا</h3>
              <p className="text-sm text-[#57534E]">
                توفير أصناف متنوعة وعالية الجودة بأسعار شفافة ومباشرة، مع تجربة طلب سهلة وتوصيل موثوق.
              </p>
            </div>
            <div className="bg-[#FAF7F2] border border-[#EAE4DC] p-5 rounded-lg">
              <h3 className="text-base font-bold text-[#5C4033] mb-2">قيمنا</h3>
              <p className="text-sm text-[#57534E]">
                الأمانة، الشفافية، جودة الأصناف، والالتزام الدائم بخدمة زبائننا قبل وبعد البيع.
              </p>
            </div>
          </div>

          <div className="pt-2">
            <h2 className="text-xl font-bold text-[#1C1917] mb-3 border-b border-[#EAE4DC] pb-2">
              لماذا تختار شركة النور؟
            </h2>
            <ul className="list-disc list-inside space-y-2 text-sm text-[#57534E]">
              <li>تشكيلة واسعة تضم آلاف الأصناف المختارة بعناية من مستودعاتنا المباشرة.</li>
              <li>أسعار منافسة للمفرق والجملة مع تحديث مستمر للكميات.</li>
              <li>توصيل إلى كافة المناطق اللبنانية مع خيار الدفع عند الاستلام (COD).</li>
              <li>دعم مباشر وسريع عبر الواتساب وفريق خدمة العملاء في البقاع / عنجر.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
