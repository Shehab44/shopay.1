import { Prisma } from "@prisma/client";
import prisma from "@/lib/db";
import { requireAdminPageAccess } from "@/lib/auth-guard";
import OrdersClient, {
  type AdminOrderRow,
  type AdminOrderStatusCounts,
  type OrderStatusTabId,
} from "./OrdersClient";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;

const VALID_TABS = new Set<OrderStatusTabId>([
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
  searchParams: Promise<{ status?: string; q?: string; page?: string }>;
}) {
  await requireAdminPageAccess(["ADMIN", "ACCOUNTANT"]);

  const query = await searchParams;
  const rawTab = (query.status || "all").toLowerCase() as OrderStatusTabId;
  const activeStatus: OrderStatusTabId = VALID_TABS.has(rawTab)
    ? rawTab
    : "all";
  const q = (query.q || "").trim();
  const requestedPage = Math.max(1, parseInt(query.page || "1", 10) || 1);

  const andConditions: Prisma.OrderWhereInput[] = [];

  if (activeStatus !== "all") {
    andConditions.push({ status: activeStatus });
  }

  if (q) {
    const cleanNum = q.replace(/^#/, "");
    const numericId = /^\d+$/.test(cleanNum) ? parseInt(cleanNum, 10) : null;

    const searchOr: Prisma.OrderWhereInput[] = [
      { shippingName: { contains: q } },
      { shippingPhone: { contains: q } },
      { shippingCity: { contains: q } },
      { user: { is: { fullName: { contains: q } } } },
      { user: { is: { phone: { contains: q } } } },
      { address: { is: { city: { contains: q } } } },
    ];

    if (numericId !== null && numericId > 0) {
      searchOr.unshift({ id: numericId });
    }

    andConditions.push({ OR: searchOr });
  }

  const where: Prisma.OrderWhereInput =
    andConditions.length > 0 ? { AND: andConditions } : {};

  const [groupedCounts, totalFiltered] = await Promise.all([
    prisma.order.groupBy({
      by: ["status"],
      _count: { id: true },
    }),
    prisma.order.count({ where }),
  ]);

  const counts: AdminOrderStatusCounts = {
    all: 0,
    pending: 0,
    processing: 0,
    shipped: 0,
    completed: 0,
    cancelled: 0,
  };

  for (const row of groupedCounts) {
    const cnt = row._count.id;
    counts.all += cnt;
    if (
      row.status === "pending" ||
      row.status === "processing" ||
      row.status === "shipped" ||
      row.status === "completed" ||
      row.status === "cancelled"
    ) {
      counts[row.status] = cnt;
    }
  }

  const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));
  const currentPage = Math.min(requestedPage, totalPages);
  const skip = (currentPage - 1) * PAGE_SIZE;

  const orders = await prisma.order.findMany({
    where,
    include: {
      user: { select: { fullName: true, phone: true } },
      address: { select: { city: true, area: true, fullAddress: true } },
      _count: { select: { items: true } },
    },
    orderBy: { createdAt: "desc" },
    skip,
    take: PAGE_SIZE,
  });

  const rows: AdminOrderRow[] = orders.map((order) => ({
    id: order.id,
    status: order.status,
    total: order.total ?? 0,
    createdAt: order.createdAt.toISOString(),
    customerName: order.shippingName || order.user?.fullName || "زبون",
    customerPhone: order.shippingPhone || order.user?.phone || null,
    city: order.shippingCity || order.address?.city || null,
    area: order.address?.area || null,
    fullAddress: order.shippingAddress || order.address?.fullAddress || null,
    itemsCount: order._count.items,
    isGuest: !order.userId,
  }));

  return (
    <OrdersClient
      orders={rows}
      counts={counts}
      activeStatus={activeStatus}
      searchQuery={q}
      currentPage={currentPage}
      totalPages={totalPages}
      totalFiltered={totalFiltered}
    />
  );
}
