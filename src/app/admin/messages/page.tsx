import { Prisma } from "@prisma/client";
import prisma from "@/lib/db";
import { requireAdminPageAccess } from "@/lib/auth-guard";
import MessagesClient, {
  type AdminSubscriberItem,
  type ContactMsg,
  type MessageFilterTabId,
  type MessagesSectionTab,
} from "./MessagesClient";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;

const VALID_FILTERS = new Set<MessageFilterTabId>(["all", "unread", "read"]);

export default async function AdminMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{
    tab?: string;
    filter?: string;
    q?: string;
    page?: string;
  }>;
}) {
  await requireAdminPageAccess(["ADMIN", "ACCOUNTANT"]);

  const query = await searchParams;
  const activeTab: MessagesSectionTab =
    query.tab === "subscribers" ? "subscribers" : "messages";
  const rawFilter = (query.filter || "all").toLowerCase() as MessageFilterTabId;
  const activeFilter: MessageFilterTabId = VALID_FILTERS.has(rawFilter)
    ? rawFilter
    : "all";
  const q = (query.q || "").trim();
  const requestedPage = Math.max(1, parseInt(query.page || "1", 10) || 1);

  const andConditions: Prisma.ContactMessageWhereInput[] = [];

  if (activeFilter === "unread") {
    andConditions.push({ isRead: false });
  } else if (activeFilter === "read") {
    andConditions.push({ isRead: true });
  }

  if (q && activeTab === "messages") {
    andConditions.push({
      OR: [
        { fullName: { contains: q } },
        { phone: { contains: q } },
        { email: { contains: q } },
        { subject: { contains: q } },
      ],
    });
  }

  const where: Prisma.ContactMessageWhereInput =
    andConditions.length > 0 ? { AND: andConditions } : {};

  const [allCount, unreadCount, totalFiltered, subscribers] = await Promise.all([
    prisma.contactMessage.count(),
    prisma.contactMessage.count({ where: { isRead: false } }),
    prisma.contactMessage.count({ where }),
    prisma.subscriber.findMany({
      orderBy: { createdAt: "desc" },
      take: 500,
    }),
  ]);

  const readCount = Math.max(0, allCount - unreadCount);
  const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));
  const currentPage = Math.min(requestedPage, totalPages);
  const skip = (currentPage - 1) * PAGE_SIZE;

  const messages = await prisma.contactMessage.findMany({
    where,
    orderBy: [{ isRead: "asc" }, { createdAt: "desc" }],
    skip,
    take: PAGE_SIZE,
  });

  const serializedMessages: ContactMsg[] = messages.map((m) => ({
    ...m,
    createdAt: m.createdAt.toISOString(),
  }));

  const serializedSubscribers: AdminSubscriberItem[] = subscribers.map((s) => ({
    id: s.id,
    contact: s.contact,
    channel: s.channel,
    source: s.source,
    createdAt: s.createdAt.toISOString(),
  }));

  return (
    <MessagesClient
      initialTab={activeTab}
      messages={serializedMessages}
      subscribers={serializedSubscribers}
      counts={{ all: allCount, unread: unreadCount, read: readCount }}
      activeFilter={activeFilter}
      searchQuery={activeTab === "messages" ? q : ""}
      currentPage={currentPage}
      totalPages={totalPages}
      totalFiltered={totalFiltered}
    />
  );
}
