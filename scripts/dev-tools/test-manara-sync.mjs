#!/usr/bin/env node
/**
 * Local Integration Test for Manara ERP Sync Bridge & /api/v1/sync/manara
 *
 * Dynamically resolves all paths from the repository root (zero hardcoded paths),
 * loads MANARA_SYNC_API_KEY / MANARA_SYNC_SECRET from root .env automatically,
 * and verifies:
 *   1. Fail-closed HTTP 503 when sync secrets are unset in env
 *   2. Fail-closed HTTP 401 on missing or mismatched x-api-key (timingSafeEqual)
 *   3. Input validation HTTP 400 on malformed payloads
 *   4. sync-worker.mjs --dry-run preview (new, price/stock updated, absent) with ZERO DB mutations
 *   5. Live sync updates price/cost/stock while preserving 100% of mainImageUrl,
 *      ProductImage (STUDIO_WHITE & LIFESTYLE), categoryId, subCategoryLabel, isActive,
 *      isPriceLocked, isNameLocked, and linked OrderItem rows
 *   6. Non-destructive reconciliation of absent products: sets stockQuantity=0 & isActive=false
 *      WITHOUT deleting the product, ProductImage rows, or OrderItem links
 *
 * Cleans up all temporary test records automatically in `finally`.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { registerHooks } from 'node:module';
import { PrismaClient } from '@prisma/client';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '../..');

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

loadEnvFile(path.join(PROJECT_ROOT, '.env'));

// Resolve Next.js `@/*` alias and extensionless TS imports so we can test the real route handler directly
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('@/')) {
      const base = path.join(PROJECT_ROOT, 'src', specifier.slice(2));
      for (const candidate of [
        `${base}.ts`,
        `${base}.tsx`,
        path.join(base, 'index.ts'),
      ]) {
        if (fs.existsSync(candidate)) {
          return {
            shortCircuit: true,
            url: pathToFileURL(candidate).href,
          };
        }
      }
    }
    if (specifier === 'next/server' || specifier === 'next/cache') {
      const resolved = path.join(
        PROJECT_ROOT,
        'node_modules',
        'next',
        `${specifier.slice('next/'.length)}.js`
      );
      if (fs.existsSync(resolved)) {
        return {
          shortCircuit: true,
          url: pathToFileURL(resolved).href,
        };
      }
    }
    return nextResolve(specifier, context);
  },
});

function buildRequest(body, headers = {}) {
  return new Request('http://localhost:3000/api/v1/sync/manara', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

async function main() {
  const { POST } = await import(
    pathToFileURL(
      path.join(PROJECT_ROOT, 'src/app/api/v1/sync/manara/route.ts')
    ).href
  );

  const prisma = new PrismaClient();
  const runId = `TESTSYNC${Date.now()}`;
  const codeA = `${runId}A`; // Existing unlocked product with images + order
  const codeB = `${runId}B`; // Existing locked price/name product
  const codeAbsent = `${runId}ABSENT`; // Absent from export, with images + order
  const codeNew = `${runId}NEW`; // Brand-new product created by sync

  const createdProductIds = [];
  const createdOrderIds = [];
  const tempFixturePath = path.join(os.tmpdir(), `manara-dryrun-${runId}.json`);

  const originalSecret = process.env.MANARA_SYNC_SECRET;
  const originalApiKey = process.env.MANARA_SYNC_API_KEY;
  const activeKey =
    originalSecret?.trim() || originalApiKey?.trim() || `ephemeral-test-key-${runId}`;

  try {
    console.log('1. Testing Fail-Closed Security (503 when unset, 401 on wrong key, 400 on bad input)...');
    delete process.env.MANARA_SYNC_SECRET;
    delete process.env.MANARA_SYNC_API_KEY;
    const res503 = await POST(buildRequest({ items: [] }));
    assert.equal(res503.status, 503, `Expected 503 when secrets unset, got ${res503.status}`);

    process.env.MANARA_SYNC_API_KEY = activeKey;
    const res401Missing = await POST(buildRequest({ items: [] }));
    assert.equal(res401Missing.status, 401, 'Expected 401 on missing API key');

    const res401Wrong = await POST(
      buildRequest({ items: [] }, { 'x-api-key': `${activeKey}-wrong` })
    );
    assert.equal(res401Wrong.status, 401, 'Expected 401 on mismatched API key');

    const res400Bad = await POST(
      buildRequest(
        { items: [{ matCode: 'X1', nameAr: 'Bad', basePrice: -5, stockQuantity: 1 }] },
        { 'x-api-key': activeKey }
      )
    );
    assert.equal(res400Bad.status, 400, 'Expected 400 on negative basePrice');
    console.log('   ✅ Security checks (503 / 401 / 400) passed.');

    console.log('2. Seeding isolated test products, ProductImage (STUDIO_WHITE + LIFESTYLE), and OrderItem...');
    const anyCategory = await prisma.category.findFirst({ select: { id: true } });
    assert.ok(anyCategory, 'Expected at least one category in prisma/dev.db');

    const prodA = await prisma.product.create({
      data: {
        matCode: codeA,
        nameAr: 'صنف اختبار أ قديم',
        categoryId: anyCategory.id,
        subCategoryLabel: 'تصنيف يدوي محفوظ',
        mainImageUrl: 'https://res.cloudinary.com/demo/image/upload/v1/shopay/products/a-main.webp',
        price: 10,
        costPrice: 5,
        manaraBasePrice: 8,
        stockQuantity: 3,
        isActive: true,
        isPriceLocked: false,
        isNameLocked: false,
        images: {
          create: [
            {
              url: 'https://res.cloudinary.com/demo/image/upload/v1/shopay/products/a-main.webp',
              type: 'STUDIO_WHITE',
              sortOrder: 0,
            },
            {
              url: 'https://res.cloudinary.com/demo/image/upload/v1/shopay/products/a-life.webp',
              type: 'LIFESTYLE',
              sortOrder: 1,
            },
          ],
        },
      },
    });
    createdProductIds.push(prodA.id);

    const prodB = await prisma.product.create({
      data: {
        matCode: codeB,
        nameAr: 'اسم يدوي مقفول',
        categoryId: anyCategory.id,
        mainImageUrl: 'https://res.cloudinary.com/demo/image/upload/v1/shopay/products/b-main.webp',
        price: 99.5,
        costPrice: 40,
        manaraBasePrice: 50,
        stockQuantity: 4,
        isActive: true,
        isPriceLocked: true,
        isNameLocked: true,
        images: {
          create: [
            {
              url: 'https://res.cloudinary.com/demo/image/upload/v1/shopay/products/b-main.webp',
              type: 'STUDIO_WHITE',
              sortOrder: 0,
            },
          ],
        },
      },
    });
    createdProductIds.push(prodB.id);

    const prodAbsent = await prisma.product.create({
      data: {
        matCode: codeAbsent,
        nameAr: 'صنف سيغيب عن تصدير المنارة',
        categoryId: anyCategory.id,
        subCategoryLabel: 'فرعي محفوظ',
        mainImageUrl: 'https://res.cloudinary.com/demo/image/upload/v1/shopay/products/absent.webp',
        price: 25,
        stockQuantity: 12,
        isActive: true,
        images: {
          create: [
            {
              url: 'https://res.cloudinary.com/demo/image/upload/v1/shopay/products/absent.webp',
              type: 'LIFESTYLE',
              sortOrder: 0,
            },
          ],
        },
      },
    });
    createdProductIds.push(prodAbsent.id);

    const testOrder = await prisma.order.create({
      data: {
        shippingName: 'Test Customer',
        shippingPhone: '00000000',
        status: 'pending',
        subtotal: 35,
        shippingFee: 0,
        total: 35,
        items: {
          create: [
            { productId: prodA.id, quantity: 1, unitPriceAtOrder: 10 },
            { productId: prodAbsent.id, quantity: 1, unitPriceAtOrder: 25 },
          ],
        },
      },
    });
    createdOrderIds.push(testOrder.id);

    console.log('3. Testing sync-worker.mjs --dry-run (via local JSON fixture) for zero DB mutations...');
    const syncPayloadItems = [
      {
        matCode: codeA,
        nameAr: 'صنف اختبار أ محدّث من المنارة',
        basePrice: 20,
        costPrice: 12.5,
        stockQuantity: 18,
        barcode: 'BC-TEST-A',
        unit: 'قطعة',
      },
      {
        matCode: codeB,
        nameAr: 'اسم المنارة يجب عدم تطبيقه',
        basePrice: 70,
        costPrice: 45,
        stockQuantity: 9,
      },
      {
        matCode: codeNew,
        nameAr: 'صنف جديد من المنارة',
        basePrice: 15,
        costPrice: 8,
        stockQuantity: 5,
      },
    ];
    fs.writeFileSync(tempFixturePath, JSON.stringify({ items: syncPayloadItems }, null, 2));

    const dryRunOutput = execFileSync(
      process.execPath,
      [
        path.join(PROJECT_ROOT, 'scripts/manara-bridge/sync-worker.mjs'),
        '--dry-run',
        `--file=${tempFixturePath}`,
      ],
      { cwd: PROJECT_ROOT, encoding: 'utf8' }
    );
    assert.ok(dryRunOutput.includes('DRY-RUN DIFF REPORT'), 'Dry-run report header missing');
    assert.ok(dryRunOutput.includes('ZERO changes were made to prisma/dev.db'), 'Dry-run confirmation missing');

    // Verify dry-run made ZERO changes in DB
    const prodAAfterDry = await prisma.product.findUnique({ where: { id: prodA.id } });
    assert.equal(prodAAfterDry?.stockQuantity, 3, 'Dry-run must not change stockQuantity');
    assert.equal(prodAAfterDry?.price, 10, 'Dry-run must not change price');
    const newAfterDry = await prisma.product.findUnique({ where: { matCode: codeNew } });
    assert.equal(newAfterDry, null, 'Dry-run must not create new products');
    console.log('   ✅ sync-worker.mjs --dry-run verified with 0 DB mutations.');

    console.log('4. Testing live sync (upsert + manual data preservation)...');
    const syncRes = await POST(
      buildRequest({ items: syncPayloadItems }, { 'x-api-key': activeKey })
    );
    assert.equal(syncRes.status, 200);
    const syncJson = await syncRes.json();
    assert.equal(syncJson.success, true);
    assert.equal(syncJson.summary.created, 1);
    assert.equal(syncJson.summary.updated, 2);
    assert.equal(syncJson.summary.priceLockedSkipped, 1);
    assert.equal(syncJson.summary.nameLockedSkipped, 1);

    const newProd = await prisma.product.findUnique({ where: { matCode: codeNew } });
    assert.ok(newProd, 'Expected new product to be created');
    createdProductIds.push(newProd.id);
    assert.equal(newProd.isActive, false, 'New product should start as unpublished draft');

    const updatedA = await prisma.product.findUnique({
      where: { id: prodA.id },
      include: { images: { orderBy: { sortOrder: 'asc' } }, order_items: true },
    });
    assert.ok(updatedA);
    assert.equal(updatedA.nameAr, 'صنف اختبار أ محدّث من المنارة');
    assert.equal(updatedA.stockQuantity, 18);
    assert.equal(updatedA.manaraBasePrice, 20);
    assert.equal(updatedA.costPrice, 12.5);
    assert.ok(updatedA.price > 20, `Expected marked-up price > 20, got ${updatedA.price}`);
    // Manual data 100% preserved:
    assert.equal(updatedA.mainImageUrl, prodA.mainImageUrl);
    assert.equal(updatedA.images.length, 2);
    assert.equal(updatedA.images[0].type, 'STUDIO_WHITE');
    assert.equal(updatedA.images[1].type, 'LIFESTYLE');
    assert.equal(updatedA.categoryId, anyCategory.id);
    assert.equal(updatedA.subCategoryLabel, 'تصنيف يدوي محفوظ');
    assert.equal(updatedA.isActive, true);
    assert.equal(updatedA.order_items.length, 1);

    const updatedB = await prisma.product.findUnique({
      where: { id: prodB.id },
      include: { images: true },
    });
    assert.ok(updatedB);
    assert.equal(updatedB.stockQuantity, 9);
    assert.equal(updatedB.price, 99.5, 'Locked price must be preserved');
    assert.equal(updatedB.nameAr, 'اسم يدوي مقفول', 'Locked name must be preserved');
    assert.equal(updatedB.images.length, 1);
    console.log('   ✅ Live sync updated price/stock and preserved all images, categories, locks, and orders.');

    console.log('5. Testing non-destructive reconciliation of absent product (NO DELETE)...');
    // Gather all real existing codes EXCEPT codeAbsent so real catalog rows stay untouched!
    const allRealProducts = await prisma.product.findMany({
      where: { id: { not: prodAbsent.id } },
      select: { matCode: true },
    });
    const presentMatCodes = allRealProducts.map((p) => p.matCode);

    const reconcileRes = await POST(
      buildRequest(
        { action: 'reconcile_absent', presentMatCodes },
        { 'x-api-key': activeKey }
      )
    );
    assert.equal(reconcileRes.status, 200);
    const reconcileJson = await reconcileRes.json();
    assert.equal(reconcileJson.success, true);
    assert.equal(reconcileJson.summary.deactivatedCount, 1);

    const afterAbsent = await prisma.product.findUnique({
      where: { id: prodAbsent.id },
      include: { images: true, order_items: true },
    });
    assert.ok(afterAbsent, 'Absent product MUST NOT be deleted!');
    assert.equal(afterAbsent.stockQuantity, 0, 'Absent product stock must be set to 0');
    assert.equal(afterAbsent.isActive, false, 'Absent product must be hidden (isActive=false)');
    assert.equal(afterAbsent.mainImageUrl, prodAbsent.mainImageUrl, 'Absent product mainImageUrl must remain intact');
    assert.equal(afterAbsent.images.length, 1, 'Absent product ProductImage rows must remain intact');
    assert.equal(afterAbsent.order_items.length, 1, 'Absent product OrderItem link must remain intact');
    console.log('   ✅ Absent product safely set to stock=0 & isActive=false with 0 deletions and 0 broken orders.');

    console.log('\n🎉 ALL MANARA SYNC INTEGRATION TESTS PASSED!');
  } finally {
    if (fs.existsSync(tempFixturePath)) {
      fs.unlinkSync(tempFixturePath);
    }
    if (createdOrderIds.length > 0) {
      await prisma.order.deleteMany({ where: { id: { in: createdOrderIds } } });
    }
    if (createdProductIds.length > 0) {
      await prisma.product.deleteMany({ where: { id: { in: createdProductIds } } });
    }
    if (originalSecret === undefined) delete process.env.MANARA_SYNC_SECRET;
    else process.env.MANARA_SYNC_SECRET = originalSecret;
    if (originalApiKey === undefined) delete process.env.MANARA_SYNC_API_KEY;
    else process.env.MANARA_SYNC_API_KEY = originalApiKey;

    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('❌ MANARA SYNC INTEGRATION TEST FAILED:', err);
  process.exit(1);
});
