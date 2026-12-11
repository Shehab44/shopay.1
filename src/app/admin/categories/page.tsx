import prisma from "@/lib/db";
import { requireAdminPageAccess } from "@/lib/auth-guard";
import CategoriesClient from "./CategoriesClient";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  await requireAdminPageAccess(["ADMIN"]);

  const categories = await prisma.category.findMany({
    orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
    include: {
      parent: {
        select: {
          id: true,
          nameAr: true,
          codePrefix: true,
        },
      },
      _count: {
        select: {
          products: true,
          children: true,
        },
      },
    },
  });

  return <CategoriesClient initialCategories={categories} />;
}
