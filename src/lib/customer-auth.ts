import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import prisma from "@/lib/db";
import { isStaffRole, normalizeRole } from "@/lib/roles";

interface CustomerSessionClaims {
  id?: string | number;
  role?: string;
  tokenVersion?: number;
}

export interface AuthorizedCustomer {
  id: number;
  fullName: string;
  phone: string | null;
  email: string | null;
  createdAt: Date;
  tokenVersion: number;
}

/**
 * Authoritative DB-verified customer lookup for Server Components and API routes.
 * Enforces isActive === true, tokenVersion match (instant revocation on password
 * change/disable), and strict isolation from staff accounts.
 */
export async function getCurrentCustomerUser(): Promise<AuthorizedCustomer | null> {
  const session = await getServerSession(authOptions);
  if (!session?.user) return null;

  const claims = session.user as CustomerSessionClaims;
  const userId = parseInt(String(claims.id ?? ""), 10);
  if (isNaN(userId) || userId <= 0) return null;

  if (typeof claims.tokenVersion !== "number") return null;

  const dbUser = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      fullName: true,
      phone: true,
      email: true,
      role: true,
      isActive: true,
      tokenVersion: true,
      createdAt: true,
    },
  });

  if (!dbUser || !dbUser.isActive) return null;
  if (isStaffRole(normalizeRole(dbUser.role))) return null;
  if (dbUser.tokenVersion !== claims.tokenVersion) return null;

  return {
    id: dbUser.id,
    fullName: dbUser.fullName,
    phone: dbUser.phone,
    email: dbUser.email,
    createdAt: dbUser.createdAt,
    tokenVersion: dbUser.tokenVersion,
  };
}

/**
 * Fail-closed API guard for customer endpoints (/api/v1/account/*, /api/v1/orders).
 */
export async function requireCustomerApi(): Promise<
  AuthorizedCustomer | NextResponse
> {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json(
      { success: false, error: "يرجى تسجيل الدخول للمتابعة" },
      { status: 401 }
    );
  }

  const claims = session.user as CustomerSessionClaims;
  const userId = parseInt(String(claims.id ?? ""), 10);
  if (isNaN(userId) || userId <= 0 || typeof claims.tokenVersion !== "number") {
    return NextResponse.json(
      { success: false, error: "انتهت صلاحية جلستك. يرجى تسجيل الدخول مجدداً" },
      { status: 401 }
    );
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      fullName: true,
      phone: true,
      email: true,
      role: true,
      isActive: true,
      tokenVersion: true,
      createdAt: true,
    },
  });

  if (!dbUser || !dbUser.isActive || dbUser.tokenVersion !== claims.tokenVersion) {
    return NextResponse.json(
      { success: false, error: "انتهت صلاحية الجلسة أو تم تعطيل الحساب. يرجى تسجيل الدخول مجدداً" },
      { status: 401 }
    );
  }

  if (isStaffRole(normalizeRole(dbUser.role))) {
    return NextResponse.json(
      {
        success: false,
        error: "لا يمكن تنفيذ هذا الإجراء بحساب إداري. يرجى الدخول بحساب زبون.",
      },
      { status: 403 }
    );
  }

  return {
    id: dbUser.id,
    fullName: dbUser.fullName,
    phone: dbUser.phone,
    email: dbUser.email,
    createdAt: dbUser.createdAt,
    tokenVersion: dbUser.tokenVersion,
  };
}

/**
 * Fail-closed Server Component guard for /account/** pages.
 */
export async function requireCustomerPage(): Promise<AuthorizedCustomer> {
  const customer = await getCurrentCustomerUser();
  if (!customer) {
    redirect("/login");
  }
  return customer;
}
