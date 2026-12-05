/* eslint-disable @typescript-eslint/no-explicit-any */
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { STAFF_ROLES, StaffRole, isStaffRole, normalizeRole } from '@/lib/roles';

export interface AuthorizedStaff {
  session: any;
  user: {
    id: number;
    fullName: string;
    phone: string | null;
    email: string | null;
    role: StaffRole;
    isActive: boolean;
  };
  role: StaffRole;
}

/**
 * Route-Level Defense-in-Depth RBAC Guard (Fail-Closed).
 * Verifies NextAuth session AND authoritative DB user status (isActive & role).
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

  const rawId = (session.user as any)?.id;
  const userId = parseInt(String(rawId), 10);
  if (isNaN(userId)) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized access' },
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
    },
  });

  if (!dbUser || !dbUser.isActive) {
    return NextResponse.json(
      { success: false, error: 'Forbidden - Account is disabled or no longer exists' },
      { status: 403 }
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
 * Helper for Server Components to inspect the current active staff role from DB.
 */
export async function getCurrentStaffUser(): Promise<AuthorizedStaff['user'] | null> {
  const auth = await requireStaff();
  if (auth instanceof NextResponse) return null;
  return auth.user;
}
