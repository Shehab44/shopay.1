import prisma from "@/lib/db";
import { getCurrentStaffUser } from "@/lib/auth-guard";
import { canAccessAdminPage } from "@/lib/roles";
import AdminShell from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const currentUser = await getCurrentStaffUser().catch(() => null);

  let pendingOrdersCount = 0;
  let unreadMessagesCount = 0;

  if (currentUser && currentUser.isActive) {
    const canViewOrders = canAccessAdminPage(currentUser.role, "/admin/orders");
    const canViewMessages = canAccessAdminPage(
      currentUser.role,
      "/admin/messages"
    );

    const [ordersCount, messagesCount] = await Promise.all([
      canViewOrders
        ? prisma.order.count({ where: { status: "pending" } }).catch(() => 0)
        : Promise.resolve(0),
      canViewMessages
        ? prisma.contactMessage.count({ where: { isRead: false } }).catch(() => 0)
        : Promise.resolve(0),
    ]);

    pendingOrdersCount = ordersCount;
    unreadMessagesCount = messagesCount;
  }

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
