import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/db";
import { getCachedSocialPosts } from "@/lib/storefront-stock";
import {
  buildBreadcrumbJsonLd,
  buildProductJsonLd,
  getCategoryCanonicalPath,
  getProductCanonicalPath,
  toAbsoluteUrl,
  truncateMetaDescription,
  type BreadcrumbJsonLdItem,
} from "@/lib/seo";
import JsonLd from "@/components/seo/JsonLd";
import ProductClient, {
  type ProductPageData,
} from "@/components/product/ProductClient";
import type { ComparisonProductItem } from "@/components/product/ProductComparisonTable";
import type { SocialGalleryPost } from "@/components/product/SocialGallerySection";

const PRODUCT_DETAIL_SELECT = {
  id: true,
  matCode: true,
  barcode: true,
  nameAr: true,
  categoryId: true,
  subCategoryLabel: true,
  description: true,
  specificationsJson: true,
  usageInstructions: true,
  mainImageUrl: true,
  price: true,
  compareAtPrice: true,
  unit: true,
  stockQuantity: true,
  allowOutOfStockOrder: true,
  isActive: true,
  category: {
    select: {
      id: true,
      codePrefix: true,
      nameAr: true,
      parent: {
        select: {
          id: true,
          codePrefix: true,
          nameAr: true,
        },
      },
    },
  },
  images: {
    select: {
      id: true,
      url: true,
      type: true,
      sortOrder: true,
      displayOrder: true,
      createdAt: true,
    },
    orderBy: [
      { displayOrder: "asc" as const },
      { sortOrder: "asc" as const },
      { createdAt: "asc" as const },
    ],
  },
} satisfies Prisma.ProductSelect;

const SIMILAR_SELECT = {
  id: true,
  matCode: true,
  barcode: true,
  nameAr: true,
  price: true,
  compareAtPrice: true,
  stockQuantity: true,
  allowOutOfStockOrder: true,
  mainImageUrl: true,
  hasImage: true,
  specificationsJson: true,
  category: {
    select: {
      nameAr: true,
      codePrefix: true,
    },
  },
} satisfies Prisma.ProductSelect;

type SimilarRaw = Prisma.ProductGetPayload<{ select: typeof SIMILAR_SELECT }>;

function serializeComparisonItem(item: SimilarRaw): ComparisonProductItem {
  return {
    id: item.id,
    slug: item.matCode,
    matCode: item.matCode,
    sku: item.barcode?.trim() || item.matCode,
    nameAr: item.nameAr,
    price: item.price,
    compareAtPrice: item.compareAtPrice,
    stockQuantity: item.stockQuantity,
    allowOutOfStockOrder: item.allowOutOfStockOrder,
    mainImageUrl: item.mainImageUrl,
    specificationsJson: item.specificationsJson,
    category: item.category
      ? {
          nameAr: item.category.nameAr,
          slug: item.category.codePrefix,
        }
      : null,
  };
}

/**
 * Per-request memoized (React.cache) storefront product loader shared between
 * `generateMetadata` and `ProductPage` so Prisma executes the lookup ONCE.
 */
