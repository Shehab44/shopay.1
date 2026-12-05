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
  UploadCloud,
  Settings,
  Users,
  Image as ImageIcon,
  Layers,
  LogOut,
  Mail,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import {
  ROLE_LABELS_AR,
  StaffRole,
  canAccessAdminPage,
  isStaffRole,
  normalizeRole,
} from "@/lib/roles";

interface AdminShellProps {
  children: React.ReactNode;
  pendingOrdersCount: number;
  unreadMessagesCount: number;
  lastSyncedAt: string | null;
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
  { href: "/admin/banners", label: "البانرات", icon: ImageIcon },
  { href: "/admin/import", label: "استيراد الأسعار", icon: UploadCloud },
  { href: "/admin/users", label: "الموظفون والصلاحيات", icon: Users },
  { href: "/admin/settings", label: "إعدادات المتجر", icon: Settings },
];

function getPageTitle(pathname: string): string {
  if (pathname === "/admin") return "لوحة القيادة";
  if (pathname.startsWith("/admin/products")) return "إدارة المنتجات";
  if (pathname.startsWith("/admin/orders")) return "إدارة الطلبات";
  if (pathname.startsWith("/admin/messages")) return "رسائل الزبائن";
  if (pathname.startsWith("/admin/categories")) return "إدارة الأقسام";
  if (pathname.startsWith("/admin/banners")) return "البانرات الإعلانية";
  if (pathname.startsWith("/admin/import")) return "استيراد ومزامنة الأسعار";
  if (pathname.startsWith("/admin/users")) return "الموظفون والصلاحيات";
  if (pathname.startsWith("/admin/settings")) return "إعدادات المتجر";
  return "لوحة الإدارة";
}

function formatSyncStatus(isoString: string | null): {
  label: string;
  isRecent: boolean;
  hasSynced: boolean;
} {
  if (!isoString) {
    return { label: "مزامنة المنارة: بانتظار أول مزامنة", isRecent: false, hasSynced: false };
  }
  const date = new Date(isoString);
  if (isNaN(date.getTime())) {
    return { label: "مزامنة المنارة: غير متوفر", isRecent: false, hasSynced: false };
  }
  const diffMin = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60000));
  if (diffMin < 2) {
    return { label: "المنارة: متزامن الآن", isRecent: true, hasSynced: true };
  }
  if (diffMin < 60) {
    return { label: `المنارة: منذ ${diffMin} د`, isRecent: true, hasSynced: true };
  }
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) {
    return { label: `المنارة: منذ ${diffHours} س`, isRecent: false, hasSynced: true };
  }
  const formatted = date.toLocaleDateString("ar-LB", { month: "short", day: "numeric" });
  return { label: `المنارة: ${formatted}`, isRecent: false, hasSynced: true };
}

