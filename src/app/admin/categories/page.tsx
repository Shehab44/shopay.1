import { redirect } from "next/navigation";
import prisma from "@/lib/db";
import { getCurrentStaffUser } from "@/lib/auth-guard";
import CategoriesClient from "./CategoriesClient";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const currentUser = await getCurrentStaffUser();
  if (!currentUser || currentUser.role !== "ADMIN") {
    redirect("/admin");
  }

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
