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
    <div className="min-h-screen flex items-center justify-center px-4 py-20" dir="rtl">
      <div className="max-w-lg w-full bg-white rounded-lg border border-[#EAE4DC] p-8 md:p-10 text-center">
        <div className="w-14 h-14 rounded-lg bg-[#FAF7F2] border border-[#EAE4DC] text-[#B87333] flex items-center justify-center mx-auto mb-5">
          <AlertTriangle className="w-7 h-7" />
        </div>

        <h1 className="text-2xl font-extrabold text-[#1C1917] mb-3">
          حدث خطأ غير متوقع
        </h1>

        <p className="text-[#57534E] leading-relaxed mb-7 text-sm">
          نعتذر عن هذا الخلل المؤقت أثناء تحميل الصفحة. يمكنك إعادة المحاولة الآن أو العودة إلى الرئيسية لمتابعة التسوق في شركة النور.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => reset()}
            className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-[#5C4033] hover:bg-[#463026] text-white font-bold text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>إعادة المحاولة</span>
          </button>

          <Link
            href="/"
            className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#EAE4DC] hover:border-[#5C4033] text-[#1C1917] font-bold text-sm transition-colors inline-flex items-center justify-center gap-2"
          >
            <Home className="w-4 h-4" />
            <span>الرئيسية</span>
          </Link>

          <Link
            href="/search"
            className="w-full sm:w-auto px-5 py-2.5 rounded-lg border border-[#EAE4DC] text-[#5C4033] hover:bg-[#FAF7F2] font-bold text-sm transition-colors inline-flex items-center justify-center gap-2"
          >
            <Search className="w-4 h-4" />
            <span>البحث</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
