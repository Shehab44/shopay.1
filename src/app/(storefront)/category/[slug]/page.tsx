import type { Metadata } from "next";
import { notFound } from "next/navigation";
import prisma from "@/lib/db";
import {
  STOREFRONT_VISIBLE_WHERE,
  getCachedHeaderCategories,
  type HeaderCategoryNode,
} from "@/lib/storefront-stock";
import {
  normalizeAvailability,
  normalizeCatalogSort,
  queryStorefrontCatalog,
} from "@/lib/storefront-catalog";
import {
  buildBreadcrumbJsonLd,
  getCategoryCanonicalPath,
  toAbsoluteUrl,
  type BreadcrumbJsonLdItem,
} from "@/lib/seo";
import JsonLd from "@/components/seo/JsonLd";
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

function collectNodeAndDescendantIds(node: HeaderCategoryNode): number[] {
  const ids = [node.id];
  for (const child of node.children) {
    ids.push(...collectNodeAndDescendantIds(child));
  }
  return ids;
}

function findNodeBySlug(
  roots: HeaderCategoryNode[],
  slug: string,
  parent: HeaderCategoryNode | null = null
): {
  node: HeaderCategoryNode;
  parent: HeaderCategoryNode | null;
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

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug: rawSlug } = await params;
  let slug = "";
  try {
    slug = decodeURIComponent(rawSlug || "").trim();
  } catch {
    return {
      title: "القسم غير موجود",
      robots: { index: false, follow: false },
    };
  }

  if (slug === "all") {
    const title = "جميع المنتجات";
    const description =
      "تصفّح جميع منتجات متجر النور من الأدوات المنزلية والمطبخ والديكور والهدايا بأسعار مفرق واضحة وتوصيل سريع لكافة المناطق اللبنانية.";
    const canonicalPath = "/category/all";

    return {
      title,
      description,
      alternates: { canonical: canonicalPath },
      openGraph: {
        type: "website",
        locale: "ar_LB",
        title: `${title} | متجر النور`,
        description,
        url: canonicalPath,
      },
    };
  }

  const categoryTree = await getCachedHeaderCategories();
  const match = findNodeBySlug(categoryTree, slug);
  if (!match) {
    return {
      title: "القسم غير موجود",
      robots: { index: false, follow: false },
    };
  }

  const { node } = match;
  const title = node.nameAr;
  const countPhrase =
    node.productCount > 0
      ? `أكثر من ${node.productCount.toLocaleString("en-US")} صنف متوفر في `
      : "";
  const description = `${countPhrase}قسم ${node.nameAr} لدى متجر النور — تشكيلة متجددة بأسعار مفرق واضحة وتوصيل سريع لكافة المناطق اللبنانية مع الدفع عند الاستلام.`;
  // Clean canonical without filter query params to prevent faceted duplicate indexing
  const canonicalPath = getCategoryCanonicalPath(node.codePrefix);
  const ogImage = toAbsoluteUrl(
    node.bannerImageUrl || node.imageUrl || node.previewImageUrl
  );

  return {
    title,
    description,
    alternates: { canonical: canonicalPath },
    openGraph: {
      type: "website",
      locale: "ar_LB",
      title: `${title} | متجر النور`,
      description,
      url: canonicalPath,
      ...(ogImage
        ? { images: [{ url: ogImage, alt: node.nameAr }] }
        : {}),
    },
  };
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

  const categoryTree = await getCachedHeaderCategories();

  let currentNode: HeaderCategoryNode | null = null;
  let parentNode: HeaderCategoryNode | null = null;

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
  const selectableNodes: HeaderCategoryNode[] = isAll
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

  const breadcrumbItems: BreadcrumbJsonLdItem[] = [
    { name: "الرئيسية", path: "/" },
    { name: "جميع الأقسام", path: "/collections" },
  ];
  if (!isAll && parentNode) {
    breadcrumbItems.push({
      name: parentNode.nameAr,
      path: getCategoryCanonicalPath(parentNode.codePrefix),
    });
  }
  if (!isAll && currentNode) {
    breadcrumbItems.push({
      name: currentNode.nameAr,
      path: getCategoryCanonicalPath(currentNode.codePrefix),
    });
  } else {
    breadcrumbItems.push({
      name: "جميع المنتجات",
      path: "/category/all",
    });
  }
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(breadcrumbItems);

  return (
    <>
      <JsonLd data={breadcrumbJsonLd} />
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
    </>
  );
}