const getCachedStorefrontProduct = cache(async (rawParam: string) => {
  let decoded = "";
  try {
    decoded = decodeURIComponent(rawParam || "").trim();
  } catch {
    return null;
  }

  if (!decoded) return null;

  const numId = /^\d+$/.test(decoded) ? parseInt(decoded, 10) : NaN;

  const product = await prisma.product.findFirst({
    where: {
      OR: [{ matCode: decoded }, ...(!isNaN(numId) ? [{ id: numId }] : [])],
    },
    select: PRODUCT_DETAIL_SELECT,
  });

  if (!product || !product.isActive || product.price <= 0) {
    return null;
  }

  const hasImage =
    Boolean(product.mainImageUrl && product.mainImageUrl.trim() !== "") ||
    product.images.length > 0;

  if (
    product.stockQuantity <= 0 &&
    !product.allowOutOfStockOrder &&
    !hasImage
  ) {
    return null;
  }

  return product;
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const product = await getCachedStorefrontProduct(id);

  if (!product) {
    return {
      title: "الصنف غير متوفر",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const priceText = `$${product.price.toFixed(2)}`;
  const title = `${product.nameAr} — ${priceText}`;
  const categoryPhrase = product.category?.nameAr
    ? `من قسم ${product.category.nameAr} `
    : "";
  const fallbackDescription = `تسوّق ${product.nameAr} ${categoryPhrase}بسعر ${priceText} من متجر النور — أسعار مفرق واضحة، توصيل سريع لكافة المناطق اللبنانية والدفع عند الاستلام.`;
  const description = truncateMetaDescription(
    product.description || fallbackDescription,
    160
  );

  // Unified canonical URL eliminates duplicate content between /product/[id] and /product/[matCode]
  const canonicalPath = getProductCanonicalPath(product.matCode);
  const ogImage = toAbsoluteUrl(
    product.mainImageUrl || product.images[0]?.url || null
  );

  return {
    title,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: "website",
      locale: "ar_LB",
      title: `${title} | متجر النور`,
      description,
      url: canonicalPath,
      ...(ogImage
        ? {
            images: [{ url: ogImage, alt: product.nameAr }],
          }
        : {}),
    },
    twitter: {
      card: ogImage ? "summary_large_image" : "summary",
      title: `${title} | متجر النور`,
      description,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await getCachedStorefrontProduct(id);

  if (!product) {
    notFound();
  }

  // Parallel fetch: same-category similar candidates + social posts
  // Fallback cross-category query is deferred and runs ONLY when same-category yields < 3 items.
  const [sameCatCandidates, rawSocialPosts] = await Promise.all([
    product.categoryId
      ? prisma.product.findMany({
          where: {
            id: { not: product.id },
            categoryId: product.categoryId,
            isActive: true,
            price: { gt: 0 },
            stockQuantity: { gt: 0 },
          },
          select: SIMILAR_SELECT,
          orderBy: [{ hasImage: "desc" }, { isFeatured: "desc" }],
          take: 18,
        })
      : Promise.resolve([] as SimilarRaw[]),
    getCachedSocialPosts(12),
  ]);

  const sortByImageAndPriceProximity = (list: SimilarRaw[]) =>
    [...list].sort((a, b) => {
      if (a.hasImage !== b.hasImage) return a.hasImage ? -1 : 1;
      return (
        Math.abs(a.price - product.price) - Math.abs(b.price - product.price)
      );
    });

  const chosenSimilar: SimilarRaw[] = [];
  const seenIds = new Set<number>([product.id]);

  for (const item of sortByImageAndPriceProximity(sameCatCandidates)) {
    if (chosenSimilar.length >= 3) break;
    if (!seenIds.has(item.id)) {
      seenIds.add(item.id);
      chosenSimilar.push(item);
    }
  }

  if (chosenSimilar.length < 3) {
    const fallbackCandidates = await prisma.product.findMany({
      where: {
        id: { not: product.id },
        ...(product.categoryId
          ? { categoryId: { not: product.categoryId } }
          : {}),
        isActive: true,
        price: {
          gt: Math.max(0.01, product.price * 0.4),
          lte: product.price * 2.2,
        },
        stockQuantity: { gt: 0 },
      },
      select: SIMILAR_SELECT,
      orderBy: [{ hasImage: "desc" }, { isFeatured: "desc" }],
      take: 12,
    });

    for (const item of sortByImageAndPriceProximity(fallbackCandidates)) {
      if (chosenSimilar.length >= 3) break;
      if (!seenIds.has(item.id)) {
        seenIds.add(item.id);
        chosenSimilar.push(item);
      }
    }
  }

  const serializedProduct: ProductPageData = {
    id: product.id,
    slug: product.matCode,
    matCode: product.matCode,
    sku: product.barcode?.trim() || product.matCode,
    nameAr: product.nameAr,
    subCategoryLabel: product.subCategoryLabel,
    description: product.description,
    specificationsJson: product.specificationsJson,
    usageInstructions: product.usageInstructions,
    mainImageUrl: product.mainImageUrl,
    price: product.price,
    compareAtPrice: product.compareAtPrice,
    unit: product.unit,
    stockQuantity: product.stockQuantity,
    allowOutOfStockOrder: product.allowOutOfStockOrder,
    category: product.category
      ? {
          id: product.category.id,
          codePrefix: product.category.codePrefix,
          nameAr: product.category.nameAr,
          parent: product.category.parent
            ? {
                id: product.category.parent.id,
                codePrefix: product.category.parent.codePrefix,
                nameAr: product.category.parent.nameAr,
              }
            : null,
        }
      : null,
    images: product.images.map((img) => ({
      id: img.id,
      url: img.url,
      type: img.type,
      sortOrder: img.sortOrder,
      displayOrder: img.displayOrder,
      createdAt: img.createdAt.toISOString(),
    })),
  };

  const similarProducts = chosenSimilar.map(serializeComparisonItem);
  const socialPosts: SocialGalleryPost[] = rawSocialPosts.map((p) => ({
    id: p.id,
    imageUrl: p.imageUrl,
    postUrl: p.postUrl,
    handle: p.handle,
    caption: p.caption,
  }));

  const productJsonLd = buildProductJsonLd({
    matCode: product.matCode,
    sku: serializedProduct.sku,
    nameAr: product.nameAr,
    description: product.description,
    price: product.price,
    stockQuantity: product.stockQuantity,
    allowOutOfStockOrder: product.allowOutOfStockOrder,
    mainImageUrl: product.mainImageUrl,
    galleryImageUrls: product.images.map((img) => img.url),
    categoryName: product.category?.nameAr ?? null,
  });

  const breadcrumbItems: BreadcrumbJsonLdItem[] = [
    { name: "الرئيسية", path: "/" },
  ];
  if (product.category?.parent) {
    breadcrumbItems.push({
      name: product.category.parent.nameAr,
      path: getCategoryCanonicalPath(product.category.parent.codePrefix),
    });
  }
  if (product.category) {
    breadcrumbItems.push({
      name: product.category.nameAr,
      path: getCategoryCanonicalPath(product.category.codePrefix),
    });
  }
  breadcrumbItems.push({
    name: product.nameAr,
    path: getProductCanonicalPath(product.matCode),
  });
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(breadcrumbItems);

  return (
    <>
      <JsonLd data={productJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      <ProductClient
        product={serializedProduct}
        similarProducts={similarProducts}
        socialPosts={socialPosts}
      />
    </>
  );
}
