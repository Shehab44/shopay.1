import prisma from "@/lib/db";
import { getCurrentStaffUser } from "@/lib/auth-guard";
import AdminShell from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [currentUser, pendingOrdersCount, unreadMessagesCount] =
    await Promise.all([
      getCurrentStaffUser().catch(() => null),
      prisma.order.count({ where: { status: "pending" } }).catch(() => 0),
      prisma.contactMessage.count({ where: { isRead: false } }).catch(() => 0),
    ]);

  return (
    <AdminShell
      pendingOrdersCount={pendingOrdersCount}
      unreadMessagesCount={unreadMessagesCount}
      serverUser={
        currentUser
          ? {
              fullName: currentUser.fullName,
              email: currentUser.email,
              role: currentUser.role,
            }
          : null
      }
    >
      {children}
    </AdminShell>
  );
}
