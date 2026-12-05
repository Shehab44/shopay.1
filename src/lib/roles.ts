export type StaffRole = 'ADMIN' | 'PHOTOGRAPHER' | 'ACCOUNTANT';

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
      pathname.startsWith('/admin/messages/') ||
      pathname === '/admin/import' ||
      pathname.startsWith('/admin/import/')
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
    // Upload or delete product images
    if (/^\/api\/v1\/admin\/products\/\d+\/image$/.test(pathname)) {
      return upperMethod === 'POST' || upperMethod === 'DELETE';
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
    // Orders & customer messages management
    if (pathname.startsWith('/api/v1/admin/orders') || pathname.startsWith('/api/v1/admin/messages')) {
      return true;
    }
    // Price import preview & commit
    if (pathname.startsWith('/api/v1/admin/import')) {
      return true;
    }
    return false;
  }

  return false;
}
