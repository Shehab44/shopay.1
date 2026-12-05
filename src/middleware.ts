/* eslint-disable @typescript-eslint/no-explicit-any */
import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";
import {
  canAccessAdminApi,
  canAccessAdminPage,
  getDefaultAdminRoute,
  isStaffRole,
  normalizeRole,
} from "@/lib/roles";

export default withAuth(
  function middleware(req) {
    const { pathname } = req.nextUrl;
    const token = req.nextauth.token;
    const rawRole = (token as any)?.role as string | undefined;
    const normalizedRole = normalizeRole(rawRole);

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

      if (!canAccessAdminApi(normalizedRole, pathname, req.method)) {
        return NextResponse.json(
          { success: false, error: "Forbidden - Insufficient permissions for this resource" },
          { status: 403 }
        );
      }

      return NextResponse.next();
    }

    // 2. Admin dashboard UI pages protection
    if (pathname.startsWith("/admin")) {
      if (!token || !isStaffRole(normalizedRole)) {
        return NextResponse.redirect(new URL("/login", req.url));
      }

      if (!canAccessAdminPage(normalizedRole, pathname)) {
        return NextResponse.redirect(new URL(getDefaultAdminRoute(normalizedRole), req.url));
      }

      return NextResponse.next();
    }
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const { pathname } = req.nextUrl;

        // Allow API routes through to middleware function to respond with JSON 401/403
        if (pathname.startsWith("/api/v1/admin")) {
          return true;
        }

        // For dashboard UI pages, require authenticated session token
        if (pathname.startsWith("/admin")) {
          return !!token;
        }

        return true;
      },
    },
    pages: {
      signIn: "/login",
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
