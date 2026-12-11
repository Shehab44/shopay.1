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
      title="سلة التسوق"
      className="relative inline-flex items-center justify-center p-1.5 rounded-full text-[#5C4033] hover:text-[#B87333] hover:bg-[#FAF6F2] transition-colors duration-150"
    >
      <ShoppingBag className="w-5 h-5" />
      {itemCount > 0 && (
        <span className="absolute -top-1 -right-1 bg-[#B87333] text-white text-[10px] font-extrabold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1 leading-none shadow-xs tabular-nums">
          {itemCount > 99 ? "99+" : itemCount}
        </span>
      )}
    </Link>
  );
}
