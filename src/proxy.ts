import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import {
  canAccessAdminApi,
  canAccessAdminPage,
  getDefaultAdminRoute,
  isStaffRole,
  normalizeRole,
} from "@/lib/roles";

interface StaffProxyToken {
  role?: string;
  tokenVersion?: number;
  staffExpiresAt?: number | null;
}

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Collects all authoritative server hosts that browser Origin / Referer headers
 * may legitimately match for same-origin CSRF verification.
 */
function getAllowedHosts(request: NextRequest): Set<string> {
  const hosts = new Set<string>();

  const addHost = (raw?: string | null) => {
    if (!raw) return;
    const first = raw.split(",")[0]?.trim().toLowerCase();
    if (first) hosts.add(first);
  };

  addHost(request.headers.get("x-forwarded-host"));
  addHost(request.headers.get("host"));
  addHost(request.nextUrl.host);

  const nextAuthUrl = process.env.NEXTAUTH_URL?.trim();
  if (nextAuthUrl) {
    try {
      const parsed = new URL(nextAuthUrl);
      addHost(parsed.host);
    } catch {
      // Ignore malformed NEXTAUTH_URL
    }
  }

  return hosts;
}

/**
 * Verifies Origin (or Referer fallback) against the authoritative server host
 * to protect mutating /api/v1/** endpoints against cross-site request forgery.
 */
function isValidCsrfOrigin(request: NextRequest): boolean {
  const secFetchSite = request.headers.get("sec-fetch-site")?.trim().toLowerCase();
  if (secFetchSite === "cross-site") {
    return false;
  }

  const allowedHosts = getAllowedHosts(request);
  if (allowedHosts.size === 0) {
    return false;
  }

  const originHeader = request.headers.get("origin")?.trim();
  if (originHeader) {
    if (originHeader.toLowerCase() === "null") {
      return false;
    }
    try {
      const parsedOrigin = new URL(originHeader);
      return allowedHosts.has(parsedOrigin.host.toLowerCase());
    } catch {
      return false;
    }
  }

  const refererHeader = request.headers.get("referer")?.trim();
  if (refererHeader) {
    try {
      const parsedReferer = new URL(refererHeader);
      return allowedHosts.has(parsedReferer.host.toLowerCase());
    } catch {
      return false;
    }
  }

  // Missing both Origin and Referer on a mutating browser endpoint: fail closed
  return false;
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const method = request.method.toUpperCase();

  // 0. Explicit CSRF / Origin protection for mutating /api/v1/** requests
  //    (Explicitly exempt server-to-server Manara sync endpoint protected by secret)
  if (
    pathname.startsWith("/api/v1/") &&
    pathname !== "/api/v1/sync/manara" &&
    MUTATING_METHODS.has(method)
  ) {
    if (!isValidCsrfOrigin(request)) {
      return NextResponse.json(
        {
          success: false,
          error: "Forbidden - Invalid or missing request origin",
        },
        { status: 403 }
      );
    }
  }

  // 1. Dedicated isolated staff login page (/admin/login)
  if (pathname === "/admin/login") {
    return NextResponse.next();
  }

  // Only decode staff JWT when inspecting /admin or /api/v1/admin or /api/v1/upload
  const needsStaffCheck =
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/api/v1/admin" ||
    pathname.startsWith("/api/v1/admin/") ||
    pathname === "/api/v1/upload";

  if (!needsStaffCheck) {
    return NextResponse.next();
  }

  const token = (await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
  })) as StaffProxyToken | null;

  const normalizedRole = normalizeRole(token?.role);
  const hasValidStaffTokenWindow =
    typeof token?.tokenVersion === "number" &&
    typeof token?.staffExpiresAt === "number" &&
    token.staffExpiresAt > Date.now();

  // 2. Admin API & Upload routes protection (Defense-in-depth outer layer)
  if (pathname.startsWith("/api/v1/admin") || pathname === "/api/v1/upload") {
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

    if (pathname === "/api/v1/upload") {
      if (normalizedRole !== "ADMIN") {
        return NextResponse.json(
          {
            success: false,
            error: "Forbidden - Insufficient permissions for upload endpoint",
          },
          { status: 403 }
        );
      }
      return NextResponse.next();
    }

    if (!canAccessAdminApi(normalizedRole, pathname, method)) {
      return NextResponse.json(
        {
          success: false,
          error: "Forbidden - Insufficient permissions for this resource",
        },
        { status: 403 }
      );
    }

    return NextResponse.next();
  }

  // 3. Admin dashboard UI pages protection -> redirect unauthenticated/expired/non-staff to /admin/login
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (!token || !isStaffRole(normalizedRole) || !hasValidStaffTokenWindow) {
      const loginUrl = new URL("/admin/login", request.url);
      if (pathname !== "/admin") {
        loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
      }
      return NextResponse.redirect(loginUrl);
    }

    if (!canAccessAdminPage(normalizedRole, pathname)) {
      return NextResponse.redirect(
        new URL(getDefaultAdminRoute(normalizedRole), request.url)
      );
    }

    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin",
    "/admin/:path*",
    "/api/v1/admin",
    "/api/v1/admin/:path*",
    "/api/v1/upload",
    "/api/v1/account/:path*",
    "/api/v1/orders",
    "/api/v1/orders/:path*",
    "/api/v1/subscribers",
  ],
};
