import prisma from "@/lib/db";
import { requireAdminPageAccess } from "@/lib/auth-guard";
import CategoriesClient from "./CategoriesClient";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  await requireAdminPageAccess(["ADMIN"]);

  const categories = await prisma.category.findMany({
    orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
    include: {
      _count: {
        select: { products: true },
      },
    },
  });

  return <CategoriesClient initialCategories={categories} />;
}
