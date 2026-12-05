"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Home, Search } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error boundary caught:", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-shopay-gray-light/40 flex items-center justify-center px-4 py-20" dir="rtl">
      <div className="max-w-lg w-full bg-shopay-white rounded-3xl border border-shopay-gray-light shadow-sm p-8 md:p-12 text-center">
        <div className="w-20 h-20 rounded-2xl bg-amber-400/20 text-shopay-black flex items-center justify-center mx-auto mb-6">
          <AlertTriangle className="w-10 h-10 text-amber-500" />
        </div>

        <h1 className="text-3xl font-black text-shopay-black mb-3">
          حدث خطأ غير متوقع
        </h1>

        <p className="text-shopay-black/60 leading-relaxed mb-8 text-sm md:text-base">
          نعتذر عن هذا الخلل المؤقت أثناء تحميل الصفحة. يمكنك إعادة المحاولة الآن أو العودة إلى الرئيسية لتكملة التسوق في SHOPAY.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="w-full sm:w-auto px-6 py-3 rounded-full bg-shopay-purple hover:bg-shopay-black text-shopay-white font-bold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
            <span>إعادة المحاولة</span>
          </button>

          <Link
            href="/"
            className="w-full sm:w-auto px-6 py-3 rounded-full bg-shopay-gray-light hover:bg-shopay-black/10 text-shopay-black font-bold transition-colors inline-flex items-center justify-center gap-2"
          >
            <Home className="w-5 h-5" />
            <span>الرئيسية</span>
          </Link>

          <Link
            href="/search"
            className="w-full sm:w-auto px-6 py-3 rounded-full border border-shopay-purple/30 text-shopay-purple hover:bg-shopay-purple/5 font-bold transition-colors inline-flex items-center justify-center gap-2"
          >
            <Search className="w-5 h-5" />
            <span>البحث</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
