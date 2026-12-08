import prisma from "@/lib/db";
import { requireAdminPageAccess } from "@/lib/auth-guard";
import BannersClient from "./BannersClient";

export const dynamic = "force-dynamic";

export default async function AdminBannersPage() {
  await requireAdminPageAccess(["ADMIN"]);

  const banners = await prisma.banner.findMany({
    orderBy: { id: "desc" },
  });

  return <BannersClient initialBanners={banners} />;
}
