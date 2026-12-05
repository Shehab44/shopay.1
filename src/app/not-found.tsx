import Link from "next/link";
import { Home, Search, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-20" dir="rtl">
      <div className="max-w-lg w-full bg-white rounded-lg border border-[#EAE4DC] p-8 md:p-10 text-center">
        <div className="w-14 h-14 rounded-lg bg-[#FAF7F2] border border-[#EAE4DC] text-[#5C4033] flex items-center justify-center mx-auto mb-5">
          <Compass className="w-7 h-7" />
        </div>

        <div className="inline-block bg-[#FAF7F2] border border-[#EAE4DC] text-[#B87333] font-extrabold text-xs px-3 py-1 rounded-md mb-3 tabular-nums">
          خطأ 404
        </div>

        <h1 className="text-2xl md:text-3xl font-extrabold text-[#1C1917] mb-3">
          الصفحة غير موجودة
        </h1>

        <p className="text-[#57534E] leading-relaxed mb-7 text-sm">
          عذراً، الرابط الذي تحاول الوصول إليه غير متوفر أو تم نقل الصنف أو تعديله. يمكنك العودة إلى الصفحة الرئيسية أو البحث مباشرة في متجر شركة النور.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <Link
            href="/"
            className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-[#5C4033] hover:bg-[#463026] text-white font-bold text-sm transition-colors inline-flex items-center justify-center gap-2"
          >
            <Home className="w-4 h-4" />
            <span>العودة للرئيسية</span>
          </Link>

          <Link
            href="/search"
            className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#EAE4DC] hover:border-[#5C4033] text-[#1C1917] font-bold text-sm transition-colors inline-flex items-center justify-center gap-2"
          >
            <Search className="w-4 h-4 text-[#5C4033]" />
            <span>البحث عن منتجات</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
