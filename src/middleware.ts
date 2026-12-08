import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";
import {
  canAccessAdminApi,
  canAccessAdminPage,
  getDefaultAdminRoute,
  isStaffRole,
  normalizeRole,
} from "@/lib/roles";

interface StaffMiddlewareToken {
  role?: string;
  tokenVersion?: number;
  staffExpiresAt?: number | null;
}

export default withAuth(
  function middleware(req) {
    const { pathname, search } = req.nextUrl;
    const token = req.nextauth.token as StaffMiddlewareToken | null;
    const normalizedRole = normalizeRole(token?.role);
    const hasValidStaffTokenWindow =
      typeof token?.tokenVersion === "number" &&
      typeof token?.staffExpiresAt === "number" &&
      token.staffExpiresAt > Date.now();

    // 0. Dedicated isolated staff login page (/admin/login)
    // Always allow rendering /admin/login without edge-only redirect so revoked/disabled
    // staff sessions (whose DB tokenVersion/isActive changed) never enter a redirect loop.
    if (pathname === "/admin/login") {
      return NextResponse.next();
    }

    // 1. Admin API routes protection (Defense-in-depth outer layer)
    if (pathname.startsWith("/api/v1/admin")) {
      if (!token) {
        return NextResponse.json(
          { success: false, error: "Unauthorized access" },
          { status: 401 }
        );
      }

      if (!isStaffRole(normalizedRole)) {
        return NextResponse.json(
          { success: false, error: "Forbidden - Staff access required" },
          { status: 403 }
        );
      }

      if (!hasValidStaffTokenWindow) {
        return NextResponse.json(
          { success: false, error: "Unauthorized - Staff session expired" },
          { status: 401 }
        );
      }

      if (!canAccessAdminApi(normalizedRole, pathname, req.method)) {
        return NextResponse.json(
          { success: false, error: "Forbidden - Insufficient permissions for this resource" },
          { status: 403 }
        );
      }

      return NextResponse.next();
    }

    // 2. Admin dashboard UI pages protection -> redirect unauthenticated/expired/non-staff to /admin/login
    if (pathname.startsWith("/admin")) {
      if (!token || !isStaffRole(normalizedRole) || !hasValidStaffTokenWindow) {
        const loginUrl = new URL("/admin/login", req.url);
        if (pathname !== "/admin") {
          loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
        }
        return NextResponse.redirect(loginUrl);
      }

      if (!canAccessAdminPage(normalizedRole, pathname)) {
        return NextResponse.redirect(new URL(getDefaultAdminRoute(normalizedRole), req.url));
      }

      return NextResponse.next();
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      // Allow requests through to the middleware handler above so we control
      // JSON 401/403 responses and direct /admin/login redirects cleanly.
      authorized: () => true,
    },
    pages: {
      signIn: "/admin/login",
    },
  }
);

export const config = {
  matcher: [
    "/admin",
    "/admin/:path*",
    "/api/v1/admin",
    "/api/v1/admin/:path*",
  ],
};
