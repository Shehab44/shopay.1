import Accordion from "@/components/faq/Accordion";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "الأسئلة الشائعة",
  description:
    "إجابات على الأسئلة الشائعة حول الطلبات، الشحن والتوصيل، الاستبدال والإرجاع، وطرق الدفع في متجر النور.",
  alternates: {
    canonical: "/faq",
  },
};

const faqData = [
  {
    category: "الطلبات والشحن",
    items: [
      {
        q: "كم يستغرق توصيل الطلب داخل لبنان؟",
        a: "يتم تجهيز الطلبات يومياً من مستودعات متجر النور في البقاع / عنجر. التوصيل داخل البقاع يستغرق 24 إلى 48 ساعة، ولبيروت وجبل لبنان 1 إلى 3 أيام عمل، وللشمال والجنوب 2 إلى 4 أيام عمل.",
      },
      {
        q: "كيف يمكنني تتبع طلبي؟",
        a: "يمكنك تتبع حالة طلبك في أي وقت عبر صفحة «تتبع طلبك» بإدخال رقم الطلب ورقم الهاتف اللبناني، أو من داخل قسم «حسابي».",
      },
    ],
  },
  {
    category: "الاستبدال والإرجاع",
    items: [
      {
        q: "ما هي شروط استبدال أو إرجاع منتج؟",
        a: "يمكن طلب الاستبدال خلال 3 أيام للعيب المصنعي أو 7 أيام حسب الرغبة، بشرط أن يكون المنتج بحالته الأصلية غير مستخدم وضمن غلافه الأصلي مع إبراز رقم الطلب.",
      },
      {
        q: "ماذا أفعل عند وجود كسر أو نقص عند الاستلام؟",
        a: "يرجى فحص الطرد عند الاستلام والتواصل معنا عبر واتساب خلال 24 ساعة مع صورة للمنتج ورقم الطلب لنقوم بمعالجة الأمر فوراً.",
      },
    ],
  },
  {
    category: "الدفع والطلبات الكبيرة والتجهيزات",
    items: [
      {
        q: "ما هي طريقة الدفع المعتمدة؟",
        a: "الدفع نقداً عند الاستلام (Cash on Delivery) بالدولار الأمريكي عند تسليم الطلب من مندوب التوصيل.",
      },
      {
        q: "هل تتوفر ترتيبات خاصة للطلبات الكبيرة وتجهيزات المنازل؟",
        a: "نعم، تواصل معنا مباشرة عبر واتساب أو صفحة تواصل معنا لتنسيق الطلبات الكبيرة وتجهيزات المنازل وتزويدك بأفضل العروض المتاحة.",
      },
    ],
  },
];

export default function FAQPage() {
  return (
    <div className="min-h-screen py-12 md:py-16">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="text-center mb-12">
          <h1 className="text-3xl md:text-4xl font-extrabold text-[#1C1917] mb-3">
            الأسئلة <span className="text-[#5C4033]">الشائعة</span>
          </h1>
          <p className="text-[#57534E] text-base max-w-2xl mx-auto">
            إجابات واضحة على أكثر الأسئلة شيوعاً حول التسوق والشحن والضمان لدى متجر النور.
          </p>
        </div>

        <div className="space-y-6">
          {faqData.map((section, idx) => (
            <section
              key={idx}
              className="bg-white border border-[#EAE4DC] rounded-lg p-6"
            >
              <h2 className="text-lg font-bold text-[#1C1917] mb-4 border-b border-[#EAE4DC] pb-3">
                {section.category}
              </h2>
              <div>
                {section.items.map((item, itemIdx) => (
                  <Accordion key={itemIdx} question={item.q} answer={item.a} />
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-10 bg-white border border-[#EAE4DC] rounded-lg p-7 text-center">
          <h3 className="text-lg font-bold text-[#1C1917] mb-2">لم تجد إجابة لسؤالك؟</h3>
          <p className="text-sm text-[#57534E] mb-5">
            فريق خدمة العملاء في متجر النور جاهز للرد على استفساراتك.
          </p>
          <a
            href="/contact"
            className="inline-block bg-[#5C4033] hover:bg-[#463026] text-white px-7 py-2.5 rounded-lg font-bold text-sm transition-colors"
          >
            تواصل معنا
          </a>
        </div>
      </div>
    </div>
  );
}
