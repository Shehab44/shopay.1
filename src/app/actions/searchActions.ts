"use server";

import {
  queryStorefrontCatalog,
  type CatalogAvailabilityFilter,
} from "@/lib/storefront-catalog";

export async function getMoreSearchResults({
  q = "",
  categoryFilter,
  categoryIds,
  subCategoryLabel,
  availability = "all",
  offers = false,
  minPrice,
  maxPrice,
  sort,
  page,
  limit = 24,
}: {
  q?: string;
  categoryFilter?: number;
  categoryIds?: number[];
  subCategoryLabel?: string;
  availability?: CatalogAvailabilityFilter;
  offers?: boolean;
  minPrice?: number;
  maxPrice?: number;
  sort: string;
  page: number;
  limit?: number;
}) {
  const safePage = Math.max(1, Math.trunc(page));
  const safeLimit = Math.min(48, Math.max(1, Math.trunc(limit)));
  const skip = (safePage - 1) * safeLimit;

  const resolvedCategoryIds =
    categoryIds && categoryIds.length > 0
      ? categoryIds
      : categoryFilter
        ? [categoryFilter]
        : undefined;

  const result = await queryStorefrontCatalog({
    q,
    categoryIds: resolvedCategoryIds,
    subCategoryLabel,
    availability,
    offers,
    minPrice,
    maxPrice,
    sort,
    skip,
    take: safeLimit,
  });

  return result.items;
}
