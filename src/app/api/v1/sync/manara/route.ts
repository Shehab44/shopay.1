import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/db';
import { getManaraSyncConfig } from '@/lib/env';
import { getStoreSettings } from '@/lib/store-settings';
import {
  clearBruteForceLock,
  getClientIp,
  isBruteForceLocked,
  manaraSyncFailCache,
  recordFailedLoginAttempt,
} from '@/lib/rateLimit';

const MANARA_SYNC_MAX_AUTH_FAILS = 10;

const MAX_BATCH_SIZE = 500;
const MAX_PRESENT_CODES_LIMIT = 50000;
const SQLITE_IN_CHUNK_SIZE = 400;

interface RawManaraItem {
  matCode?: unknown;
  sku?: unknown;
  nameAr?: unknown;
  barcode?: unknown;
  unit?: unknown;
  basePrice?: unknown;
  costPrice?: unknown;
  stockQuantity?: unknown;
}

interface ValidatedManaraItem {
  matCode: string;
  nameAr: string;
  barcode: string | null;
  unit: string | null;
  basePrice: number;
  costPrice: number | null;
  stockQuantity: number;
}

interface ManaraSyncRequestBody {
  action?: unknown;
  dryRun?: unknown;
  reconcileAbsent?: unknown;
  presentMatCodes?: unknown;
  items?: unknown;
}

function normalizeMatCode(value: string): string {
  return value.trim().replace(/^0+/, '');
}

/**
 * Timing-safe secret comparison using constant-length SHA-256 digests so
 * neither content nor length leaks via timing side channels.
 */
function timingSafeSecretEqual(provided: string, expected: string): boolean {
  const providedDigest = crypto.createHash('sha256').update(provided, 'utf8').digest();
  const expectedDigest = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(providedDigest, expectedDigest);
}

function extractProvidedSyncSecret(request: Request): string | null {
  const apiKeyHeader = request.headers.get('x-api-key')?.trim();
  if (apiKeyHeader) return apiKeyHeader;

  const secretHeader = request.headers.get('x-manara-secret')?.trim();
  if (secretHeader) return secretHeader;

  const authHeader = request.headers.get('authorization')?.trim();
  if (authHeader && /^bearer\s+/i.test(authHeader)) {
    const token = authHeader.replace(/^bearer\s+/i, '').trim();
    if (token) return token;
  }

  return null;
}

function revalidateSyncPaths() {
  try {
    revalidatePath('/');
    revalidatePath('/category/all');
    revalidatePath('/admin');
    revalidatePath('/admin/products');
  } catch {
    // Allow direct programmatic execution outside Next.js request store (e.g. local integration tests)
  }
}

async function findAbsentActiveOrInStockProducts(
  presentNormalizedCodes: ReadonlySet<string>
): Promise<{
  totalAbsentInDb: number;
  toDeactivate: Array<{ id: number; matCode: string }>;
}> {
  const allProducts = await prisma.product.findMany({
    select: {
      id: true,
      matCode: true,
      stockQuantity: true,
      isActive: true,
    },
  });

  let totalAbsentInDb = 0;
  const toDeactivate: Array<{ id: number; matCode: string }> = [];

  for (const prod of allProducts) {
    const normalized = normalizeMatCode(prod.matCode);
    if (!presentNormalizedCodes.has(normalized)) {
      totalAbsentInDb++;
      if (prod.stockQuantity > 0 || prod.isActive) {
        toDeactivate.push({ id: prod.id, matCode: prod.matCode });
      }
    }
  }

  return { totalAbsentInDb, toDeactivate };
}

/**
 * Safely hides products absent from the full Manara export WITHOUT deleting
 * them (protecting OrderItem foreign keys, mainImageUrl, and ProductImage rows).
 */
async function deactivateAbsentProductsSafely(
  ids: number[],
  db: Pick<typeof prisma, 'product'> = prisma
): Promise<number> {
  let deactivatedCount = 0;

  for (let i = 0; i < ids.length; i += SQLITE_IN_CHUNK_SIZE) {
    const idChunk = ids.slice(i, i + SQLITE_IN_CHUNK_SIZE);
    const res = await db.product.updateMany({
      where: { id: { in: idChunk } },
      data: {
        stockQuantity: 0,
        isActive: false,
      },
    });
    deactivatedCount += res.count;
  }

  return deactivatedCount;
}

