import { notFound } from "next/navigation";
import prisma from "@/lib/db";
import {
  STOREFRONT_VISIBLE_WHERE,
  getCachedCategoryTree,
  type StorefrontCategoryTreeNode,
} from "@/lib/storefront-stock";
import {
  normalizeAvailability,
  normalizeCatalogSort,
  queryStorefrontCatalog,
} from "@/lib/storefront-catalog";
import CategoryCatalogClient, {
  type CategoryCircleShortcut,
} from "@/components/category/CategoryCatalogClient";
import type { CategoryFilterOption } from "@/components/category/CategoryFiltersSidebar";

function parsePositiveFloat(value: string | string[] | undefined): number | undefined {
  if (typeof value !== "string" || value.trim() === "") return undefined;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return undefined;
  return num;
}

function collectNodeAndDescendantIds(node: StorefrontCategoryTreeNode): number[] {
  const ids = [node.id];
  for (const child of node.children) {
    ids.push(...collectNodeAndDescendantIds(child));
  }
  return ids;
}

function findNodeBySlug(
  roots: StorefrontCategoryTreeNode[],
  slug: string,
  parent: StorefrontCategoryTreeNode | null = null
): {
  node: StorefrontCategoryTreeNode;
  parent: StorefrontCategoryTreeNode | null;
} | null {
  for (const root of roots) {
    if (root.codePrefix === slug) {
      return { node: root, parent };
    }
    const found = findNodeBySlug(root.children, slug, root);
    if (found) return found;
  }
  return null;
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const isAll = slug === "all";

  const categoryTree = await getCachedCategoryTree();

  let currentNode: StorefrontCategoryTreeNode | null = null;
  let parentNode: StorefrontCategoryTreeNode | null = null;

  if (!isAll) {
    const match = findNodeBySlug(categoryTree, slug);
    if (!match) {
      notFound();
    }
    currentNode = match.node;
    parentNode = match.parent;
  }

  // Parse unified filter params (support both minPrice/maxPrice and legacy min/max)
  const availability = normalizeAvailability(
    typeof sp.availability === "string" ? sp.availability : undefined
  );
  const minPrice = parsePositiveFloat(sp.minPrice) ?? parsePositiveFloat(sp.min);
  const maxPrice = parsePositiveFloat(sp.maxPrice) ?? parsePositiveFloat(sp.max);
  const offers = sp.offers === "1";
  const sort = normalizeCatalogSort(
    typeof sp.sort === "string" ? sp.sort : undefined
  );
  const subCategoryLabel =
    typeof sp.subCategory === "string" &&
    sp.subCategory.trim() !== "" &&
    sp.subCategory.trim() !== "all"
      ? sp.subCategory.trim()
      : undefined;

  const rawSubParam = typeof sp.sub === "string" ? sp.sub : "";
  const requestedSubs = rawSubParam
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  // Determine selectable subcategory/category filter options
  const selectableNodes: StorefrontCategoryTreeNode[] = isAll
    ? categoryTree
    : currentNode?.children ?? [];

  const subCategoryOptions: CategoryFilterOption[] = selectableNodes.map((node) => ({
    id: node.id,
    codePrefix: node.codePrefix,
    nameAr: node.nameAr,
    count: node.productCount,
  }));

  // Resolve active selected sub tokens (match by codePrefix or numeric id)
  const matchedSubNodes = selectableNodes.filter(
    (node) =>
      requestedSubs.includes(node.codePrefix) ||
      requestedSubs.includes(String(node.id))
  );
  const selectedSubs = matchedSubNodes.map((node) => node.codePrefix);

  // Compute scoped categoryIds for Prisma query
  let scopedCategoryIds: number[] | undefined;
  if (matchedSubNodes.length > 0) {
    scopedCategoryIds = matchedSubNodes.flatMap((n) =>
      collectNodeAndDescendantIds(n)
    );
  } else if (!isAll && currentNode) {
    scopedCategoryIds = collectNodeAndDescendantIds(currentNode);
  }

  const ITEMS_PER_PAGE = 24;
  const currentPage = Math.max(1, Number(sp.page) || 1);
  const skip = (currentPage - 1) * ITEMS_PER_PAGE;

  // Run catalog query + legacy distinct subCategoryLabels in parallel
  const [catalogResult, distinctSubLabels] = await Promise.all([
    queryStorefrontCatalog({
      categoryIds: scopedCategoryIds,
      subCategoryLabel,
      availability,
      offers,
      minPrice,
      maxPrice,
      sort,
      skip,
      take: ITEMS_PER_PAGE,
    }),
    !isAll && currentNode
      ? prisma.product.findMany({
          where: {
            AND: [
              STOREFRONT_VISIBLE_WHERE,
              {
                categoryId: { in: collectNodeAndDescendantIds(currentNode) },
                subCategoryLabel: { not: null },
              },
            ],
          },
          select: { subCategoryLabel: true },
          distinct: ["subCategoryLabel"],
        })
      : Promise.resolve([]),
  ]);

  const legacySubCategories = distinctSubLabels
    .map((p) => p.subCategoryLabel!)
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, "ar"));

  // Category Title & Description
  const categoryTitle = isAll
    ? offers
      ? "العروض والتخفيضات"
      : maxPrice !== undefined && minPrice === undefined
        ? `أصناف أقل من $${maxPrice}`
        : sp.sort === "newest"
          ? "وصل حديثاً"
          : sp.sort === "popular"
            ? "الأكثر مبيعاً"
            : "جميع المنتجات"
    : currentNode!.nameAr;

  const categoryDescription = isAll
    ? offers
      ? "استكشف أحدث العروض المخفّضة الحقيقية بأسعار مفرق مميّزة وتوفر مباشر."
      : maxPrice !== undefined && minPrice === undefined
        ? `مختارات عملية بأسعار اقتصادية لا تتجاوز $${maxPrice} جاهزة للطلب والتوصيل.`
        : "تصفّح التشكيلة الكاملة من الأدوات المنزلية، المطبخ، الديكور، والإكسسوارات بأسعار مفرق واضحة."
    : `اكتشف تشكيلة متجر النور في قسم ${currentNode!.nameAr} مع تحديث مستمر للمخزون وتوصيل سريع لكافة المناطق اللبنانية.`;

  // Banner image fallback chain: bannerImageUrl -> imageUrl -> first featured product image
  const bannerImageUrl = !isAll && currentNode
    ? currentNode.bannerImageUrl ||
      currentNode.imageUrl ||
      currentNode.previewImageUrl ||
      catalogResult.items[0]?.mainImageUrl ||
      null
    : null;

  const bannerFallbackMatCode =
    catalogResult.items[0]?.matCode || currentNode?.codePrefix || "all";

  // Circle shortcuts strip (children on parent category, or root categories on /category/all)
  const circleCategories: CategoryCircleShortcut[] = selectableNodes
    .slice(0, 14)
    .map((node) => ({
      id: node.id,
      codePrefix: node.codePrefix,
      nameAr: node.nameAr,
      imageUrl: node.imageUrl,
      previewImageUrl: node.previewImageUrl,
      count: node.productCount,
    }));

  return (
    <CategoryCatalogClient
      slug={slug}
      isAll={isAll}
      categoryTitle={categoryTitle}
      categoryDescription={categoryDescription}
      parentCategory={
        parentNode
          ? { codePrefix: parentNode.codePrefix, nameAr: parentNode.nameAr }
          : null
      }
      bannerImageUrl={bannerImageUrl}
      bannerFallbackMatCode={bannerFallbackMatCode}
      circleCategories={circleCategories}
      legacySubCategories={legacySubCategories}
      subCategoryOptions={subCategoryOptions}
      subCategorySectionTitle={isAll ? "الأقسام" : "الأقسام الفرعية"}
      filters={{
        availability,
        minPrice,
        maxPrice,
        offers,
        selectedSubs,
        subCategoryLabel,
      }}
      sort={sort}
      inStockCount={catalogResult.inStockCount}
      outOfStockCount={catalogResult.outOfStockCount}
      totalProducts={catalogResult.total}
      initialProducts={catalogResult.items}
      limit={ITEMS_PER_PAGE}
      infiniteSearchParams={{
        q: "",
        categoryIds: scopedCategoryIds,
        subCategoryLabel,
        availability,
        offers,
        minPrice,
        maxPrice,
        sort,
      }}
    />
  );
}
