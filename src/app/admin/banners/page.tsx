import prisma from "@/lib/db";
import { requireAdminPageAccess } from "@/lib/auth-guard";
import BannersClient, {
  type AdminBannerItem,
  type BannerCategoryOption,
} from "./BannersClient";

export const dynamic = "force-dynamic";

export default async function AdminBannersPage() {
  await requireAdminPageAccess(["ADMIN"]);

  const [banners, categories] = await Promise.all([
    prisma.banner.findMany({
      orderBy: [{ displayOrder: "asc" }, { id: "desc" }],
    }),
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
      select: {
        id: true,
        codePrefix: true,
        nameAr: true,
      },
    }),
  ]);

  const serializedBanners: AdminBannerItem[] = banners.map((b) => ({
    id: b.id,
    title: b.title,
    imageUrl: b.imageUrl,
    mobileImageUrl: b.mobileImageUrl,
    linkUrl: b.linkUrl,
    isActive: b.isActive,
    displayOrder: b.displayOrder,
    startsAt: b.startsAt ? b.startsAt.toISOString() : null,
    endsAt: b.endsAt ? b.endsAt.toISOString() : null,
    createdAt: b.createdAt.toISOString(),
  }));

  const categoryOptions: BannerCategoryOption[] = categories;

  return (
    <BannersClient
      initialBanners={serializedBanners}
      categories={categoryOptions}
    />
  );
}
