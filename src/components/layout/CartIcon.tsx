"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCartStore } from "@/lib/store/cartStore";
import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

export default function CartIcon() {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const items = useCartStore((state) => state.items);
  const itemCount = isClient
    ? items.reduce((total, item) => total + item.quantity, 0)
    : 0;

  return (
    <Link
      href="/cart"
      aria-label="سلة التسوق"
      className="relative inline-flex items-center gap-1.5 p-2 sm:px-2.5 sm:py-2 rounded-full text-[#1C1917] hover:text-[#5C4033] hover:bg-[#F7F3EF] transition-colors"
    >
      <span className="relative inline-flex">
        <ShoppingBag className="w-[22px] h-[22px]" />
        {itemCount > 0 && (
          <span className="absolute -top-2 -right-2 bg-[#B87333] text-white text-[10px] font-extrabold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1 leading-none shadow-xs">
            {itemCount > 99 ? "99+" : itemCount}
          </span>
        )}
      </span>
      <span className="hidden xl:inline text-xs font-bold">السلة</span>
    </Link>
  );
}
