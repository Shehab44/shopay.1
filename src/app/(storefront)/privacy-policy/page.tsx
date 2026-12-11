import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "سياسة الخصوصية",
  description:
    "سياسة الخصوصية وحماية بيانات العملاء في متجر النور — لبنان / البقاع / عنجر / الطريق العام / بجانب حي الفردوس.",
  alternates: {
    canonical: "/privacy-policy",
  },
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen py-12 md:py-16">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="text-center mb-10">
          <span className="inline-block bg-[#FAF7F2] border border-[#EAE4DC] text-[#5C4033] text-xs font-bold px-3 py-1 rounded-lg mb-3">
            متجر النور — لبنان / البقاع / عنجر / الطريق العام / بجانب حي الفردوس
          </span>
          <h1 className="text-3xl md:text-4xl font-extrabold text-[#1C1917] mb-3">
            سياسة <span className="text-[#5C4033]">الخصوصية</span>
          </h1>
        </div>

        <div className="bg-white border border-[#EAE4DC] rounded-lg p-6 md:p-10 text-[#57534E] space-y-6 leading-relaxed text-sm md:text-base">
          <p>
            في <strong>متجر النور (ALNOOR STORE)</strong>، نلتزم بحماية خصوصيتك وضمان سرية بياناتك الشخصية. توضح هذه السياسة كيف نقوم بجمع، استخدام، وحماية معلوماتك عند استخدامك لمتجرنا أو خدماتنا.
          </p>

          <h2 className="text-xl font-bold text-[#1C1917] border-b border-[#EAE4DC] pb-2 pt-2">
            1. المعلومات التي نجمعها
          </h2>
          <p>قد نقوم بجمع المعلومات التالية عند تسجيلك أو قيامك بعملية شراء:</p>
          <ul className="list-disc list-inside space-y-2 mr-2">
            <li>الاسم الكامل ومعلومات الاتصال (مثل رقم الهاتف اللبناني والبريد الإلكتروني).</li>
            <li>عنوان الشحن والتوصيل بالتفصيل.</li>
            <li>سجل الطلبات وتفضيلات التسوق داخل حسابك.</li>
          </ul>

          <h2 className="text-xl font-bold text-[#1C1917] border-b border-[#EAE4DC] pb-2 pt-2">
            2. كيف نستخدم معلوماتك؟
          </h2>
          <ul className="list-disc list-inside space-y-2 mr-2">
            <li>تأكيد الطلبات وتجهيزها وتوصيل المنتجات إلى عنوانك بدقة.</li>
            <li>التواصل معك بخصوص حالة الطلب أو للإجابة على استفساراتك.</li>
            <li>تحسين تجربة التسوق وتطوير خدمات متجر النور.</li>
          </ul>

          <h2 className="text-xl font-bold text-[#1C1917] border-b border-[#EAE4DC] pb-2 pt-2">
            3. حماية البيانات ومشاركتها
          </h2>
          <p>
            نحن لا نبيع أو نؤجر معلوماتك الشخصية لأي جهة. تُشارك بيانات العنوان والهاتف فقط مع شركات التوصيل المعتمدة لإيصال طلبك، وتُحفظ كلمات المرور مشفّرة بالكامل.
          </p>

          <h2 className="text-xl font-bold text-[#1C1917] border-b border-[#EAE4DC] pb-2 pt-2">
            4. حقوقك
          </h2>
          <p>
            يحق لك في أي وقت طلب تعديل أو تحديث بياناتك الشخصية عبر حسابك أو التواصل مع إدارة متجر النور (لبنان / البقاع / عنجر / الطريق العام / بجانب حي الفردوس).
          </p>
        </div>
      </div>
    </div>
  );
}
