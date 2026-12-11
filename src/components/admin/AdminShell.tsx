/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import {
  Menu,
  X,
  LayoutDashboard,
  Package,
  ShoppingBag,
  Settings,
  Users,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Share2,
  LogOut,
  Mail,
  ExternalLink,
} from "lucide-react";
import {
  ROLE_LABELS_AR,
  StaffRole,
  canAccessAdminPage,
  isStaffRole,
  normalizeRole,
} from "@/lib/roles";
import BrandLogo from "@/components/BrandLogo";

interface AdminShellProps {
  children: React.ReactNode;
  pendingOrdersCount: number;
  unreadMessagesCount: number;
  serverUser: {
    fullName: string;
    email: string | null;
    role: StaffRole;
  } | null;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeKey?: "orders" | "messages";
}

const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "لوحة القيادة", icon: LayoutDashboard },
  { href: "/admin/products", label: "المنتجات", icon: Package },
  { href: "/admin/orders", label: "الطلبات", icon: ShoppingBag, badgeKey: "orders" },
  { href: "/admin/messages", label: "رسائل الزبائن", icon: Mail, badgeKey: "messages" },
  { href: "/admin/categories", label: "الأقسام", icon: Layers },
  { href: "/admin/homepage", label: "تصميم الرئيسية", icon: LayoutTemplate },
  { href: "/admin/banners", label: "البانرات", icon: ImageIcon },
  { href: "/admin/social", label: "معرض السوشيال", icon: Share2 },
  { href: "/admin/users", label: "الموظفون", icon: Users },
  { href: "/admin/settings", label: "الإعدادات", icon: Settings },
];

function getPageTitle(pathname: string, role: StaffRole | null): string {
  if (pathname === "/admin") return "لوحة القيادة";
  if (pathname.startsWith("/admin/products")) {
    return role === "PHOTOGRAPHER" ? "استوديو التصوير" : "المنتجات والتسعير";
  }
  if (pathname.startsWith("/admin/orders")) return "الطلبات";
  if (pathname.startsWith("/admin/messages")) return "رسائل الزبائن والمشتركون";
  if (pathname.startsWith("/admin/categories")) return "الأقسام";
  if (pathname.startsWith("/admin/homepage")) return "تصميم الصفحة الرئيسية";
  if (pathname.startsWith("/admin/banners")) return "البانرات";
  if (pathname.startsWith("/admin/social")) return "معرض السوشيال ميديا";
  if (pathname.startsWith("/admin/users")) return "الموظفون والصلاحيات";
  if (pathname.startsWith("/admin/settings")) return "إعدادات المتجر";
  return "لوحة الإدارة — ALNOOR STORE";
}

export default function AdminShell({
  children,
  pendingOrdersCount,
  unreadMessagesCount,
  serverUser,
}: AdminShellProps) {
  const pathname = usePathname();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { data: session } = useSession();

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  const sessionRole = normalizeRole((session?.user as any)?.role);
  const currentRole: StaffRole | null =
    serverUser?.role || (isStaffRole(sessionRole) ? sessionRole : null);

  const displayName =
    serverUser?.fullName || session?.user?.name || serverUser?.email || "موظف";

  const visibleNavItems = currentRole
    ? NAV_ITEMS.filter((item) => canAccessAdminPage(currentRole, item.href))
    : [];

  const pageTitle = getPageTitle(pathname, currentRole);

  const getBadgeCount = (key?: "orders" | "messages"): number => {
    if (key === "orders") return pendingOrdersCount;
    if (key === "messages") return unreadMessagesCount;
    return 0;
  };

  return (
    <div className="flex h-screen bg-transparent text-[#1C1917] overflow-hidden font-sans" dir="rtl">
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-[#1C1917]/30 z-40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Flat High-Density ALNOOR STORE Enterprise Sidebar */}
      <aside
        className={`fixed inset-y-0 right-0 z-50 w-56 bg-white border-l border-[#EAE4DC] flex flex-col shrink-0 transition-transform duration-150 lg:relative lg:translate-x-0 ${
          isSidebarOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="h-14 px-4 border-b border-[#EAE4DC] flex items-center justify-between shrink-0">
          <Link
            href={currentRole === "PHOTOGRAPHER" ? "/admin/products" : "/admin"}
            onClick={() => setIsSidebarOpen(false)}
            className="flex items-center group"
            aria-label="ALNOOR STORE"
          >
            <BrandLogo size="sm" theme="light" />
          </Link>

          <button
            type="button"
            onClick={() => setIsSidebarOpen(false)}
            aria-label="إغلاق القائمة"
            className="lg:hidden p-1 rounded-md text-[#57534E] hover:bg-[#FAF7F2] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 px-2.5 py-3 space-y-0.5 overflow-y-auto">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            const badgeCount = getBadgeCount(item.badgeKey);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsSidebarOpen(false)}
                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-md text-[13px] transition-colors ${
                  isActive
                    ? "bg-[var(--brand-primary)] text-white font-semibold"
                    : "text-[#57534E] hover:bg-[#FAF7F2] hover:text-[#1C1917] font-medium"
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? "text-white" : "text-[#B87333]"
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>

                {badgeCount > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-[4px] text-[11px] font-bold tabular-nums leading-none shrink-0 ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-[#FAF7F2] text-[#5C4033] border border-[#EAE4DC]"
                    }`}
                  >
                    {badgeCount > 99 ? "99+" : badgeCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-2.5 border-t border-[#EAE4DC] space-y-0.5 shrink-0">
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setIsSidebarOpen(false)}
            className="flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium text-[#57534E] hover:bg-[#FAF7F2] hover:text-[#1C1917] transition-colors"
          >
            <span>معاينة المتجر</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#57534E]" />
          </Link>

          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/admin/login" })}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs font-medium text-[#57534E] hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-14 bg-white border-b border-[#EAE4DC] px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0 sticky top-0 z-30">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              aria-label="فتح القائمة"
              className="lg:hidden p-1.5 rounded-md border border-[#EAE4DC] text-[#57534E] hover:bg-[#FAF7F2] cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="text-sm sm:text-base font-bold text-[#1C1917] truncate">
              {pageTitle}
            </h1>
          </div>

          {currentRole && (
            <div className="flex items-center gap-2 shrink-0">
              <span className="hidden sm:inline text-xs font-semibold text-[#1C1917] max-w-[160px] truncate">
                {displayName}
              </span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md border border-[#EAE4DC] bg-[#FAF7F2] text-[#5C4033]">
                {ROLE_LABELS_AR[currentRole]}
              </span>
            </div>
          )}
        </header>

        <main className="flex-1 overflow-y-auto">
          <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-5">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
