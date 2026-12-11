import type { Metadata } from "next";
import Link from "next/link";
import { Truck, Clock, Banknote, MapPin } from "lucide-react";

export const metadata: Metadata = {
  title: "سياسة الشحن والتوصيل",
  description:
    "تفاصيل الشحن والتوصيل إلى جميع المناطق اللبنانية والدفع عند الاستلام (COD) في متجر النور.",
  alternates: {
    canonical: "/shipping-policy",
  },
};

export default function ShippingPolicyPage() {
  return (
    <div className="min-h-screen py-12 md:py-16">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="text-center mb-10">
          <span className="inline-block bg-[#FAF7F2] border border-[#EAE4DC] text-[#5C4033] text-xs font-bold px-3 py-1 rounded-lg mb-3">
            متجر النور — لبنان / البقاع / عنجر / الطريق العام / بجانب حي الفردوس
          </span>
          <h1 className="text-3xl md:text-4xl font-extrabold text-[#1C1917] mb-3">
            سياسة <span className="text-[#5C4033]">الشحن والتوصيل</span>
          </h1>
          <p className="text-[#57534E] max-w-2xl mx-auto text-sm md:text-base">
            نغطي كافة المناطق اللبنانية عبر شركات ديليفري موثوقة انطلاقاً من مستودعاتنا في عنجر (البقاع) مع خدمة الدفع عند الاستلام.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-lg p-5 border border-[#EAE4DC] text-center">
            <Truck className="w-6 h-6 text-[#B87333] mx-auto mb-2" />
            <div className="font-bold text-[#1C1917] text-sm">تغطية شاملة للبنان</div>
            <div className="text-xs text-[#57534E] mt-1">كافة المحافظات والمناطق</div>
          </div>
          <div className="bg-white rounded-lg p-5 border border-[#EAE4DC] text-center">
            <Clock className="w-6 h-6 text-[#B87333] mx-auto mb-2" />
            <div className="font-bold text-[#1C1917] text-sm">تسليم سريع</div>
            <div className="text-xs text-[#57534E] mt-1">1 إلى 3 أيام عمل</div>
          </div>
          <div className="bg-white rounded-lg p-5 border border-[#EAE4DC] text-center">
            <Banknote className="w-6 h-6 text-[#B87333] mx-auto mb-2" />
            <div className="font-bold text-[#1C1917] text-sm">الدفع عند الاستلام (COD)</div>
            <div className="text-xs text-[#57534E] mt-1">ادفع نقداً عند وصول طلبك</div>
          </div>
        </div>

        <div className="bg-white border border-[#EAE4DC] rounded-lg p-6 md:p-10 text-[#57534E] space-y-7 leading-relaxed text-sm md:text-base">
          <section className="space-y-2.5">
            <h2 className="text-lg md:text-xl font-bold text-[#1C1917] border-b border-[#EAE4DC] pb-2 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[#B87333]" />
              <span>1. نطاق التوصيل عبر شركات الديليفري</span>
            </h2>
            <p>
              يتم تجهيز الطلبات يومياً من مستودعات <strong>متجر النور (لبنان / البقاع / عنجر / الطريق العام / بجانب حي الفردوس)</strong> وتسليمها إلى شركات الديليفري المعتمدة لتصل إلى باب منزلك أو متجرك في جميع المناطق اللبنانية: البقاع، بيروت، جبل لبنان، الشمال، الجنوب، والنبطية.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg md:text-xl font-bold text-[#1C1917] border-b border-[#EAE4DC] pb-2">
              2. مدة التسليم المتوقعة
            </h2>
            <ul className="list-disc list-inside space-y-2 mr-2">
              <li><strong>البقاع وعنجر والمناطق المجاورة:</strong> خلال <strong>24 إلى 48 ساعة</strong> عمل.</li>
              <li><strong>بيروت وجبل لبنان:</strong> خلال <strong>1 إلى 3 أيام عمل</strong> من تاريخ تأكيد الطلب.</li>
              <li><strong>الشمال والجنوب والمناطق البعيدة:</strong> خلال <strong>2 إلى 4 أيام عمل</strong> وفق جدول شركة التوصيل.</li>
              <li><strong>الطلبات والطرود الكبيرة:</strong> يتم تنسيق شحن خاص وموعد تسليم مباشر مع الزبون.</li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg md:text-xl font-bold text-[#1C1917] border-b border-[#EAE4DC] pb-2">
              3. الدفع عند الاستلام (Cash on Delivery)
            </h2>
            <p>
              نوفّر خدمة <strong>الدفع نقداً عند الاستلام (COD)</strong> لكافة الطلبات؛ حيث تقوم بدفع قيمة الطلب مباشرة لمندوب التوصيل بعد استلام طردك. أما للطلبات الكبيرة جداً فقد يُطلب تأكيد مسبق حسب الاتفاق مع فريق المبيعات.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg md:text-xl font-bold text-[#1C1917] border-b border-[#EAE4DC] pb-2">
              4. رسوم التوصيل وتتبع الطلب
            </h2>
            <p>
              تظهر رسوم التوصيل بوضوح في السلة وصفحة إتمام الشراء. يمكنك متابعة حالة طلبك في أي لحظة عبر صفحة{" "}
              <Link href="/track-order" className="text-[#5C4033] font-bold hover:underline">
                تتبع طلبك
              </Link>{" "}
              باستخدام رقم الطلب ورقم الهاتف.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
