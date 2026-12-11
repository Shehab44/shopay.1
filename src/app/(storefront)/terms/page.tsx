import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "الشروط والأحكام",
  description:
    "الشروط والأحكام المنظمة لاستخدام متجر النور — لبنان / البقاع / عنجر / الطريق العام / بجانب حي الفردوس.",
  alternates: {
    canonical: "/terms",
  },
};

export default function TermsPage() {
  return (
    <div className="min-h-screen py-12 md:py-16">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="text-center mb-10">
          <span className="inline-block bg-[#FAF7F2] border border-[#EAE4DC] text-[#5C4033] text-xs font-bold px-3 py-1 rounded-lg mb-3">
            متجر النور — لبنان / البقاع / عنجر / الطريق العام / بجانب حي الفردوس
          </span>
          <h1 className="text-3xl md:text-4xl font-extrabold text-[#1C1917] mb-3">
            الشروط <span className="text-[#5C4033]">والأحكام</span>
          </h1>
          <p className="text-[#57534E] max-w-2xl mx-auto text-sm md:text-base">
            باستخدامك لمتجر النور (ALNOOR STORE) أو إتمام أي طلب عبره، فإنك توافق على الالتزام بالشروط والأحكام التالية المنظمة للعلاقة التجارية.
          </p>
        </div>

        <div className="bg-white border border-[#EAE4DC] rounded-lg p-6 md:p-10 text-[#57534E] space-y-7 leading-relaxed text-sm md:text-base">
          <section className="space-y-2.5">
            <h2 className="text-lg md:text-xl font-bold text-[#1C1917] border-b border-[#EAE4DC] pb-2">
              1. نطاق الخدمة وهوية المتجر
            </h2>
            <p>
              هذا الموقع هو المنصة الإلكترونية الرسمية لـ <strong>متجر النور (ALNOOR STORE)</strong>، ومقره الرئيسي في <strong>لبنان / البقاع / عنجر / الطريق العام / بجانب حي الفردوس</strong>، ويعمل في مجال تجارة الأدوات المنزلية والكهربائية ومستلزمات العائلة كافة ضمن الأراضي اللبنانية.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg md:text-xl font-bold text-[#1C1917] border-b border-[#EAE4DC] pb-2">
              2. التسعير وتثبيت الأسعار عند تأكيد الطلب
            </h2>
            <ul className="list-disc list-inside space-y-2 mr-2">
              <li>تُعرض جميع الأسعار بالدولار الأمريكي (USD) ويتم تحديثها دورياً بما يتماشى مع لوائح الأسعار الفعلية في مستودعاتنا.</li>
              <li>
                <strong>تثبيت السعر:</strong> يتم تثبيت سعر القطعة والإجمالي النهائي للطلب لحظة <strong>تأكيد الطلب وتسجيله</strong> في النظام، ولا يتأثر طلبك المؤكد بأي تغيير لاحق في الأسعار.
              </li>
              <li>في حال وجود خطأ تقني واضح في تسعير أحد المنتجات، تحتفظ إدارة الشركة بحق التواصل مع الزبون قبل الشحن لتصحيح السعر أو إلغاء الصنف المعني.</li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg md:text-xl font-bold text-[#1C1917] border-b border-[#EAE4DC] pb-2">
              3. توافر المخزون والكميات
            </h2>
            <ul className="list-disc list-inside space-y-2 mr-2">
              <li>تُحدّث الكميات المتوفرة بشكل دوري ومباشر مع مستودعات متجر النور لضمان أعلى دقة ممكنة.</li>
              <li>في حالات نادرة من تزامن الطلبات على آخر قطعة متبقية في المستودع، يتم إبلاغ الزبون فوراً لتعديل الطلب أو استبدال الصنف أو إلغائه دون أي التزام مالي عليه.</li>
              <li>الأصناف التي تحمل شارة <strong>&quot;نفد من المخزون&quot;</strong> غير متاحة للطلب المباشر ويمكن الاستفسار عن موعد توفرها عبر واتساب.</li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg md:text-xl font-bold text-[#1C1917] border-b border-[#EAE4DC] pb-2">
              4. دقة البيانات وتأكيد الطلبات
            </h2>
            <p>
              يلتزم الزبون بإدخال بيانات صحيحة ومكتملة (الاسم، رقم الهاتف اللبناني الصحيح، المدينة، والعنوان التفصيلي) لتجنب تأخر أو فشل التوصيل. يحق لفريق متجر النور التواصل هاتفياً أو عبر واتساب لتأكيد الطلبات قبل تسليمها لشركة الشحن.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg md:text-xl font-bold text-[#1C1917] border-b border-[#EAE4DC] pb-2">
              5. الشحن والإرجاع والخصوصية
            </h2>
            <p>
              تخضع عمليات الشحن والاستبدال وحماية البيانات لسياساتنا التفصيلية الموضحة في صفحات{" "}
              <Link href="/shipping-policy" className="text-[#5C4033] font-bold hover:underline">
                سياسة الشحن والتوصيل
              </Link>
              ،{" "}
              <Link href="/return-policy" className="text-[#5C4033] font-bold hover:underline">
                سياسة الاستبدال والإرجاع
              </Link>
              ، و{" "}
              <Link href="/privacy-policy" className="text-[#5C4033] font-bold hover:underline">
                سياسة الخصوصية
              </Link>
              .
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg md:text-xl font-bold text-[#1C1917] border-b border-[#EAE4DC] pb-2">
              6. تعديل الشروط
            </h2>
            <p>
              يحتفظ متجر النور بحق تحديث هذه الشروط والأحكام عند الحاجة، وتصبح التعديلات سارية المفعول فور نشرها على هذه الصفحة دون أثر رجعي على الطلبات المؤكدة مسبقاً.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
