import { redirect } from 'next/navigation';
import prisma from '@/lib/db';
import { getCurrentStaffUser } from '@/lib/auth-guard';
import { normalizeRole } from '@/lib/roles';
import UsersClient from './UsersClient';

export const dynamic = 'force-dynamic';

const STAFF_ROLE_MATCHES = [
  'ADMIN',
  'admin',
  'PHOTOGRAPHER',
  'photographer',
  'ACCOUNTANT',
  'accountant',
];

export default async function AdminUsersPage() {
  const currentUser = await getCurrentStaffUser();
  if (!currentUser || currentUser.role !== 'ADMIN') {
    redirect('/admin');
  }

  const staffUsers = await prisma.user.findMany({
    where: { role: { in: STAFF_ROLE_MATCHES } },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  const formattedUsers = staffUsers.map((u) => ({
    id: u.id,
    fullName: u.fullName,
    email: u.email,
    phone: u.phone,
    role: normalizeRole(u.role) as 'ADMIN' | 'PHOTOGRAPHER' | 'ACCOUNTANT',
    isActive: u.isActive,
    createdAt: u.createdAt.toISOString(),
  }));

  return (
    <UsersClient
      initialUsers={formattedUsers}
      currentUserId={currentUser.id}
    />
  );
}
