import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "سياسة الاستبدال والإرجاع | SHOPAY",
  description:
    "سياسة الاستبدال والإرجاع المعتمدة في متجر SHOPAY (شركة النور — البقاع / عنجر، لبنان) لطلبات المفرق والجملة.",
};

export default function ReturnPolicyPage() {
  return (
    <div className="bg-shopay-white min-h-screen py-12 md:py-20">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="text-center mb-10">
          <span className="inline-block bg-shopay-purple/10 text-shopay-purple text-xs font-extrabold px-3 py-1 rounded-full mb-3">
            شركة النور — البقاع / عنجر، لبنان
          </span>
          <h1 className="text-3xl md:text-5xl font-black text-shopay-black mb-4">
            سياسة <span className="text-shopay-purple">الاستبدال والإرجاع</span>
          </h1>
          <p className="text-shopay-black/60 max-w-2xl mx-auto">
            نحرص في متجر SHOPAY التابع لشركة النور على رضا عملائنا في تجارة المفرق والجملة، ونضمن لك سياسة واضحة وعادلة للاستبدال والإرجاع.
          </p>
        </div>

        <div className="bg-shopay-white border border-shopay-gray-light rounded-3xl p-6 md:p-10 shadow-sm text-shopay-black/80 space-y-8 leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-xl md:text-2xl font-bold text-shopay-black border-b border-shopay-gray-light pb-2">
              1. الفحص عند الاستلام
            </h2>
            <p>
              يحق للزبون التأكد من مطابقة الطرد وعدد القطع وسلامة التغليف الخارجي فور الاستلام من مندوب شركة التوصيل. في حال وجود أي كسر ظاهر أو نقص في الكمية أو خطأ في الصنف المستلم، يرجى إبلاغ فريق خدمة العملاء خلال <strong>24 ساعة</strong> كحد أقصى مع إرفاق صورة واضحة للمنتج والفاتورة.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl md:text-2xl font-bold text-shopay-black border-b border-shopay-gray-light pb-2">
              2. مدة الاستبدال والإرجاع
            </h2>
            <ul className="list-disc list-inside space-y-2 mr-2">
              <li>
                <strong>العيب المصنعي أو الخطأ في التجهيز:</strong> يحق لك طلب الاستبدال أو الإرجاع خلال <strong>3 أيام عمل</strong> من تاريخ الاستلام، وتتحمل شركة النور كامل كلفة الشحن البديل عند ثبوت الخطأ أو العيب المصنعي.
              </li>
              <li>
                <strong>الاستبدال بناءً على رغبة الزبون:</strong> يُقبل خلال <strong>7 أيام</strong> من تاريخ الاستلام بشرط توفر الصنف البديل وتحمل الزبون كلفة التوصيل لدى شركة الديليفري.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl md:text-2xl font-bold text-shopay-black border-b border-shopay-gray-light pb-2">
              3. شروط حالة التغليف الأصلي
            </h2>
            <p>لقبول طلب الاستبدال أو الإرجاع، يجب أن تتوفر الشروط التالية مجتمعة:</p>
            <ul className="list-disc list-inside space-y-2 mr-2">
              <li>أن يكون المنتج بحالته الأصلية تماماً وغير مستخدم ولم يتعرض للتركيب أو التجربة الفعلية.</li>
              <li>إرجاع المنتج ضمن علبته وكرتونته الأصلية مع كامل الملحقات والكتيّبات والملصقات والباركود دون تلف.</li>
              <li>إبراز رقم الطلب أو الفاتورة الصادرة عن متجر SHOPAY.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl md:text-2xl font-bold text-shopay-black border-b border-shopay-gray-light pb-2">
              4. الاستثناءات وسوء الاستخدام
            </h2>
            <p>لا يشمل الاستبدال أو الإرجاع الحالات التالية:</p>
            <ul className="list-disc list-inside space-y-2 mr-2">
              <li>الأعطال أو الكسور الناتجة عن سوء الاستخدام، أو التوصيل الكهربائي الخاطئ، أو تقلب التيار الكهربائي للأجهزة الكهربائية والإنفرترات.</li>
              <li>مستحضرات التجميل، أدوات العناية الشخصية، وإكسسوارات الشعر بعد فتح الغلاف الواقي حفاظاً على السلامة الصحية.</li>
              <li>الأصناف التي تم قصّها أو تعديلها أو فتح تغليفها المصنعي المحكم (مثل الكابلات، الأقمشة، والمنتجات المختومة حرارياً).</li>
              <li>طلبات الجملة المخصصة بالكميات الكبيرة إلا في حال وجود عيب مصنعي مثبت عند الاستلام.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl md:text-2xl font-bold text-shopay-black border-b border-shopay-gray-light pb-2">
              5. آلية تقديم طلب الاستبدال
            </h2>
            <p>
              لتقديم طلب استبدال أو إرجاع، يرجى التواصل معنا مباشرة عبر صفحة{" "}
              <Link href="/contact" className="text-shopay-purple font-bold hover:underline">
                اتصل بنا
              </Link>{" "}
              أو عبر واتساب خدمة العملاء مع تزويدنا بـ <strong>رقم الطلب</strong> وصورة الصنف، وسيتم معالجة الطلب وتنسيق الاستلام معك بأسرع وقت ممكن.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
