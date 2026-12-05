import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "الشروط والأحكام | SHOPAY",
  description:
    "الشروط والأحكام المنظمة لاستخدام متجر SHOPAY (شركة النور — البقاع / عنجر، لبنان) وتثبيت الأسعار وتوافر المخزون.",
};

export default function TermsPage() {
  return (
    <div className="bg-shopay-white min-h-screen py-12 md:py-20">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="text-center mb-10">
          <span className="inline-block bg-shopay-purple/10 text-shopay-purple text-xs font-extrabold px-3 py-1 rounded-full mb-3">
            شركة النور — البقاع / عنجر، لبنان
          </span>
          <h1 className="text-3xl md:text-5xl font-black text-shopay-black mb-4">
            الشروط <span className="text-shopay-purple">والأحكام</span>
          </h1>
          <p className="text-shopay-black/60 max-w-2xl mx-auto">
            باستخدامك لمتجر SHOPAY أو إتمام أي طلب عبره، فإنك توافق على الالتزام بالشروط والأحكام التالية المنظمة للعلاقة التجارية.
          </p>
        </div>

        <div className="bg-shopay-white border border-shopay-gray-light rounded-3xl p-6 md:p-10 shadow-sm text-shopay-black/80 space-y-8 leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-xl md:text-2xl font-bold text-shopay-black border-b border-shopay-gray-light pb-2">
              1. نطاق الخدمة وهوية المتجر
            </h2>
            <p>
              متجر <strong>SHOPAY</strong> هو المنصة الإلكترونية الرسمية لـ <strong>شركة النور</strong> (المقر الرئيسي: البقاع / عنجر، لبنان)، ويعمل في مجال تجارة الجملة والمفرق للأدوات المنزلية والكهربائية والطاقة ومستلزمات العائلة كافة ضمن الأراضي اللبنانية.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl md:text-2xl font-bold text-shopay-black border-b border-shopay-gray-light pb-2">
              2. التسعير وتثبيت الأسعار عند تأكيد الطلب
            </h2>
            <ul className="list-disc list-inside space-y-2 mr-2">
              <li>تُعرض جميع الأسعار بالدولار الأمريكي (USD) ويتم تحديثها دورياً بما يتماشى مع لوائح الأسعار الفعلية في مستودعاتنا.</li>
              <li>
                <strong>تثبيت السعر:</strong> يتم تثبيت سعر القطعة والإجمالي النهائي للطلب لحظة <strong>تأكيد الطلب وتسجيله</strong> في النظام، ولا يتأثر طلبك المؤكد بأي تغيير لاحق في الأسعار.
              </li>
              <li>في حال وجود خطأ تقني واضح وغير منطقي في تسعير أحد المنتجات، تحتفظ إدارة المتجر بحق التواصل مع الزبون قبل الشحن لتصحيح السعر أو إلغاء الصنف المعني.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl md:text-2xl font-bold text-shopay-black border-b border-shopay-gray-light pb-2">
              3. توافر المخزون والكميات
            </h2>
            <ul className="list-disc list-inside space-y-2 mr-2">
              <li>تتم مزامنة الكميات المتوفرة بشكل دوري ومباشر مع مستودعات شركة النور لضمان أعلى دقة ممكنة.</li>
              <li>في حالات نادرة من تزامن الطلبات على آخر قطعة متبقية في المستودع، يتم إبلاغ الزبون فوراً لتعديل الطلب أو استبدال الصنف أو إلغائه دون أي التزام مالي عليه.</li>
              <li>الأصناف التي تحمل شارة <strong>&quot;نفد من المخزون&quot;</strong> غير متاحة للطلب المباشر ويمكن الاستفسار عن موعد توفرها عبر واتساب.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl md:text-2xl font-bold text-shopay-black border-b border-shopay-gray-light pb-2">
              4. دقة البيانات وتأكيد الطلبات
            </h2>
            <p>
              يلتزم الزبون بإدخال بيانات صحيحة ومكتملة (الاسم، رقم الهاتف اللبناني الصحيح، المدينة، والعنوان التفصيلي) لتجنب تأخر أو فشل التوصيل. يحق لفريق المتجر التواصل هاتفياً أو عبر واتساب لتأكيد الطلبات قبل تسليمها لشركة الشحن.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl md:text-2xl font-bold text-shopay-black border-b border-shopay-gray-light pb-2">
              5. الشحن والإرجاع والخصوصية
            </h2>
            <p>
              تخضع عمليات الشحن والاستبدال وحماية البيانات لسياساتنا التفصيلية الموضحة في صفحات{" "}
              <Link href="/shipping-policy" className="text-shopay-purple font-bold hover:underline">
                سياسة الشحن والتوصيل
              </Link>
              ،{" "}
              <Link href="/return-policy" className="text-shopay-purple font-bold hover:underline">
                سياسة الاستبدال والإرجاع
              </Link>
              ، و{" "}
              <Link href="/privacy-policy" className="text-shopay-purple font-bold hover:underline">
                سياسة الخصوصية
              </Link>
              .
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl md:text-2xl font-bold text-shopay-black border-b border-shopay-gray-light pb-2">
              6. تعديل الشروط
            </h2>
            <p>
              تحتفظ شركة النور بحق تحديث هذه الشروط والأحكام عند الحاجة، وتصبح التعديلات سارية المفعول فور نشرها على هذه الصفحة دون أثر رجعي على الطلبات المؤكدة مسبقاً.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
