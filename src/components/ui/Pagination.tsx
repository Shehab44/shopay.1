import Link from "next/link";

interface PaginationProps {
  totalPages: number;
  currentPage: number;
  createPageURL: (pageNumber: number | string) => string;
}

export default function Pagination({
  totalPages,
  currentPage,
  createPageURL,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const generatePagination = () => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    if (currentPage <= 3) {
      return [1, 2, 3, 4, "...", totalPages - 1, totalPages];
    }

    if (currentPage >= totalPages - 2) {
      return [
        1,
        2,
        "...",
        totalPages - 3,
        totalPages - 2,
        totalPages - 1,
        totalPages,
      ];
    }

    return [
      1,
      "...",
      currentPage - 1,
      currentPage,
      currentPage + 1,
      "...",
      totalPages,
    ];
  };

  const allPages = generatePagination();

  return (
    <nav
      aria-label="ترقيم الصفحات"
      className="flex flex-wrap items-center justify-center gap-1.5"
      dir="rtl"
    >
      {/* Previous Button */}
      {currentPage <= 1 ? (
        <span className="w-9 h-9 flex items-center justify-center rounded-lg border border-stone-200 text-stone-300 cursor-not-allowed bg-white">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m9 18 6-6-6-6" />
          </svg>
        </span>
      ) : (
        <Link
          href={createPageURL(currentPage - 1)}
          className="w-9 h-9 flex items-center justify-center rounded-lg border border-stone-200 bg-white hover:bg-[#FAF6F2] hover:border-[#B87333] text-[#1C1917] transition-colors"
          aria-label="الصفحة السابقة"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m9 18 6-6-6-6" />
          </svg>
        </Link>
      )}

      {/* Page Numbers */}
      {allPages.map((page, index) => {
        if (page === "...") {
          return (
            <span
              key={`ellipsis-${index}`}
              className="w-9 h-9 flex items-center justify-center text-stone-400 text-xs font-bold"
            >
              ...
            </span>
          );
        }

        const isActive = page === currentPage;

        return (
          <Link
            key={page}
            href={createPageURL(page)}
            className={`min-w-9 h-9 px-2.5 flex items-center justify-center rounded-lg text-xs sm:text-sm font-bold tabular-nums transition-colors ${
              isActive
                ? "bg-[#5C4033] text-white pointer-events-none shadow-xs"
                : "bg-white border border-stone-200 text-[#1C1917] hover:bg-[#FAF6F2] hover:border-[#B87333]"
            }`}
            aria-current={isActive ? "page" : undefined}
          >
            {page}
          </Link>
        );
      })}

      {/* Next Button */}
      {currentPage >= totalPages ? (
        <span className="w-9 h-9 flex items-center justify-center rounded-lg border border-stone-200 text-stone-300 cursor-not-allowed bg-white">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m15 18-6-6 6-6" />
          </svg>
        </span>
      ) : (
        <Link
          href={createPageURL(currentPage + 1)}
          className="w-9 h-9 flex items-center justify-center rounded-lg border border-stone-200 bg-white hover:bg-[#FAF6F2] hover:border-[#B87333] text-[#1C1917] transition-colors"
          aria-label="الصفحة التالية"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m15 18-6-6 6-6" />
          </svg>
        </Link>
      )}
    </nav>
  );
}
