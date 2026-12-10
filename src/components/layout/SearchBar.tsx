"use client";

import { Suspense, useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, Loader2, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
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
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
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
        const res = await fetch(`/api/search/suggestions?q=${encodeURIComponent(query.trim())}`);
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
      <form onSubmit={handleSearch} noValidate className="relative">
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
          className="w-full bg-[#F7F3EF] hover:bg-[#F3EDE7] focus:bg-white text-[#1C1917] placeholder:text-stone-400 text-sm px-4 py-2.5 pr-11 pl-9 rounded-full border border-stone-200/80 focus:border-[#5C4033]/50 focus:outline-none focus:ring-2 focus:ring-[#5C4033]/15 transition-all"
        />
        <button
          type="submit"
          aria-label="تنفيذ البحث"
          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#5C4033]/75 hover:text-[#5C4033] transition-colors cursor-pointer"
        >
          {isLoading ? (
            <Loader2 className="w-[18px] h-[18px] animate-spin" />
          ) : (
            <Search className="w-[18px] h-[18px]" />
          )}
        </button>

        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setSuggestions([]);
              setIsOpen(false);
            }}
            aria-label="مسح البحث"
            className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-[#1C1917] p-0.5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </form>

      {/* Auto-complete Dropdown */}
      {isOpen && query.trim().length > 0 && (
        <div className="absolute top-full mt-2 w-full bg-white rounded-2xl shadow-xl border border-stone-100 overflow-hidden z-[90]">
          {suggestions.length > 0 ? (
            <ul className="py-1.5 max-h-[360px] overflow-y-auto">
              {suggestions.map((product) => (
                <li key={product.id}>
                  <Link
                    href={`/product/${product.matCode}`}
                    onClick={handleSuggestionClick}
                    className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#F7F3EF]/80 transition-colors"
                  >
                    {product.mainImageUrl ? (
                      <div className="relative w-10 h-10 rounded-lg overflow-hidden flex-shrink-0 bg-[#F7F3EF] border border-stone-100">
                        <Image
                          src={product.mainImageUrl}
                          alt={product.nameAr}
                          fill
                          className="object-cover"
                        />
                      </div>
                    ) : (
                      <div className="w-10 h-10 rounded-lg flex-shrink-0 bg-[#F7F3EF] flex items-center justify-center">
                        <Search className="w-4 h-4 text-stone-400" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[#1C1917] truncate">
                        {product.nameAr}
                      </p>
                      <p className="text-xs text-stone-400">{product.matCode}</p>
                    </div>
                    <div className="text-sm font-extrabold text-[#5C4033] shrink-0">
                      {CURRENCY_SYMBOL}
                      {product.price}
                    </div>
                  </Link>
                </li>
              ))}
              <li className="border-t border-stone-100 mt-1">
                <button
                  type="button"
                  onClick={handleSearch}
                  className="w-full text-center px-4 py-2.5 text-sm text-[#B87333] hover:bg-[#F7F3EF] font-bold transition-colors cursor-pointer"
                >
                  عرض جميع نتائج &quot;{query}&quot;
                </button>
              </li>
            </ul>
          ) : (
            <div className="px-4 py-6 text-center text-sm text-stone-400">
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
      <div className="relative">
        <input
          type="text"
          readOnly
          placeholder="ابحث عن منتج، قسم، أو رمز..."
          aria-label="ابحث عن المنتجات"
          className="w-full bg-[#F7F3EF] text-[#1C1917] placeholder:text-stone-400 text-sm px-4 py-2.5 pr-11 rounded-full border border-stone-200/80 focus:outline-none"
        />
        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#5C4033]/70 pointer-events-none">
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
