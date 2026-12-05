import type { Metadata } from "next";
import Link from "next/link";
import { Truck, Clock, Banknote, MapPin } from "lucide-react";

export const metadata: Metadata = {
  title: "سياسة الشحن والتوصيل | SHOPAY",
  description:
    "تفاصيل الشحن والتوصيل إلى جميع المناطق اللبنانية والدفع عند الاستلام (COD) في متجر SHOPAY — شركة النور.",
};

export default function ShippingPolicyPage() {
  return (
    <div className="bg-shopay-white min-h-screen py-12 md:py-20">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="text-center mb-10">
          <span className="inline-block bg-shopay-purple/10 text-shopay-purple text-xs font-extrabold px-3 py-1 rounded-full mb-3">
            شركة النور — البقاع / عنجر، لبنان
          </span>
          <h1 className="text-3xl md:text-5xl font-black text-shopay-black mb-4">
            سياسة <span className="text-shopay-purple">الشحن والتوصيل</span>
          </h1>
          <p className="text-shopay-black/60 max-w-2xl mx-auto">
            نغطي كافة المناطق اللبنانية عبر شركات ديليفري موثوقة انطلاقاً من مستودعاتنا في البقاع (عنجر) مع خدمة الدفع عند الاستلام.
          </p>
        </div>

        {/* Highlight Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
          <div className="bg-shopay-gray-light/60 rounded-2xl p-5 border border-shopay-gray-light text-center">
            <Truck className="w-8 h-8 text-shopay-purple mx-auto mb-2" />
            <div className="font-bold text-shopay-black text-sm">تغطية شاملة للبنان</div>
            <div className="text-xs text-shopay-black/60 mt-1">كافة المحافظات والمناطق</div>
          </div>
          <div className="bg-shopay-gray-light/60 rounded-2xl p-5 border border-shopay-gray-light text-center">
            <Clock className="w-8 h-8 text-shopay-purple mx-auto mb-2" />
            <div className="font-bold text-shopay-black text-sm">تسليم سريع</div>
            <div className="text-xs text-shopay-black/60 mt-1">1 إلى 3 أيام عمل</div>
          </div>
          <div className="bg-shopay-gray-light/60 rounded-2xl p-5 border border-shopay-gray-light text-center">
            <Banknote className="w-8 h-8 text-shopay-purple mx-auto mb-2" />
            <div className="font-bold text-shopay-black text-sm">الدفع عند الاستلام (COD)</div>
            <div className="text-xs text-shopay-black/60 mt-1">ادفع نقداً عند وصول طلبك</div>
          </div>
        </div>

        <div className="bg-shopay-white border border-shopay-gray-light rounded-3xl p-6 md:p-10 shadow-sm text-shopay-black/80 space-y-8 leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-xl md:text-2xl font-bold text-shopay-black border-b border-shopay-gray-light pb-2 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-shopay-purple" />
              <span>1. نطاق التوصيل عبر شركات الديليفري</span>
            </h2>
            <p>
              يتم تجهيز الطلبات يومياً من مستودعات <strong>شركة النور في البقاع / عنجر</strong> وتسليمها إلى شركات الديليفري المعتمدة لتصل إلى باب منزلك أو متجرك في جميع المناطق اللبنانية: البقاع، بيروت، جبل لبنان، الشمال، الجنوب، والنبطية.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl md:text-2xl font-bold text-shopay-black border-b border-shopay-gray-light pb-2">
              2. مدة التسليم المتوقعة
            </h2>
            <ul className="list-disc list-inside space-y-2 mr-2">
              <li><strong>البقاع وعنجر والمناطق المجاورة:</strong> خلال <strong>24 إلى 48 ساعة</strong> عمل.</li>
              <li><strong>بيروت وجبل لبنان:</strong> خلال <strong>1 إلى 3 أيام عمل</strong> من تاريخ تأكيد الطلب.</li>
              <li><strong>الشمال والجنوب والمناطق البعيدة:</strong> خلال <strong>2 إلى 4 أيام عمل</strong> وفق جدول شركة التوصيل.</li>
              <li><strong>طلبات الجملة والطرود الكبيرة (مثل الألواح والإنفرترات):</strong> يتم تنسيق شحن خاص وموعد تسليم مباشر مع الزبون.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl md:text-2xl font-bold text-shopay-black border-b border-shopay-gray-light pb-2">
              3. الدفع عند الاستلام (Cash on Delivery)
            </h2>
            <p>
              نوفّر خدمة <strong>الدفع نقداً عند الاستلام (COD)</strong> لكافة طلبات المفرق؛ حيث تقوم بدفع قيمة الطلب مباشرة لمندوب التوصيل بعد استلام طردك. أما لطلبات الجملة الكبيرة فقد يُطلب تأكيد مسبق أو عربون حسب الاتفاق مع قسم المبيعات.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl md:text-2xl font-bold text-shopay-black border-b border-shopay-gray-light pb-2">
              4. رسوم التوصيل وتتبع الطلب
            </h2>
            <p>
              تُحتسب كلفة التوصيل وفقاً للمنطقة وحجم/وزن الطرد بحسب تعرفة شركة الديليفري ويتم تأكيدها معك قبل الشحن. يمكنك متابعة حالة طلبك في أي لحظة دون الحاجة لتسجيل الدخول عبر صفحة{" "}
              <Link href="/track-order" className="text-shopay-purple font-bold hover:underline">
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
