import type { MetadataRoute } from "next";
import prisma from "@/lib/db";
import { STOREFRONT_VISIBLE_WHERE } from "@/lib/storefront-stock";
import {
  getCategoryCanonicalPath,
  getProductCanonicalPath,
  getSiteUrl,
} from "@/lib/seo";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${siteUrl}/collections`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/category/all`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: `${siteUrl}/about`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${siteUrl}/contact`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${siteUrl}/faq`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${siteUrl}/shipping-policy`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${siteUrl}/return-policy`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${siteUrl}/terms`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${siteUrl}/privacy-policy`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
  ];

  try {
    const [categories, products] = await Promise.all([
      prisma.category.findMany({
        where: { isActive: true },
        select: { codePrefix: true },
        orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
      }),
      prisma.product.findMany({
        where: STOREFRONT_VISIBLE_WHERE,
        select: {
          id: true,
          matCode: true,
          updatedAt: true,
        },
        orderBy: [{ hasImage: "desc" }, { id: "asc" }],
      }),
    ]);

    const categoryEntries: MetadataRoute.Sitemap = categories.map((cat) => ({
      url: `${siteUrl}${getCategoryCanonicalPath(cat.codePrefix)}`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.8,
    }));

    const productEntries: MetadataRoute.Sitemap = products.map((product) => ({
      url: `${siteUrl}${getProductCanonicalPath(product.matCode)}`,
      lastModified: product.updatedAt,
      changeFrequency: "weekly",
      priority: 0.7,
    }));

    return [...staticEntries, ...categoryEntries, ...productEntries];
  } catch (error) {
    console.error("Sitemap generation fallback:", error);
    return staticEntries;
  }
}
