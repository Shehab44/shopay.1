import prisma from "@/lib/db";
import { requireAdminPageAccess } from "@/lib/auth-guard";
import OrdersClient, { type AdminOrderRow } from "./OrdersClient";

export const dynamic = "force-dynamic";

const VALID_TABS = new Set([
  "all",
  "pending",
  "processing",
  "shipped",
  "completed",
  "cancelled",
]);

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireAdminPageAccess(["ADMIN", "ACCOUNTANT"]);

  const query = await searchParams;
  const rawTab = (query.status || "all").toLowerCase();
  const initialTab = (VALID_TABS.has(rawTab) ? rawTab : "all") as
    | "all"
    | "pending"
    | "processing"
    | "shipped"
    | "completed"
    | "cancelled";

  const orders = await prisma.order.findMany({
    include: {
      user: { select: { fullName: true, phone: true } },
      address: { select: { city: true, area: true, fullAddress: true } },
      _count: { select: { items: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const rows: AdminOrderRow[] = orders.map((order) => ({
    id: order.id,
    status: order.status,
    total: order.total ?? 0,
    createdAt: order.createdAt.toISOString(),
    customerName: order.user?.fullName || "زبون",
    customerPhone: order.user?.phone || null,
    city: order.address?.city || null,
    area: order.address?.area || null,
    fullAddress: order.address?.fullAddress || null,
    itemsCount: order._count.items,
  }));

  return <OrdersClient initialOrders={rows} initialTab={initialTab} />;
}
