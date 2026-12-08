import { getServerSession, type Session } from 'next-auth';
import { redirect } from 'next/navigation';
import { NextResponse } from 'next/server';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import prisma from '@/lib/db';
import {
  STAFF_ROLES,
  StaffRole,
  getDefaultAdminRoute,
  isStaffRole,
  normalizeRole,
} from '@/lib/roles';

interface SessionUserClaims {
  id?: string | number;
  role?: string;
  tokenVersion?: number;
  staffExpiresAt?: number | null;
}

export interface AuthorizedStaff {
  session: Session;
  user: {
    id: number;
    fullName: string;
    phone: string | null;
    email: string | null;
    role: StaffRole;
    isActive: boolean;
    tokenVersion: number;
  };
  role: StaffRole;
}

/**
 * Route-Level Defense-in-Depth RBAC Guard (Fail-Closed).
 * Verifies NextAuth session, 7-day staff session expiry, AND authoritative DB state
 * (isActive === true, tokenVersion match, and staff role authorization).
 */
export async function requireRoles(
  allowedRoles: readonly StaffRole[]
): Promise<AuthorizedStaff | NextResponse> {
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized access' },
      { status: 401 }
    );
  }

  const claims = session.user as SessionUserClaims;
  const userId = parseInt(String(claims.id ?? ''), 10);
  if (isNaN(userId)) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized access' },
      { status: 401 }
    );
  }

  const sessionTokenVersion = claims.tokenVersion;
  const sessionStaffExpiresAt = claims.staffExpiresAt;

  if (
    typeof sessionTokenVersion !== 'number' ||
    typeof sessionStaffExpiresAt !== 'number' ||
    sessionStaffExpiresAt <= Date.now()
  ) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized - Staff session expired or invalidated' },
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
    },
  });

  if (!dbUser || !dbUser.isActive || dbUser.tokenVersion !== sessionTokenVersion) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized - Session revoked or account inactive' },
      { status: 401 }
    );
  }

  const normalizedRole = normalizeRole(dbUser.role);
  if (!isStaffRole(normalizedRole) || !allowedRoles.includes(normalizedRole)) {
    return NextResponse.json(
      { success: false, error: 'Forbidden - Insufficient permissions' },
      { status: 403 }
    );
  }

  return {
    session,
    user: {
      ...dbUser,
      role: normalizedRole,
    },
    role: normalizedRole,
  };
}

/**
 * Strictly requires ADMIN role.
 */
export async function requireAdmin(): Promise<AuthorizedStaff | NextResponse> {
  return requireRoles(['ADMIN']);
}

/**
 * Allows any active staff role (ADMIN, PHOTOGRAPHER, ACCOUNTANT).
 */
export async function requireStaff(): Promise<AuthorizedStaff | NextResponse> {
  return requireRoles(STAFF_ROLES);
}

/**
 * Helper for Server Components to inspect the current active staff user from DB.
 * Returns null if session is missing, expired (>7 days), revoked (tokenVersion mismatch),
 * or account is disabled (isActive === false).
 */
export async function getCurrentStaffUser(): Promise<AuthorizedStaff['user'] | null> {
  const auth = await requireStaff();
  if (auth instanceof NextResponse) return null;
  return auth.user;
}

/**
 * Fail-Closed Server Component Guard for all /admin/** pages.
 * - Redirects immediately to /admin/login if unauthenticated, inactive, revoked, or expired.
 * - Redirects authenticated staff lacking permission for this page to their default admin route.
 */
export async function requireAdminPageAccess(
  allowedRoles: readonly StaffRole[]
): Promise<AuthorizedStaff['user']> {
  const staffUser = await getCurrentStaffUser();
  if (!staffUser || !staffUser.isActive) {
    redirect('/admin/login');
  }

  if (!allowedRoles.includes(staffUser.role)) {
    redirect(getDefaultAdminRoute(staffUser.role));
  }

  return staffUser;
}
