#!/usr/bin/env node
/**
 * Maintenance Script: Optimize Existing Media in prisma/dev.db
 *
 * Scans Category.imageUrl, Banner.imageUrl, Product.mainImageUrl, and ProductImage.url.
 * For every external HTTP(S) image whose size exceeds 150 KB OR is not WebP:
 *   1. Downloads the original image buffer
 *   2. Optimizes & uploads it via the unified storage layer (src/lib/storage.ts)
 *      using the matching preset ('category' | 'banner' | 'product')
 *   3. Atomically updates all referencing records in prisma/dev.db
 *   4. Safely deletes the old raw asset from Cloudinary / R2 via deleteImageByUrl
 *
 * Usage:
 *   node scripts/dev-tools/optimize-existing-media.mjs
 *   node scripts/dev-tools/optimize-existing-media.mjs --dry-run
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PrismaClient } from '@prisma/client';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');

const SIZE_THRESHOLD_BYTES = 150 * 1024; // 150 KB

const PRESET_FOLDERS = {
  category: 'shopay/categories',
  banner: 'shopay/banners',
  product: 'shopay/products',
};

function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

function isExternalHttpUrl(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function hasWebpExtension(url) {
  try {
    const parsed = new URL(url);
    return parsed.pathname.toLowerCase().endsWith('.webp');
  } catch {
    return false;
  }
}

function formatMB(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatKB(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

async function probeRemoteImage(url) {
  try {
    const res = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return null;
    const contentLengthHeader = res.headers.get('content-length');
    const contentLength = contentLengthHeader ? Number.parseInt(contentLengthHeader, 10) : NaN;
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    return {
      contentLength: Number.isFinite(contentLength) && contentLength > 0 ? contentLength : null,
      contentType,
    };
  } catch {
    return null;
  }
}

async function downloadRemoteImage(url) {
  const res = await fetch(url, {
    method: 'GET',
    redirect: 'follow',
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${res.statusText}`);
  }
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  const arrayBuffer = await res.arrayBuffer();
  return {
    buffer: Buffer.from(arrayBuffer),
    contentType,
  };
}

export async function runMediaOptimization({
  dryRun = false,
  prismaClient = null,
  storageModule = null,
} = {}) {
  loadEnvFile(path.join(PROJECT_ROOT, '.env'));

  const storage =
    storageModule ?? (await import('../../src/lib/storage.ts'));
  const {
    uploadOptimizedImage,
    deleteImageByUrl,
    getActiveStorageProvider,
  } = storage;

  const prisma = prismaClient ?? new PrismaClient();
  const shouldDisconnect = !prismaClient;

  const stats = {
    provider: null,
    dryRun,
    dbCounts: {
      categoriesWithImages: 0,
      banners: 0,
      productsWithMainImage: 0,
      productImages: 0,
    },
    uniqueExternalUrls: 0,
    optimizedCount: 0,
    skippedCount: 0,
    failedCount: 0,
    deletedOldAssetsCount: 0,
    totalBytesBefore: 0,
    totalBytesAfter: 0,
    failures: [],
  };

  try {
    const [categories, banners, products, productImages] = await Promise.all([
      prisma.category.findMany({
        where: { imageUrl: { not: null } },
        select: { id: true, codePrefix: true, nameAr: true, imageUrl: true },
      }),
      prisma.banner.findMany({
        select: { id: true, imageUrl: true },
      }),
      prisma.product.findMany({
        where: { mainImageUrl: { not: null } },
        select: { id: true, matCode: true, mainImageUrl: true },
      }),
      prisma.productImage.findMany({
        select: {
          id: true,
          productId: true,
          url: true,
          product: { select: { matCode: true } },
        },
      }),
    ]);

    stats.dbCounts.categoriesWithImages = categories.filter((c) => isExternalHttpUrl(c.imageUrl)).length;
    stats.dbCounts.banners = banners.filter((b) => isExternalHttpUrl(b.imageUrl)).length;
    stats.dbCounts.productsWithMainImage = products.filter((p) => isExternalHttpUrl(p.mainImageUrl)).length;
    stats.dbCounts.productImages = productImages.filter((pi) => isExternalHttpUrl(pi.url)).length;

    // Group targets by (url + preset) so duplicate references (e.g. Product.mainImageUrl == ProductImage.url)
    // are uploaded once, updated atomically together, and old assets are deleted only after all references migrate.
    const groups = new Map();
    const urlGroupCounts = new Map();

    const addTarget = (rawUrl, preset, filenameHint, target) => {
      if (!isExternalHttpUrl(rawUrl)) return;
      const url = rawUrl.trim();
      const groupKey = `${preset}::${url}`;

      if (!groups.has(groupKey)) {
        groups.set(groupKey, {
          url,
          preset,
          folder: PRESET_FOLDERS[preset],
          filenameHint,
          targets: [],
        });
        urlGroupCounts.set(url, (urlGroupCounts.get(url) || 0) + 1);
      }

      groups.get(groupKey).targets.push(target);
    };

    for (const cat of categories) {
      addTarget(cat.imageUrl, 'category', `cat_${cat.codePrefix || cat.id}`, {
        kind: 'category',
        id: cat.id,
      });
    }

    for (const banner of banners) {
      addTarget(banner.imageUrl, 'banner', `banner_${banner.id}`, {
        kind: 'banner',
        id: banner.id,
      });
    }

    for (const product of products) {
      addTarget(product.mainImageUrl, 'product', product.matCode || `prod_${product.id}`, {
        kind: 'productMain',
        id: product.id,
      });
    }

    for (const pImg of productImages) {
      addTarget(
        pImg.url,
        'product',
        pImg.product?.matCode || `prod_${pImg.productId}`,
        {
          kind: 'productImage',
          id: pImg.id,
        }
      );
    }

    stats.uniqueExternalUrls = urlGroupCounts.size;

    console.log('==============================================================');
    console.log(
      `ALNOOR STORE — Existing Media Optimization${dryRun ? ' (DRY RUN)' : ''}`
    );
    console.log('==============================================================');
    console.log(
      `DB References -> Categories: ${stats.dbCounts.categoriesWithImages}, Banners: ${stats.dbCounts.banners}, Products (main): ${stats.dbCounts.productsWithMainImage}, ProductImages: ${stats.dbCounts.productImages}`
    );
    console.log(`Unique External URLs to inspect: ${stats.uniqueExternalUrls}`);

    if (groups.size === 0) {
      console.log('\nNo external image URLs found in prisma/dev.db. Nothing to optimize.');
      printSummary(stats);
      return stats;
    }

    stats.provider = getActiveStorageProvider();
    console.log(`Active Storage Provider: ${stats.provider}\n`);

    const migratedCountsByOldUrl = new Map();

    for (const group of groups.values()) {
      const { url, preset, folder, filenameHint, targets } = group;
      const extIsWebp = hasWebpExtension(url);

      try {
        // Fast HEAD check to skip already-optimized small WebP assets
        const probe = await probeRemoteImage(url);
        const headIsWebp =
          extIsWebp && (!probe?.contentType || probe.contentType.includes('image/webp'));

        if (
          probe?.contentLength !== null &&
          probe?.contentLength !== undefined &&
          headIsWebp &&
          probe.contentLength <= SIZE_THRESHOLD_BYTES
        ) {
          stats.skippedCount += 1;
          stats.totalBytesBefore += probe.contentLength;
          stats.totalBytesAfter += probe.contentLength;
          console.log(
            `[SKIP] (${preset}) Already WebP <= 150KB (${formatKB(probe.contentLength)}): ${url}`
          );
          continue;
        }

        // Download full file to verify exact size/format and optimize
        const downloaded = await downloadRemoteImage(url);
        const beforeBytes = downloaded.buffer.length;
        const isAlreadySmallWebp =
          extIsWebp &&
          downloaded.contentType.includes('image/webp') &&
          beforeBytes <= SIZE_THRESHOLD_BYTES;

        if (isAlreadySmallWebp) {
          stats.skippedCount += 1;
          stats.totalBytesBefore += beforeBytes;
          stats.totalBytesAfter += beforeBytes;
          console.log(
            `[SKIP] (${preset}) Already WebP <= 150KB (${formatKB(beforeBytes)}): ${url}`
          );
          continue;
        }

        stats.totalBytesBefore += beforeBytes;

        if (dryRun) {
          stats.optimizedCount += 1;
          stats.totalBytesAfter += beforeBytes;
          console.log(
            `[WOULD OPTIMIZE] (${preset}, refs=${targets.length}) ${formatKB(beforeBytes)} -> WebP: ${url}`
          );
          continue;
        }

        const uploaded = await uploadOptimizedImage({
          buffer: downloaded.buffer,
          folder,
          preset,
          filenameHint,
        });

        // Atomically update all DB rows pointing to this asset
        await prisma.$transaction(async (tx) => {
          for (const target of targets) {
            if (target.kind === 'category') {
              await tx.category.update({
                where: { id: target.id },
                data: { imageUrl: uploaded.url },
              });
            } else if (target.kind === 'banner') {
              await tx.banner.update({
                where: { id: target.id },
                data: { imageUrl: uploaded.url },
              });
            } else if (target.kind === 'productMain') {
              await tx.product.update({
                where: { id: target.id },
                data: { mainImageUrl: uploaded.url },
              });
            } else if (target.kind === 'productImage') {
              await tx.productImage.update({
                where: { id: target.id },
                data: { url: uploaded.url },
              });
            }
          }
        });

        stats.optimizedCount += 1;
        stats.totalBytesAfter += uploaded.bytes;

        const savedPct =
          beforeBytes > 0
            ? (((beforeBytes - uploaded.bytes) / beforeBytes) * 100).toFixed(1)
            : '0.0';

        console.log(
          `[OPTIMIZED] (${preset}, refs=${targets.length}) ${formatKB(beforeBytes)} -> ${formatKB(uploaded.bytes)} (-${savedPct}%, ${uploaded.width}x${uploaded.height}) | ${uploaded.url}`
        );

        // Delete old raw asset only once all groups referencing that old URL have migrated
        const doneForUrl = (migratedCountsByOldUrl.get(url) || 0) + 1;
        migratedCountsByOldUrl.set(url, doneForUrl);

        if (doneForUrl === urlGroupCounts.get(url) && uploaded.url !== url) {
          const deleted = await deleteImageByUrl(url);
          if (deleted) {
            stats.deletedOldAssetsCount += 1;
          }
        }
      } catch (error) {
        stats.failedCount += 1;
        const message = error instanceof Error ? error.message : String(error);
        stats.failures.push({ url, preset, error: message });
        console.error(`[FAIL] (${preset}) ${url} -> ${message}`);
      }
    }

    printSummary(stats);
    return stats;
  } finally {
    if (shouldDisconnect) {
      await prisma.$disconnect();
    }
  }
}

function printSummary(stats) {
  const savedBytes = Math.max(0, stats.totalBytesBefore - stats.totalBytesAfter);
  const savedPercent =
    stats.totalBytesBefore > 0
      ? ((savedBytes / stats.totalBytesBefore) * 100).toFixed(1)
      : '0.0';

  console.log('\n---------------------- SUMMARY REPORT ----------------------');
  console.log(`External URLs Scanned : ${stats.uniqueExternalUrls}`);
  console.log(`Optimized             : ${stats.optimizedCount}`);
  console.log(`Already Optimal (Skip): ${stats.skippedCount}`);
  console.log(`Failed                : ${stats.failedCount}`);
  console.log(`Old Cloud Assets Del. : ${stats.deletedOldAssetsCount}`);
  console.log(`Total Size BEFORE     : ${formatMB(stats.totalBytesBefore)} (${formatKB(stats.totalBytesBefore)})`);
  console.log(`Total Size AFTER      : ${formatMB(stats.totalBytesAfter)} (${formatKB(stats.totalBytesAfter)})`);
  console.log(`Total Saved           : ${formatMB(savedBytes)} (${savedPercent}%)`);
  console.log('------------------------------------------------------------');
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectExecution) {
  const dryRun = process.argv.includes('--dry-run');
  runMediaOptimization({ dryRun }).catch((err) => {
    console.error('Fatal error running optimize-existing-media:', err);
    process.exit(1);
  });
}
