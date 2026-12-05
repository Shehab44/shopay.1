/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import {
  Menu,
  X,
  Home,
  Package,
  ShoppingBag,
  UploadCloud,
  Settings,
  Users,
  Image as ImageIcon,
  Layers,
  LogOut,
  Mail,
} from "lucide-react";
import {
  ROLE_LABELS_AR,
  StaffRole,
  canAccessAdminPage,
  isStaffRole,
  normalizeRole,
} from "@/lib/roles";

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "لوحة القيادة", icon: <Home className="w-5 h-5 text-shopay-purple-light" /> },
  { href: "/admin/products", label: "إدارة المنتجات", icon: <Package className="w-5 h-5 text-shopay-purple-light" /> },
  { href: "/admin/categories", label: "إدارة الأقسام", icon: <Layers className="w-5 h-5 text-shopay-purple-light" /> },
  { href: "/admin/banners", label: "البانرات الإعلانية", icon: <ImageIcon className="w-5 h-5 text-shopay-purple-light" /> },
  { href: "/admin/orders", label: "الطلبات", icon: <ShoppingBag className="w-5 h-5 text-shopay-purple-light" /> },
  { href: "/admin/messages", label: "رسائل الزبائن", icon: <Mail className="w-5 h-5 text-shopay-purple-light" /> },
  { href: "/admin/import", label: "مزامنة الأسعار", icon: <UploadCloud className="w-5 h-5 text-shopay-purple-light" /> },
  { href: "/admin/users", label: "إدارة الموظفين", icon: <Users className="w-5 h-5 text-amber-400" /> },
  { href: "/admin/settings", label: "إعدادات المتجر", icon: <Settings className="w-5 h-5 text-amber-400" /> },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { data: session } = useSession();

  // Render isolated admin login page without dashboard chrome
  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  const rawRole = normalizeRole((session?.user as any)?.role);
  const currentRole: StaffRole | null = isStaffRole(rawRole) ? rawRole : null;

  const visibleNavItems = currentRole
    ? NAV_ITEMS.filter((item) => canAccessAdminPage(currentRole, item.href))
    : [];

  return (
    <div className="flex h-screen bg-shopay-gray-light overflow-hidden" dir="rtl">
      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 right-0 z-50 w-64 bg-shopay-black text-shopay-white flex flex-col shrink-0 transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0 ${
          isSidebarOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-shopay-white/10">
          <Link
            href={currentRole === "PHOTOGRAPHER" ? "/admin/products" : "/admin"}
            className="text-xl font-bold text-shopay-gradient bg-shopay-white px-2 py-1 rounded"
            onClick={() => setIsSidebarOpen(false)}
          >
            SHOPAY ADMIN
          </Link>
          <button
            onClick={() => setIsSidebarOpen(false)}
            className="md:hidden p-2 hover:bg-shopay-white/10 rounded-lg text-shopay-white/70"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Role badge */}
        {currentRole && (
          <div className="px-4 py-3 border-b border-shopay-white/10 flex items-center justify-between text-xs gap-2">
            <span className="text-shopay-white/70 truncate">
              {session?.user?.name || session?.user?.email || "موظف"}
            </span>
            <span className="bg-amber-400 text-shopay-black font-extrabold px-2.5 py-0.5 rounded-full shrink-0">
              {ROLE_LABELS_AR[currentRole]}
            </span>
          </div>
        )}

        <nav className="flex-1 py-6 px-4 space-y-2 overflow-y-auto">
          {visibleNavItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setIsSidebarOpen(false)}
              className={`flex items-center gap-3 px-6 py-4 rounded-lg transition-colors ${
                pathname === item.href
                  ? "bg-shopay-purple text-white font-bold"
                  : "hover:bg-shopay-white/10"
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-shopay-white/10 space-y-1">
          <Link
            href="/"
            onClick={() => setIsSidebarOpen(false)}
            className="flex items-center gap-3 px-6 py-3 rounded-lg hover:bg-shopay-white/10 transition-colors text-shopay-gray-light/70"
          >
            <Settings className="w-5 h-5" />
            <span>العودة للمتجر</span>
          </Link>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/admin/login" })}
            className="w-full flex items-center gap-3 px-6 py-3 rounded-lg hover:bg-shopay-white/10 transition-colors text-amber-400 cursor-pointer"
          >
            <LogOut className="w-5 h-5" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto bg-white">
        <header className="h-16 bg-white border-b border-shopay-gray-light flex items-center justify-between px-4 md:px-8 shadow-sm gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="md:hidden p-2 text-shopay-black hover:bg-shopay-gray-light rounded-lg transition-colors"
            >
              <Menu className="w-6 h-6" />
            </button>
            <h1 className="text-xl font-semibold text-shopay-black">لوحة التحكم</h1>
          </div>
          {currentRole && (
            <span className="text-xs font-bold bg-shopay-purple/10 text-shopay-purple px-3 py-1 rounded-full">
              الصلاحية: {ROLE_LABELS_AR[currentRole]}
            </span>
          )}
        </header>
        <div className="p-8">{children}</div>
      </main>
    </div>
  );
}
