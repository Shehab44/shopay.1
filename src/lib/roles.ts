export type StaffRole = 'ADMIN' | 'PHOTOGRAPHER' | 'ACCOUNTANT';

export const STAFF_SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export const STAFF_ROLES: readonly StaffRole[] = [
  'ADMIN',
  'PHOTOGRAPHER',
  'ACCOUNTANT',
] as const;

export const ROLE_LABELS_AR: Record<StaffRole, string> = {
  ADMIN: 'مدير عام',
  PHOTOGRAPHER: 'مصوّر',
  ACCOUNTANT: 'محاسب',
};

export function normalizeRole(role?: string | null): string {
  return (role || '').trim().toUpperCase();
}

export function isStaffRole(role?: string | null): role is StaffRole {
  const normalized = normalizeRole(role);
  return (STAFF_ROLES as readonly string[]).includes(normalized);
}

/**
 * Determines whether a staff role can visit a given /admin UI route.
 */
export function canAccessAdminPage(role: StaffRole, pathname: string): boolean {
  if (role === 'ADMIN') return true;

  if (role === 'PHOTOGRAPHER') {
    return pathname === '/admin/products' || pathname.startsWith('/admin/products/');
  }

  if (role === 'ACCOUNTANT') {
    return (
      pathname === '/admin' ||
      pathname === '/admin/products' ||
      pathname.startsWith('/admin/products/') ||
      pathname === '/admin/orders' ||
      pathname.startsWith('/admin/orders/') ||
      pathname === '/admin/messages' ||
      pathname.startsWith('/admin/messages/')
    );
  }

  return false;
}

/**
 * Determines the default landing route inside /admin for each staff role.
 */
export function getDefaultAdminRoute(role: StaffRole): string {
  if (role === 'PHOTOGRAPHER') return '/admin/products';
  return '/admin';
}

/**
 * Route-level API authorization check for /api/v1/admin/* endpoints.
 */
export function canAccessAdminApi(
  role: StaffRole,
  pathname: string,
  method: string
): boolean {
  if (role === 'ADMIN') return true;

  const upperMethod = method.toUpperCase();

  if (role === 'PHOTOGRAPHER') {
    // List products
    if (pathname === '/api/v1/admin/products' && upperMethod === 'GET') {
      return true;
    }
    // View, upload, update (main/type/order), or delete product images
    if (/^\/api\/v1\/admin\/products\/\d+\/image$/.test(pathname)) {
      return (
        upperMethod === 'GET' ||
        upperMethod === 'POST' ||
        upperMethod === 'PATCH' ||
        upperMethod === 'DELETE'
      );
    }
    // View or edit product (nameAr & description only - enforced in route handler)
    if (/^\/api\/v1\/admin\/products\/\d+$/.test(pathname)) {
      return upperMethod === 'GET' || upperMethod === 'PUT' || upperMethod === 'PATCH';
    }
    return false;
  }

  if (role === 'ACCOUNTANT') {
    // List products
    if (pathname === '/api/v1/admin/products' && upperMethod === 'GET') {
      return true;
    }
    // View or edit product (NO DELETE)
    if (/^\/api\/v1\/admin\/products\/\d+$/.test(pathname)) {
      return upperMethod === 'GET' || upperMethod === 'PUT' || upperMethod === 'PATCH';
    }
    // Orders, customer messages & subscribers management
    if (
      pathname.startsWith('/api/v1/admin/orders') ||
      pathname.startsWith('/api/v1/admin/messages') ||
      pathname.startsWith('/api/v1/admin/subscribers')
    ) {
      return true;
    }
    return false;
  }

  return false;
}
