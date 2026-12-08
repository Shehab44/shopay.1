"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  User,
  Package,
  MapPin,
  Heart,
  Settings,
  LogOut,
} from "lucide-react";
import { signOut } from "next-auth/react";

interface AccountSidebarUser {
  name?: string | null;
  phone?: string | null;
  email?: string | null;
}

export default function AccountSidebar({ user }: { user: AccountSidebarUser }) {
  const pathname = usePathname();

  const navItems = [
    { name: "لوحة التحكم", href: "/account", icon: User, exact: true },
    { name: "طلباتي", href: "/account/orders", icon: Package, exact: false },
    {
      name: "العناوين المحفوظة",
      href: "/account/addresses",
      icon: MapPin,
      exact: false,
    },
    { name: "المفضلة", href: "/account/wishlist", icon: Heart, exact: false },
    {
      name: "إعدادات الحساب",
      href: "/account/settings",
      icon: Settings,
      exact: false,
    },
  ];

  return (
    <div className="w-full md:w-64 shrink-0">
      <div className="rounded-2xl bg-white border border-stone-200/80 p-4 shadow-[0_2px_12px_rgba(28,25,23,0.03)]">
        <div className="flex items-center gap-3.5 p-3.5 rounded-xl bg-[#FAF6F2] border border-stone-200/70 mb-3">
          <div className="w-11 h-11 bg-[#5C4033] text-white rounded-full flex items-center justify-center font-extrabold text-lg shrink-0">
            {user.name ? user.name.charAt(0).toUpperCase() : "ع"}
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-extrabold text-sm text-[#1C1917] truncate">
              {user.name || "العميل"}
            </div>
            {user.email ? (
              <div
                className="text-[11px] text-[#57534E] truncate text-left"
                dir="ltr"
              >
                {user.email}
              </div>
            ) : (
              user.phone && (
                <div
                  className="text-[11px] text-[#57534E] truncate text-left font-mono"
                  dir="ltr"
                >
                  {user.phone}
                </div>
              )
            )}
          </div>
        </div>

        <nav className="flex flex-col space-y-1">
          {navItems.map((item) => {
            const isActive = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-colors ${
                  isActive
                    ? "bg-[#5C4033] text-white"
                    : "text-[#57534E] hover:bg-[#FAF6F2] hover:text-[#1C1917]"
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? "text-[#E5B887]" : "text-[#B87333]"
                  }`}
                />
                <span>{item.name}</span>
              </Link>
            );
          })}

          <div className="pt-2.5 mt-2.5 border-t border-stone-100">
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/" })}
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-red-600/80 hover:bg-red-50 hover:text-red-700 transition-colors w-full font-bold cursor-pointer"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>تسجيل الخروج</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}
