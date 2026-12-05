import Link from "next/link";
import { Home, Search, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-shopay-gray-light/40 flex items-center justify-center px-4 py-20" dir="rtl">
      <div className="max-w-lg w-full bg-shopay-white rounded-3xl border border-shopay-gray-light shadow-sm p-8 md:p-12 text-center">
        <div className="w-20 h-20 rounded-2xl bg-shopay-purple/10 text-shopay-purple flex items-center justify-center mx-auto mb-6">
          <Compass className="w-10 h-10" />
        </div>

        <div className="inline-block bg-amber-400 text-shopay-black font-black text-sm px-4 py-1 rounded-full mb-4">
          خطأ 404
        </div>

        <h1 className="text-3xl md:text-4xl font-black text-shopay-black mb-3">
          الصفحة غير موجودة
        </h1>

        <p className="text-shopay-black/60 leading-relaxed mb-8 text-sm md:text-base">
          عذراً، الرابط الذي تحاول الوصول إليه غير متوفر أو تم نقل المنتج أو تعديله. يمكنك العودة إلى الصفحة الرئيسية أو البحث مباشرة في متجر SHOPAY.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/"
            className="w-full sm:w-auto px-6 py-3 rounded-full bg-shopay-purple hover:bg-shopay-black text-shopay-white font-bold transition-colors inline-flex items-center justify-center gap-2"
          >
            <Home className="w-5 h-5" />
            <span>العودة للرئيسية</span>
          </Link>

          <Link
            href="/search"
            className="w-full sm:w-auto px-6 py-3 rounded-full bg-shopay-gray-light hover:bg-amber-400/20 text-shopay-black font-bold transition-colors inline-flex items-center justify-center gap-2"
          >
            <Search className="w-5 h-5 text-shopay-purple" />
            <span>البحث عن منتجات</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
