import prisma from "@/lib/db";
import BannersClient from "./BannersClient";

export const dynamic = "force-dynamic";

export default async function AdminBannersPage() {
  const banners = await prisma.banner.findMany({
    orderBy: { id: "desc" },
  });

  return <BannersClient initialBanners={banners} />;
}
