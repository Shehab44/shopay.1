import { redirect } from 'next/navigation';
import prisma from '@/lib/db';
import { getCurrentStaffUser } from '@/lib/auth-guard';
import MessagesClient from './MessagesClient';

export const dynamic = 'force-dynamic';

export default async function AdminMessagesPage() {
  const currentUser = await getCurrentStaffUser();
  if (!currentUser || (currentUser.role !== 'ADMIN' && currentUser.role !== 'ACCOUNTANT')) {
    redirect('/admin/products');
  }

  const messages = await prisma.contactMessage.findMany({
    orderBy: [{ isRead: 'asc' }, { createdAt: 'desc' }],
  });

  const serialized = messages.map((m) => ({
    ...m,
    createdAt: m.createdAt.toISOString(),
  }));

  return <MessagesClient initialMessages={serialized} />;
}