export async function POST(request: Request) {
  try {
    // 1. Fail-Closed Environment Config & Timing-Safe Secret Verification
    let config: { apiKey: string; acceptedSecrets: string[]; markupPercent: number };
    try {
      config = getManaraSyncConfig();
    } catch (envError) {
      console.error('Manara sync env configuration error:', envError);
      return NextResponse.json(
        {
          success: false,
          error:
            'Service Unavailable: MANARA_SYNC_SECRET / MANARA_SYNC_API_KEY is not configured',
        },
        { status: 503 }
      );
    }

    const ip = getClientIp(request);
    const syncAuthLockKey = `manara_sync_fail_${ip}`;
    const lockState = isBruteForceLocked(
      manaraSyncFailCache,
      syncAuthLockKey,
      MANARA_SYNC_MAX_AUTH_FAILS
    );
    if (lockState.locked) {
      return NextResponse.json(
        {
          success: false,
          error: 'Too Many Requests: sync authentication temporarily locked for 15 minutes',
        },
        { status: 429 }
      );
    }

    const providedKey = extractProvidedSyncSecret(request);
    const isAuthorized =
      Boolean(providedKey) &&
      config.acceptedSecrets.some((expected) =>
        timingSafeSecretEqual(providedKey!, expected)
      );

    if (!isAuthorized) {
      const failState = recordFailedLoginAttempt(
        manaraSyncFailCache,
        syncAuthLockKey,
        MANARA_SYNC_MAX_AUTH_FAILS
      );
      if (failState.locked) {
        return NextResponse.json(
          {
            success: false,
            error: 'Too Many Requests: sync authentication locked after repeated failures',
          },
          { status: 429 }
        );
      }
      return NextResponse.json(
        { success: false, error: 'Unauthorized: invalid or missing sync secret' },
        { status: 401 }
      );
    }

    clearBruteForceLock(manaraSyncFailCache, syncAuthLockKey);

    // 2. Parse & Validate Top-Level JSON Payload
    let body: ManaraSyncRequestBody;
    try {
      const parsed = await request.json();
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return NextResponse.json(
          { success: false, error: 'Payload must be a JSON object' },
          { status: 400 }
        );
      }
      body = parsed as ManaraSyncRequestBody;
    } catch {
      return NextResponse.json(
        { success: false, error: 'Invalid JSON payload' },
        { status: 400 }
      );
    }

    if (body.dryRun !== undefined && typeof body.dryRun !== 'boolean') {
      return NextResponse.json(
        { success: false, error: 'حقل dryRun يجب أن يكون قيمة منطقية (boolean)' },
        { status: 400 }
      );
    }
    const dryRun = body.dryRun === true;

    // 3A. Dedicated Non-Destructive Absent-Product Reconciliation Action
    //     (Called by sync-worker.mjs ONLY after all batches succeed with 0 failures)
    if (body.action === 'reconcile_absent') {
      if (
        !Array.isArray(body.presentMatCodes) ||
        body.presentMatCodes.length === 0
      ) {
        return NextResponse.json(
          {
            success: false,
            error:
              'يجب إرسال مصفوفة presentMatCodes غير فارغة لتنفيذ مطابقة الأصناف الغائبة بأمان',
          },
          { status: 400 }
        );
      }

      if (body.presentMatCodes.length > MAX_PRESENT_CODES_LIMIT) {
        return NextResponse.json(
          {
            success: false,
            error: `تجاوز عدد الأكواد الحد الأقصى المسموح (${MAX_PRESENT_CODES_LIMIT})`,
          },
          { status: 400 }
        );
      }

      const presentSet = new Set<string>();
      for (let i = 0; i < body.presentMatCodes.length; i++) {
        const rawCode = body.presentMatCodes[i];
        if (typeof rawCode !== 'string' && typeof rawCode !== 'number') {
          return NextResponse.json(
            { success: false, error: `كود غير صالح في presentMatCodes عند الفهرس ${i}` },
            { status: 400 }
          );
        }
        const normalized = normalizeMatCode(String(rawCode));
        if (normalized) {
          presentSet.add(normalized);
        }
      }

      if (presentSet.size === 0) {
        return NextResponse.json(
          {
            success: false,
            error: 'لم يتم العثور على أي أكواد صالحة في presentMatCodes',
          },
          { status: 400 }
        );
      }

      const { totalAbsentInDb, toDeactivate } =
        await findAbsentActiveOrInStockProducts(presentSet);

      let deactivatedCount = toDeactivate.length;
      if (!dryRun && toDeactivate.length > 0) {
        deactivatedCount = await deactivateAbsentProductsSafely(
          toDeactivate.map((p) => p.id)
        );
        revalidateSyncPaths();
      }

      return NextResponse.json({
        success: true,
        action: 'reconcile_absent',
        dryRun,
        summary: {
          presentCount: presentSet.size,
          totalAbsentInDb,
          deactivatedCount,
        },
        sampleAbsentMatCodes: toDeactivate.slice(0, 20).map((p) => p.matCode),
      });
    }

    // 3B. Batch Item Upsert Sync
    if (!Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        { success: false, error: 'يجب إرسال مصفوفة items تحتوي على صنف واحد على الأقل' },
        { status: 400 }
      );
    }

    if (body.items.length > MAX_BATCH_SIZE) {
      return NextResponse.json(
        { success: false, error: `الحد الأقصى للطلب الواحد هو ${MAX_BATCH_SIZE} صنف` },
        { status: 400 }
      );
    }

    if (
      body.reconcileAbsent !== undefined &&
      typeof body.reconcileAbsent !== 'boolean'
    ) {
      return NextResponse.json(
        { success: false, error: 'حقل reconcileAbsent يجب أن يكون قيمة منطقية (boolean)' },
        { status: 400 }
      );
    }
    const reconcileAbsent = body.reconcileAbsent === true;

    const validatedMap = new Map<string, ValidatedManaraItem>();
    for (let i = 0; i < body.items.length; i++) {
      const raw = body.items[i] as RawManaraItem;
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
        return NextResponse.json(
          { success: false, error: `عنصر غير صالح في الفهرس ${i}` },
          { status: 400 }
        );
      }

      const rawIdentifier = raw.matCode ?? raw.sku;
      const matCode =
        typeof rawIdentifier === 'string' || typeof rawIdentifier === 'number'
          ? normalizeMatCode(String(rawIdentifier))
          : '';
      if (!matCode || matCode.length > 64) {
        return NextResponse.json(
          { success: false, error: `حقل matCode / sku مطلوب وصالح في الفهرس ${i}` },
          { status: 400 }
        );
      }

      const nameAr = typeof raw.nameAr === 'string' ? raw.nameAr.trim() : '';
      if (!nameAr || nameAr.length > 300) {
        return NextResponse.json(
          { success: false, error: `حقل nameAr مطلوب وصالح للصنف ${matCode}` },
          { status: 400 }
        );
      }

      const basePrice = Number(raw.basePrice);
      if (
        raw.basePrice === undefined ||
        raw.basePrice === null ||
        raw.basePrice === '' ||
        !Number.isFinite(basePrice) ||
        basePrice < 0
      ) {
        return NextResponse.json(
          { success: false, error: `حقل basePrice غير صالح للصنف ${matCode}` },
          { status: 400 }
        );
      }

      let costPrice: number | null = null;
      if (raw.costPrice !== undefined && raw.costPrice !== null && raw.costPrice !== '') {
        const parsedCost = Number(raw.costPrice);
        if (!Number.isFinite(parsedCost) || parsedCost < 0) {
          return NextResponse.json(
            { success: false, error: `حقل costPrice غير صالح للصنف ${matCode}` },
            { status: 400 }
          );
        }
        costPrice = Math.round(parsedCost * 100) / 100;
      }

      const rawStock = Number(raw.stockQuantity);
      if (
        raw.stockQuantity === undefined ||
        raw.stockQuantity === null ||
        raw.stockQuantity === '' ||
        !Number.isFinite(rawStock)
      ) {
        return NextResponse.json(
          { success: false, error: `حقل stockQuantity غير صالح للصنف ${matCode}` },
          { status: 400 }
        );
      }
      const stockQuantity = Math.max(0, Math.floor(rawStock));

      const barcode =
        raw.barcode !== undefined && raw.barcode !== null && String(raw.barcode).trim() !== ''
          ? String(raw.barcode).trim().slice(0, 100)
          : null;

      const unit =
        raw.unit !== undefined && raw.unit !== null && String(raw.unit).trim() !== ''
          ? String(raw.unit).trim().slice(0, 50)
          : null;

      validatedMap.set(matCode, {
        matCode,
        nameAr,
        barcode,
        unit,
        basePrice,
        costPrice,
        stockQuantity,
      });
    }

    const validatedItems = Array.from(validatedMap.values());
    const matCodes = validatedItems.map((item) => normalizeMatCode(item.matCode));

    const storeSettings = await getStoreSettings();
    const markupPercent = Number.isFinite(storeSettings.manaraMarkupPercent)
      ? storeSettings.manaraMarkupPercent
      : config.markupPercent;
    const syncTime = new Date();

    // 4A. Safe Read-Only Dry-Run Mode (ZERO database mutations)
    if (dryRun) {
      const existingProducts = await prisma.product.findMany({
        where: { matCode: { in: matCodes } },
        select: {
          id: true,
          matCode: true,
          price: true,
          stockQuantity: true,
          isPriceLocked: true,
          isNameLocked: true,
        },
      });

      const existingByMatCode = new Map(
        existingProducts.map((p) => [normalizeMatCode(p.matCode), p])
      );

      let createdCount = 0;
      let updatedCount = 0;
      let priceChangedCount = 0;
      let stockChangedCount = 0;
      let priceLockedSkippedCount = 0;
      let nameLockedSkippedCount = 0;
      let zeroPriceSkipped = 0;

      for (const item of validatedItems) {
        const cleanMatCode = normalizeMatCode(item.matCode);
        const isZeroPrice = item.basePrice <= 0;
        const finalPrice = isZeroPrice
          ? 0
          : Math.round(item.basePrice * (1 + markupPercent / 100) * 100) / 100;

        if (isZeroPrice) zeroPriceSkipped++;

        const existing = existingByMatCode.get(cleanMatCode);
        if (existing) {
          updatedCount++;
          if (existing.isNameLocked) nameLockedSkippedCount++;
          if (existing.stockQuantity !== item.stockQuantity) stockChangedCount++;
          if (!isZeroPrice) {
            if (existing.isPriceLocked) {
              priceLockedSkippedCount++;
            } else if (Math.abs(existing.price - finalPrice) > 0.001) {
              priceChangedCount++;
            }
          }
        } else {
          createdCount++;
        }
      }

      let absentDeactivated = 0;
      if (reconcileAbsent) {
        const { toDeactivate } = await findAbsentActiveOrInStockProducts(
          new Set(matCodes)
        );
        absentDeactivated = toDeactivate.length;
      }

      return NextResponse.json({
        success: true,
        dryRun: true,
        syncedAt: syncTime.toISOString(),
        markupPercent,
        zeroPriceSkipped,
        summary: {
          total: validatedItems.length,
          created: createdCount,
          updated: updatedCount,
          priceChanged: priceChangedCount,
          stockChanged: stockChangedCount,
          priceLockedSkipped: priceLockedSkippedCount,
          nameLockedSkipped: nameLockedSkippedCount,
          zeroPriceSkipped,
          absentDeactivated,
        },
      });
    }

    // 4B. Live Atomic Sync Transaction (Strictly preserves manual images, categories, and publish state)
    let createdCount = 0;
    let updatedCount = 0;
    let priceLockedSkippedCount = 0;
    let nameLockedSkippedCount = 0;
    let zeroPriceSkipped = 0;
    let absentDeactivated = 0;

    await prisma.$transaction(
      async (tx) => {
        const [existingProducts, categories] = await Promise.all([
          tx.product.findMany({
            where: { matCode: { in: matCodes } },
            select: {
              id: true,
              matCode: true,
              isPriceLocked: true,
              isNameLocked: true,
            },
          }),
          tx.category.findMany({
            select: {
              id: true,
              codePrefix: true,
            },
          }),
        ]);

        const existingByMatCode = new Map(
          existingProducts.map((p) => [normalizeMatCode(p.matCode), p])
        );

        const sortedCategories = categories
          .map((cat) => ({
            id: cat.id,
            codePrefix: normalizeMatCode(cat.codePrefix),
          }))
          .filter((cat) => cat.codePrefix.length > 0)
          .sort((a, b) => b.codePrefix.length - a.codePrefix.length);

        const resolveCategoryId = (matCode: string): number | null => {
          const normalized = normalizeMatCode(matCode);
          const match = sortedCategories.find((cat) =>
            normalized.startsWith(cat.codePrefix)
          );
          return match ? match.id : null;
        };

        for (const item of validatedItems) {
          const cleanMatCode = normalizeMatCode(item.matCode);
          const isZeroPrice = item.basePrice <= 0;
          const finalPrice = isZeroPrice
            ? 0
            : Math.round(item.basePrice * (1 + markupPercent / 100) * 100) / 100;

          if (isZeroPrice) {
            zeroPriceSkipped++;
          }

          const existing = existingByMatCode.get(cleanMatCode);

          if (existing) {
            // ONLY update Manara ERP fields — strictly preserve mainImageUrl, ProductImage,
            // categoryId, subCategoryLabel, isActive, publishedAt, description, compareAtPrice.
            const updateData: {
              nameAr?: string;
              barcode: string | null;
              unit: string | null;
              stockQuantity: number;
              manaraBasePrice: number;
              costPrice?: number;
              lastSyncedAt: Date;
              price?: number;
            } = {
              barcode: item.barcode,
              unit: item.unit,
              stockQuantity: item.stockQuantity,
              manaraBasePrice: item.basePrice,
              lastSyncedAt: syncTime,
            };

            if (item.costPrice !== null) {
              updateData.costPrice = item.costPrice;
            }

            if (existing.isNameLocked === false) {
              updateData.nameAr = item.nameAr;
            } else {
              nameLockedSkippedCount++;
            }

            if (!isZeroPrice) {
              if (existing.isPriceLocked === false) {
                updateData.price = finalPrice;
              } else {
                priceLockedSkippedCount++;
              }
            }

            await tx.product.update({
              where: { id: existing.id },
              data: updateData,
            });
            updatedCount++;
          } else {
            const categoryId = resolveCategoryId(cleanMatCode);

            await tx.product.create({
              data: {
                matCode: cleanMatCode,
                nameAr: item.nameAr,
                barcode: item.barcode,
                unit: item.unit,
                stockQuantity: item.stockQuantity,
                manaraBasePrice: item.basePrice,
                costPrice: item.costPrice ?? 0,
                price: finalPrice,
                isPriceLocked: false,
                isNameLocked: false,
                isReviewed: false,
                isActive: false,
                publishedAt: null,
                lastSyncedAt: syncTime,
                categoryId,
              },
            });
            createdCount++;
          }
        }

        // Optional inline non-destructive absent-product reconciliation (single-batch full sync)
        if (reconcileAbsent) {
          const presentSet = new Set(matCodes);
          const allProducts = await tx.product.findMany({
            select: {
              id: true,
              matCode: true,
              stockQuantity: true,
              isActive: true,
            },
          });

          const absentIds = allProducts
            .filter(
              (prod) =>
                !presentSet.has(normalizeMatCode(prod.matCode)) &&
                (prod.stockQuantity > 0 || prod.isActive)
            )
            .map((prod) => prod.id);

          if (absentIds.length > 0) {
            absentDeactivated = await deactivateAbsentProductsSafely(absentIds, tx);
          }
        }
      },
      {
        maxWait: 10000,
        timeout: 60000,
      }
    );

    revalidateSyncPaths();

    return NextResponse.json({
      success: true,
      dryRun: false,
      syncedAt: syncTime.toISOString(),
      markupPercent,
      zeroPriceSkipped,
      summary: {
        total: validatedItems.length,
        created: createdCount,
        updated: updatedCount,
        priceLockedSkipped: priceLockedSkippedCount,
        nameLockedSkipped: nameLockedSkippedCount,
        zeroPriceSkipped,
        absentDeactivated,
      },
    });
  } catch (error: unknown) {
    console.error(
      'Manara sync error:',
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء مزامنة البيانات مع المنارة' },
      { status: 500 }
    );
  }
}
