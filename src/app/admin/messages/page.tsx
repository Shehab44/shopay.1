import prisma from '@/lib/db';
import { requireAdminPageAccess } from '@/lib/auth-guard';
import MessagesClient from './MessagesClient';

export const dynamic = 'force-dynamic';

export default async function AdminMessagesPage() {
  await requireAdminPageAccess(['ADMIN', 'ACCOUNTANT']);

  const messages = await prisma.contactMessage.findMany({
    orderBy: [{ isRead: 'asc' }, { createdAt: 'desc' }],
  });

  const serialized = messages.map((m) => ({
    ...m,
    createdAt: m.createdAt.toISOString(),
  }));

  return <MessagesClient initialMessages={serialized} />;
}