export default function AdminShell({
  children,
  pendingOrdersCount,
  unreadMessagesCount,
  lastSyncedAt,
  serverUser,
}: AdminShellProps) {
  const pathname = usePathname();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { data: session } = useSession();

  // Render isolated staff login screen without dashboard shell
  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  const sessionRole = normalizeRole((session?.user as any)?.role);
  const currentRole: StaffRole | null =
    serverUser?.role || (isStaffRole(sessionRole) ? sessionRole : null);

  const displayName =
    serverUser?.fullName || session?.user?.name || serverUser?.email || "موظف";
  const initialChar = displayName.trim().charAt(0) || "م";

  const visibleNavItems = currentRole
    ? NAV_ITEMS.filter((item) => canAccessAdminPage(currentRole, item.href))
    : [];

  const syncInfo = formatSyncStatus(lastSyncedAt);
  const pageTitle = getPageTitle(pathname);

  const getBadgeCount = (key?: "orders" | "messages"): number => {
    if (key === "orders") return pendingOrdersCount;
    if (key === "messages") return unreadMessagesCount;
    return 0;
  };

  return (
    <div className="flex h-screen bg-[#F6F6F7] text-shopay-black overflow-hidden" dir="rtl">
      {/* Mobile Sidebar Backdrop */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-shopay-black/30 backdrop-blur-[1px] z-40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Clean Light Sidebar */}
      <aside
        className={`fixed inset-y-0 right-0 z-50 w-64 bg-white border-l border-gray-200/90 flex flex-col shrink-0 transform transition-transform duration-200 ease-out lg:relative lg:translate-x-0 ${
          isSidebarOpen ? "translate-x-0 shadow-xl" : "translate-x-full"
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 px-5 border-b border-gray-100 flex items-center justify-between shrink-0">
          <Link
            href={currentRole === "PHOTOGRAPHER" ? "/admin/products" : "/admin"}
            onClick={() => setIsSidebarOpen(false)}
            className="flex items-center gap-2.5 group"
          >
            <div className="w-8 h-8 rounded-lg bg-shopay-purple text-white font-black text-sm flex items-center justify-center shadow-xs">
              S
            </div>
            <div className="leading-tight">
              <div className="text-sm font-black tracking-wide text-shopay-black" dir="ltr">
                SHOPAY
              </div>
              <div className="text-[11px] font-medium text-gray-500">إدارة شركة النور</div>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setIsSidebarOpen(false)}
            aria-label="إغلاق القائمة"
            className="lg:hidden p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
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
                className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-colors ${
                  isActive
                    ? "bg-shopay-purple/[0.09] text-shopay-purple font-bold"
                    : "text-gray-600 hover:bg-gray-100/80 hover:text-gray-900 font-medium"
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 ${
                      isActive ? "text-shopay-purple" : "text-gray-400"
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>

                {badgeCount > 0 && (
                  <span
                    className={`min-w-[22px] h-5 px-1.5 rounded-full text-[11px] font-bold inline-flex items-center justify-center shrink-0 ${
                      item.badgeKey === "orders"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-shopay-purple/15 text-shopay-purple"
                    }`}
                  >
                    {badgeCount > 99 ? "99+" : badgeCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Links */}
        <div className="p-3 border-t border-gray-100 space-y-1 shrink-0">
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setIsSidebarOpen(false)}
            className="flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors"
          >
            <span>معاينة المتجر</span>
            <ExternalLink className="w-3.5 h-3.5 text-gray-400" />
          </Link>

          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/admin/login" })}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-gray-600 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Unified Top Bar */}
        <header className="h-16 bg-white/95 backdrop-blur-sm border-b border-gray-200/90 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 shrink-0 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              aria-label="فتح القائمة"
              className="lg:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-bold text-shopay-black truncate">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {/* Manara Sync Indicator */}
            <div
              title={
                lastSyncedAt
                  ? `آخر مزامنة مع المنارة: ${new Date(lastSyncedAt).toLocaleString("ar-LB")}`
                  : "لم تُسجّل مزامنة بعد"
              }
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-gray-50 border border-gray-200/80 text-xs font-medium text-gray-600"
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  syncInfo.isRecent
                    ? "bg-emerald-500"
                    : syncInfo.hasSynced
                    ? "bg-amber-400"
                    : "bg-gray-300"
                }`}
              />
              <RefreshCw className="w-3 h-3 text-gray-400" />
              <span>{syncInfo.label}</span>
            </div>

            {/* Staff Identity & Role Badge */}
            {currentRole && (
              <div className="flex items-center gap-2.5 pl-1 pr-2.5 py-1 rounded-full bg-gray-50 border border-gray-200/80">
                <div className="w-7 h-7 rounded-full bg-shopay-purple/12 text-shopay-purple font-bold text-xs flex items-center justify-center shrink-0">
                  {initialChar}
                </div>
                <div className="hidden md:flex flex-col leading-tight">
                  <span className="text-xs font-bold text-shopay-black max-w-[140px] truncate">
                    {displayName}
                  </span>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-shopay-purple/10 text-shopay-purple shrink-0">
                  {ROLE_LABELS_AR[currentRole]}
                </span>
              </div>
            )}
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-7">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
