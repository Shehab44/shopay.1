"use client";

import { Suspense, useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, Loader2, X, Package } from "lucide-react";
import Link from "next/link";
import ProductImage from "@/components/ui/ProductImage";
import { CURRENCY_SYMBOL } from "@/lib/constants";

interface Suggestion {
  id: number;
  nameAr: string;
  matCode: string;
  price: number;
  mainImageUrl: string | null;
}

function SearchBarInner({ className = "" }: { className?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    const fetchSuggestions = async () => {
      if (!query.trim()) {
        setSuggestions([]);
        setIsOpen(false);
        return;
      }

      setIsLoading(true);
      try {
        const res = await fetch(
          `/api/search/suggestions?q=${encodeURIComponent(query.trim())}`
        );
        if (res.ok) {
          const data = await res.json();
          setSuggestions(data.products || []);
          setIsOpen(true);
        }
      } catch (error) {
        console.error("Failed to fetch suggestions:", error);
      } finally {
        setIsLoading(false);
      }
    };

    const debounceTimer = setTimeout(fetchSuggestions, 300);
    return () => clearTimeout(debounceTimer);
  }, [query]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setIsOpen(false);
    if (query.trim()) {
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
    } else {
      router.push(`/search`);
    }
  };

  const handleSuggestionClick = () => {
    setIsOpen(false);
  };

  return (
    <div className={`relative w-full ${className}`} ref={dropdownRef}>
      <form
        onSubmit={handleSearch}
        noValidate
        className="relative h-11 flex items-center rounded-full bg-[#F3EFEA] border border-transparent focus-within:bg-white focus-within:border-[#E7E0D8] focus-within:ring-2 focus-within:ring-[#5C4033]/20 transition-all duration-150"
      >
        <input
          name="q"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => {
            if (query.trim() && suggestions.length > 0) setIsOpen(true);
          }}
          placeholder="ابحث عن منتج، قسم، أو رمز..."
          aria-label="ابحث عن المنتجات"
          className={`w-full h-full bg-transparent text-[#1C1917] placeholder:text-[#57534E]/75 text-sm pr-5 rounded-full focus:outline-none ${
            query ? "pl-20" : "pl-12"
          }`}
        />

        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setSuggestions([]);
              setIsOpen(false);
            }}
            aria-label="مسح البحث"
            className="absolute left-11 top-1/2 -translate-y-1/2 text-[#57534E] hover:text-[#5C4033] p-1 rounded-full transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <button
          type="submit"
          aria-label="تنفيذ البحث"
          className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full inline-flex items-center justify-center text-[#5C4033] hover:bg-[#5C4033]/8 transition-colors cursor-pointer"
        >
          {isLoading ? (
            <Loader2 className="w-[18px] h-[18px] animate-spin" />
          ) : (
            <Search className="w-[18px] h-[18px]" />
          )}
        </button>
      </form>

      {/* Auto-complete Dropdown (always above Mega-Menu z-40) */}
      {isOpen && query.trim().length > 0 && (
        <div className="absolute top-full mt-2 inset-x-0 bg-white rounded-2xl shadow-xl shadow-[#5C4033]/12 border border-[#E7E0D8] overflow-hidden z-[70]">
          {suggestions.length > 0 ? (
            <ul className="py-1.5 max-h-[360px] overflow-y-auto">
              {suggestions.map((product) => (
                <li key={product.id}>
                  <Link
                    href={`/product/${product.matCode}`}
                    onClick={handleSuggestionClick}
                    className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#FAF6F2] transition-colors"
                  >
                    <div className="relative w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-[#FAF6F2] border border-[#E7E0D8]/80">
                      <ProductImage
                        matCode={product.matCode}
                        databaseImageUrl={product.mainImageUrl}
                        alt={product.nameAr}
                        fill
                        sizes="40px"
                        className="object-contain p-1"
                        fallbackIcon={
                          <Package className="w-4 h-4 text-[#5C4033]/40" />
                        }
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[#1C1917] truncate">
                        {product.nameAr}
                      </p>
                      <p className="text-xs text-[#57534E] font-mono">
                        {product.matCode}
                      </p>
                    </div>
                    <div className="text-sm font-extrabold text-[#5C4033] tabular-nums shrink-0">
                      {CURRENCY_SYMBOL}
                      {product.price}
                    </div>
                  </Link>
                </li>
              ))}
              <li className="border-t border-[#E7E0D8]/80 mt-1">
                <button
                  type="button"
                  onClick={handleSearch}
                  className="w-full text-center px-4 py-2.5 text-sm text-[#B87333] hover:bg-[#FAF6F2] font-bold transition-colors cursor-pointer"
                >
                  عرض جميع نتائج &quot;{query}&quot;
                </button>
              </li>
            </ul>
          ) : (
            <div className="px-4 py-6 text-center text-sm text-[#57534E]">
              لا توجد نتائج مطابقة لبحثك
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SearchBarFallback({ className = "" }: { className?: string }) {
  return (
    <div className={`relative w-full ${className}`}>
      <div className="relative h-11 flex items-center rounded-full bg-[#F3EFEA]">
        <input
          type="text"
          readOnly
          placeholder="ابحث عن منتج، قسم، أو رمز..."
          aria-label="ابحث عن المنتجات"
          className="w-full h-full bg-transparent text-[#1C1917] placeholder:text-[#57534E]/75 text-sm pr-5 pl-12 rounded-full focus:outline-none"
        />
        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5C4033]/75 pointer-events-none">
          <Search className="w-[18px] h-[18px]" />
        </span>
      </div>
    </div>
  );
}

export default function SearchBar({ className = "" }: { className?: string }) {
  return (
    <Suspense fallback={<SearchBarFallback className={className} />}>
      <SearchBarInner className={className} />
    </Suspense>
  );
}
