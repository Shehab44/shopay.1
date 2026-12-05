import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/db';
import { getManaraSyncConfig } from '@/lib/env';
import { getStoreSettings } from '@/lib/store-settings';

const MAX_BATCH_SIZE = 500;

interface RawManaraItem {
  matCode?: unknown;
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

function normalizeMatCode(value: string): string {
  return value.trim().replace(/^0+/, '');
}

function isValidApiKey(provided: string, expected: string): boolean {
  const providedBuf = Buffer.from(provided, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

export async function POST(request: Request) {
  try {
    // 1. Fail-Closed Environment Config & API Key Verification
    let config: { apiKey: string; markupPercent: number };
    try {
      config = getManaraSyncConfig();
    } catch (envError) {
      console.error('Manara sync env configuration error:', envError);
      return NextResponse.json(
        { success: false, error: 'Server configuration error: Manara sync not configured' },
        { status: 500 }
      );
    }

    const providedKey = request.headers.get('x-api-key');
    if (!providedKey || !isValidApiKey(providedKey, config.apiKey)) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: invalid or missing API key' },
        { status: 401 }
      );
    }

    // 2. Parse & Validate Request Payload
    let body: { items?: unknown };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, error: 'Invalid JSON payload' },
        { status: 400 }
      );
    }

    if (!body || !Array.isArray(body.items) || body.items.length === 0) {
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

    const validatedMap = new Map<string, ValidatedManaraItem>();
    for (let i = 0; i < body.items.length; i++) {
      const raw = body.items[i] as RawManaraItem;
      if (!raw || typeof raw !== 'object') {
        return NextResponse.json(
          { success: false, error: `عنصر غير صالح في الفهرس ${i}` },
          { status: 400 }
        );
      }

      const matCode =
        typeof raw.matCode === 'string' || typeof raw.matCode === 'number'
          ? normalizeMatCode(String(raw.matCode))
          : '';
      if (!matCode) {
        return NextResponse.json(
          { success: false, error: `حقل matCode مطلوب في الفهرس ${i}` },
          { status: 400 }
        );
      }

      const nameAr = typeof raw.nameAr === 'string' ? raw.nameAr.trim() : '';
      if (!nameAr) {
        return NextResponse.json(
          { success: false, error: `حقل nameAr مطلوب للصنف ${matCode}` },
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
        if (Number.isFinite(parsedCost) && parsedCost >= 0) {
          costPrice = Math.round(parsedCost * 100) / 100;
        }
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
          ? String(raw.barcode).trim()
          : null;

      const unit =
        raw.unit !== undefined && raw.unit !== null && String(raw.unit).trim() !== ''
          ? String(raw.unit).trim()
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

    // 3. Atomic Sync Transaction
    let createdCount = 0;
    let updatedCount = 0;
    let priceLockedSkippedCount = 0;
    let nameLockedSkippedCount = 0;
    let zeroPriceSkipped = 0;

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
      },
      {
        maxWait: 10000,
        timeout: 60000,
      }
    );

    revalidatePath('/');
    revalidatePath('/admin');

    return NextResponse.json({
      success: true,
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
      },
    });
  } catch (error: unknown) {
    console.error('Manara sync error:', error instanceof Error ? error.message : String(error));
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء مزامنة البيانات مع المنارة' },
      { status: 500 }
    );
  }
}
