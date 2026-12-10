import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '../..');
const BRIDGE_ENV_PATH = path.join(__dirname, '.env');
const ROOT_ENV_PATH = path.join(PROJECT_ROOT, '.env');

const BATCH_SIZE = 500;
const IS_DRY_RUN = process.argv.includes('--dry-run');
const SKIP_RECONCILE = process.argv.includes('--no-reconcile');
const LOG_FILE_PATH = path.join(__dirname, 'sync.log');
const MAX_LOG_LINES = 500;

/**
 * Lightweight, dependency-free .env loader.
 * Does not overwrite variables already set in process.env.
 */
function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return false;
  const content = fs.readFileSync(envPath, 'utf8').replace(/^\uFEFF/, '');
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
  return true;
}

// Load bridge-specific .env first (highest precedence), then fall back automatically to project root .env
const loadedBridgeEnv = loadEnvFile(BRIDGE_ENV_PATH);
const loadedRootEnv = loadEnvFile(ROOT_ENV_PATH);

function writeLog(level, message) {
  const ts = new Date().toISOString();
  const entry = `[${ts}] [${level}] ${message}`;
  try {
    let lines = [];
    if (fs.existsSync(LOG_FILE_PATH)) {
      const existing = fs.readFileSync(LOG_FILE_PATH, 'utf8');
      lines = existing.split(/\r?\n/).filter((l) => l.length > 0);
    }
    lines.push(entry);
    if (lines.length > MAX_LOG_LINES) {
      lines = lines.slice(lines.length - MAX_LOG_LINES);
    }
    fs.writeFileSync(LOG_FILE_PATH, lines.join('\n') + '\n', 'utf8');
  } catch {
    // Do not fail sync if log file is momentarily locked
  }
}

const READ_ONLY_QUERY = `
  SELECT 
    LTRIM(RTRIM(Code)) AS matCode,
    LTRIM(RTRIM(Name)) AS nameAr,
    COALESCE(
      NULLIF(LTRIM(RTRIM(Barcode1)), ''),
      NULLIF(LTRIM(RTRIM(Barcode2)), ''),
      NULLIF(LTRIM(RTRIM(Barcode3)), ''),
      NULLIF(LTRIM(RTRIM(Barcode4)), ''),
      NULLIF(LTRIM(RTRIM(Barcode5)), ''),
      ''
    ) AS barcode,
    ISNULL(Unit1, '') AS unit,
    ISNULL(EndUser1, 0) AS basePrice,
    CASE
      WHEN ISNULL(AvgCostPrice, 0) > 0 THEN AvgCostPrice
      WHEN ISNULL(LastPurchasePrice, 0) > 0 THEN LastPurchasePrice
      ELSE 0
    END AS costPrice,
    CAST(ISNULL(Qty1, 0) AS INT) AS stockQuantity
  FROM dbo.mnrMaterial
  WHERE Code IS NOT NULL AND LTRIM(RTRIM(Code)) <> ''
`;

function getArgValue(prefix) {
  const match = process.argv.find((arg) => arg.startsWith(prefix));
  if (!match) return null;
  const val = match.slice(prefix.length).trim();
  return val || null;
}

function requireEnv(name) {
  const val = process.env[name]?.trim();
  if (!val) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return val;
}

function resolveSyncSecret() {
  const secret =
    process.env.MANARA_SYNC_SECRET?.trim() ||
    process.env.MANARA_SYNC_API_KEY?.trim();
  if (!secret) {
    throw new Error(
      'Missing required sync secret: set MANARA_SYNC_SECRET or MANARA_SYNC_API_KEY in project .env (or scripts/manara-bridge/.env).'
    );
  }
  return secret;
}

function resolveSyncUrl() {
  const explicit = process.env.STORE_SYNC_URL?.trim();
  if (explicit) return explicit;
  const baseUrl = (process.env.NEXTAUTH_URL?.trim() || 'http://localhost:3000').replace(
    /\/+$/,
    ''
  );
  return `${baseUrl}/api/v1/sync/manara`;
}

function buildSqlConfig() {
  const rawServer = requireEnv('SQL_SERVER');
  const [serverHost, instanceName] = rawServer.split('\\');

  const config = {
    server: serverHost,
    database: requireEnv('SQL_DATABASE'),
    user: requireEnv('SQL_USER'),
    password: requireEnv('SQL_PASSWORD'),
    requestTimeout: 60000,
    connectionTimeout: 30000,
    options: {
      encrypt: false,
      trustServerCertificate: true,
      enableArithAbort: true,
      ...(instanceName ? { instanceName } : {}),
    },
  };

  if (process.env.SQL_PORT && !instanceName) {
    config.port = parseInt(process.env.SQL_PORT, 10);
  }

  return config;
}

function normalizeMatCode(value) {
  return String(value ?? '').trim().replace(/^0+/, '');
}

function normalizeRow(row) {
  const rawIdentifier = row.matCode ?? row.sku ?? row.Code ?? '';
  const rawMatCode = String(rawIdentifier).trim();
  const matCode = normalizeMatCode(rawMatCode);
  const nameAr = String(row.nameAr ?? row.Name ?? '').trim();
  const barcode = String(row.barcode ?? '').trim();
  const unit = String(row.unit ?? '').trim();
  const rawPrice = Number(row.basePrice ?? row.EndUser1 ?? 0);
  const basePrice = Number.isFinite(rawPrice) && rawPrice >= 0 ? rawPrice : 0;
  const rawCost = Number(row.costPrice ?? 0);
  const costPrice =
    Number.isFinite(rawCost) && rawCost >= 0 ? Math.round(rawCost * 100) / 100 : 0;
  const rawStock = Number(row.stockQuantity ?? row.Qty1 ?? 0);
  const stockQuantity = Number.isFinite(rawStock) ? Math.max(0, Math.trunc(rawStock)) : 0;

  return {
    rawMatCode,
    payload: {
      matCode,
      nameAr,
      barcode: barcode || null,
      unit: unit || null,
      basePrice,
      costPrice,
      stockQuantity,
    },
  };
}

async function fetchSourceRows() {
  const exportFileArg =
    getArgValue('--file=') || process.env.MANARA_EXPORT_FILE?.trim() || null;

  if (exportFileArg) {
    const resolvedFile = path.isAbsolute(exportFileArg)
      ? exportFileArg
      : path.resolve(PROJECT_ROOT, exportFileArg);

    if (!fs.existsSync(resolvedFile)) {
      throw new Error(`Manara export file not found: ${resolvedFile}`);
    }

    const rawJson = JSON.parse(
      fs.readFileSync(resolvedFile, 'utf8').replace(/^\uFEFF/, '')
    );
    const rows = Array.isArray(rawJson)
      ? rawJson
      : Array.isArray(rawJson?.items)
      ? rawJson.items
      : null;

    if (!rows) {
      throw new Error(
        `Invalid JSON export format in ${resolvedFile}: expected an array or { "items": [...] }.`
      );
    }

    console.log(`Loaded ${rows.length} rows from JSON export file: ${resolvedFile}`);
    return { sourceLabel: `file:${resolvedFile}`, rows, close: async () => {} };
  }

  let sqlModule;
  try {
    sqlModule = (await import('mssql')).default;
  } catch {
    throw new Error(
      'Package "mssql" is not installed in scripts/manara-bridge. Run "npm --prefix scripts/manara-bridge install" or pass --file=<export.json> for local snapshot preview.'
    );
  }

  const sqlConfig = buildSqlConfig();
  const portInfo = sqlConfig.port ? `:${sqlConfig.port}` : '';
  console.log(
    `Connecting to SQL Server (${process.env.SQL_SERVER}${portInfo} / ${sqlConfig.database})...`
  );
  const pool = await sqlModule.connect(sqlConfig);
  console.log('✅ Connected to SQL Server successfully (Read-Only query).');

  const result = await pool.request().query(READ_ONLY_QUERY);
  const rows = result.recordset || [];
  console.log(`Fetched ${rows.length} rows from dbo.mnrMaterial.`);

  return {
    sourceLabel: `mssql:${process.env.SQL_SERVER}/${sqlConfig.database}`,
    rows,
    close: async () => {
      await pool.close();
      console.log('SQL Server connection closed.');
    },
  };
}

function resolveMarkupPercent(db) {
  try {
    const row = db
      .prepare('SELECT manara_markup_percent FROM store_settings WHERE id = 1')
      .get();
    if (row && Number.isFinite(Number(row.manara_markup_percent))) {
      return Number(row.manara_markup_percent);
    }
  } catch {
    // Fallback to env/default if store_settings table is unavailable
  }
  const envVal = Number(process.env.MANARA_MARKUP_PERCENT);
  return Number.isFinite(envVal) && envVal >= 0 ? envVal : 30;
}

async function compareWithLocalStoreDb(validEntries) {
  const dbPath = path.join(PROJECT_ROOT, 'prisma', 'dev.db');
  if (!fs.existsSync(dbPath)) {
    console.log(`⚠️ Local store DB not found at ${dbPath} — skipping comparison.`);
    return null;
  }

  try {
    const { DatabaseSync } = await import('node:sqlite');
    const db = new DatabaseSync(dbPath, { readOnly: true });
    const rows = db
      .prepare(
        `SELECT id, mat_code, name_ar, price, cost_price, manara_base_price,
                stock_quantity, is_price_locked, is_name_locked, is_active
         FROM products`
      )
      .all();
    const cats = db.prepare('SELECT id, code_prefix, name_ar FROM categories').all();
    const markupPercent = resolveMarkupPercent(db);
    db.close();

    const storeMap = new Map(rows.map((r) => [normalizeMatCode(r.mat_code), r]));
    const sortedCats = cats
      .map((c) => ({
        id: c.id,
        prefix: normalizeMatCode(c.code_prefix),
        nameAr: c.name_ar,
      }))
      .filter((c) => c.prefix.length > 0)
      .sort((a, b) => b.prefix.length - a.prefix.length);

    const exportCodeSet = new Set();
    let matchedCount = 0;
    let newCount = 0;
    let categoryMatchedNew = 0;
    let priceUpdatedCount = 0;
    let stockUpdatedCount = 0;
    let updatedPriceOrStockCount = 0;
    let priceLockedSkippedCount = 0;
    let unchangedCount = 0;

    const sampleChanges = [];

    for (const entry of validEntries) {
      const item = entry.payload;
      const code = item.matCode;
      exportCodeSet.add(code);

      const existing = storeMap.get(code);
      const computedPrice =
        item.basePrice <= 0
          ? 0
          : Math.round(item.basePrice * (1 + markupPercent / 100) * 100) / 100;

      if (!existing) {
        newCount++;
        const matchedCat = sortedCats.find((c) => code.startsWith(c.prefix));
        if (matchedCat) categoryMatchedNew++;
        if (sampleChanges.length < 10) {
          sampleChanges.push({
            status: 'NEW',
            matCode: code,
            nameAr: item.nameAr.slice(0, 24),
            price: `-> ${computedPrice}`,
            stock: `-> ${item.stockQuantity}`,
            category: matchedCat ? matchedCat.prefix : 'NONE',
          });
        }
        continue;
      }

      matchedCount++;
      const isPriceLocked = Boolean(existing.is_price_locked);
      const oldPrice = Number(existing.price ?? 0);
      const oldStock = Number(existing.stock_quantity ?? 0);

      let willUpdatePrice = false;
      if (item.basePrice > 0) {
        if (isPriceLocked) {
          priceLockedSkippedCount++;
        } else if (Math.abs(oldPrice - computedPrice) > 0.001) {
          willUpdatePrice = true;
          priceUpdatedCount++;
        }
      }

      const willUpdateStock = oldStock !== item.stockQuantity;
      if (willUpdateStock) {
        stockUpdatedCount++;
      }

      if (willUpdatePrice || willUpdateStock) {
        updatedPriceOrStockCount++;
        if (sampleChanges.length < 10) {
          sampleChanges.push({
            status:
              willUpdatePrice && willUpdateStock
                ? 'PRICE+STOCK'
                : willUpdatePrice
                ? 'PRICE'
                : 'STOCK',
            matCode: code,
            nameAr: item.nameAr.slice(0, 24),
            price: willUpdatePrice ? `${oldPrice} -> ${computedPrice}` : `${oldPrice}`,
            stock: willUpdateStock ? `${oldStock} -> ${item.stockQuantity}` : `${oldStock}`,
            category: 'PRESERVED',
          });
        }
      } else {
        unchangedCount++;
      }
    }

    const absentRows = [];
    const absentToDeactivate = [];
    for (const [normCode, row] of storeMap.entries()) {
      if (!exportCodeSet.has(normCode)) {
        absentRows.push(row);
        if (Number(row.stock_quantity ?? 0) > 0 || Boolean(row.is_active)) {
          absentToDeactivate.push(row);
        }
      }
    }

    console.log(
      `\n================ DRY-RUN DIFF REPORT (Markup: ${markupPercent}%) ================`
    );
    console.log(`Store DB total products:              ${storeMap.size}`);
    console.log(`Manara export unique items:           ${exportCodeSet.size}`);
    console.log(`-------------------------------------------------------------------`);
    console.log(
      `New items (Draft, not in DB):         ${newCount} (auto-matched category: ${categoryMatchedNew})`
    );
    console.log(`Matched existing items:               ${matchedCount}`);
    console.log(`  ├─ Updated (Price OR Stock):        ${updatedPriceOrStockCount}`);
    console.log(`  │   ├─ Price changes (unlocked):    ${priceUpdatedCount}`);
    console.log(`  │   └─ Stock quantity changes:      ${stockUpdatedCount}`);
    console.log(`  ├─ Price-locked (preserved):        ${priceLockedSkippedCount}`);
    console.log(`  └─ Unchanged (price & stock):       ${unchangedCount}`);
    console.log(`-------------------------------------------------------------------`);
    console.log(`Absent from export (in DB only):      ${absentRows.length}`);
    console.log(
      `  └─ Would safely hide (qty=0, hide): ${absentToDeactivate.length} (NEVER deleted)`
    );
    console.log(
      `===================================================================`
    );

    if (sampleChanges.length > 0) {
      console.log('\n--- SAMPLE NEW / UPDATED ITEMS (up to 10) ---');
      console.table(sampleChanges);
    }

    if (absentToDeactivate.length > 0) {
      console.log('\n--- SAMPLE ABSENT ITEMS TO SAFE-HIDE (qty=0, isActive=false) ---');
      console.table(
        absentToDeactivate.slice(0, 10).map((r) => ({
          matCode: r.mat_code,
          nameAr: String(r.name_ar || '').slice(0, 28),
          currentStock: r.stock_quantity,
          isActive: Boolean(r.is_active),
          action: 'stock=0, isActive=false (NO DELETE)',
        }))
      );
    }

    return {
      storeTotal: storeMap.size,
      exportTotal: exportCodeSet.size,
      newCount,
      matchedCount,
      updatedPriceOrStockCount,
      priceUpdatedCount,
      stockUpdatedCount,
      priceLockedSkippedCount,
      unchangedCount,
      absentTotal: absentRows.length,
      absentToDeactivate: absentToDeactivate.length,
    };
  } catch (err) {
    console.log(
      `⚠️ Could not compare with local SQLite DB: ${err instanceof Error ? err.message : String(err)}`
    );
    return null;
  }
}

async function postSyncPayload(syncUrl, apiKey, body, label) {
  const response = await fetch(syncUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
    },
    body: JSON.stringify(body),
  });

  let payload;
  try {
    payload = await response.json();
  } catch {
    payload = { error: `Non-JSON response (HTTP ${response.status})` };
  }

  if (!response.ok || !payload?.success) {
    throw new Error(
      `${label} failed (HTTP ${response.status}): ${payload?.error || JSON.stringify(payload)}`
    );
  }

  return payload;
}

async function main() {
  const startedAt = Date.now();
  const modeLabel = IS_DRY_RUN ? 'DRY-RUN MODE (READ-ONLY)' : 'LIVE SYNC MODE';

  console.log('======================================================');
  console.log(`SHOPAY <-> Al-Manara Sync Bridge (${modeLabel})`);
  console.log(`Project Root: ${PROJECT_ROOT}`);
  console.log(
    `Env Loaded:   bridge/.env=${loadedBridgeEnv ? 'YES' : 'NO'}, root/.env=${loadedRootEnv ? 'YES' : 'NO'}`
  );
  console.log('======================================================');
  writeLog('INFO', `Starting sync (${modeLabel})`);

  let syncUrl = null;
  let apiKey = null;

  if (!IS_DRY_RUN) {
    syncUrl = resolveSyncUrl();
    apiKey = resolveSyncSecret();
  } else {
    // Validate env visibility during dry-run without requiring live HTTP push
    const hasSecret = Boolean(
      process.env.MANARA_SYNC_SECRET?.trim() || process.env.MANARA_SYNC_API_KEY?.trim()
    );
    console.log(
      `Sync Target:  ${resolveSyncUrl()} (API key configured: ${hasSecret ? 'YES' : 'NO'})`
    );
  }

  const source = await fetchSourceRows();
  try {
    const rawRows = source.rows || [];
    const dedupedByMatCode = new Map();
    let skippedEmptyName = 0;
    let zeroPriceInSource = 0;

    for (const row of rawRows) {
      const entry = normalizeRow(row);
      if (!entry.payload.matCode || !entry.payload.nameAr) {
        skippedEmptyName++;
        continue;
      }
      if (entry.payload.basePrice <= 0) {
        zeroPriceInSource++;
      }
      dedupedByMatCode.set(entry.payload.matCode, entry);
    }

    const validEntries = Array.from(dedupedByMatCode.values());
    console.log(
      `Valid unique items ready: ${validEntries.length} (skipped empty name/code: ${skippedEmptyName}, zero-price in source: ${zeroPriceInSource})`
    );

    if (IS_DRY_RUN) {
      const report = await compareWithLocalStoreDb(validEntries);
      writeLog(
        'INFO',
        `Dry-run completed: source=${source.sourceLabel} | fetched=${validEntries.length} | new=${report?.newCount ?? '?'} | updated=${report?.updatedPriceOrStockCount ?? '?'} | absentToHide=${report?.absentToDeactivate ?? '?'}`
      );
      console.log(
        '\n✅ Dry-run completed safely — ZERO changes were made to prisma/dev.db.'
      );
      return;
    }

    if (validEntries.length === 0) {
      throw new Error(
        'Aborting live sync: source returned 0 valid items (fail-closed protection).'
      );
    }

    // Send items in batches of 500
    const validItems = validEntries.map((e) => e.payload);
    const totalBatches = Math.ceil(validItems.length / BATCH_SIZE);
    const totals = {
      totalSent: 0,
      created: 0,
      updated: 0,
      priceLockedSkipped: 0,
      nameLockedSkipped: 0,
      zeroPriceSkipped: 0,
      absentDeactivated: 0,
      failedBatches: 0,
    };

    console.log(
      `\nSending ${validItems.length} items to ${syncUrl} in ${totalBatches} batch(es) of up to ${BATCH_SIZE}...`
    );

    for (let i = 0; i < totalBatches; i++) {
      const start = i * BATCH_SIZE;
      const batch = validItems.slice(start, start + BATCH_SIZE);
      const batchNum = i + 1;

      try {
        const res = await postSyncPayload(
          syncUrl,
          apiKey,
          { items: batch },
          `Batch ${batchNum}/${totalBatches}`
        );
        const s = res.summary || {};
        totals.totalSent += s.total ?? batch.length;
        totals.created += s.created ?? 0;
        totals.updated += s.updated ?? 0;
        totals.priceLockedSkipped += s.priceLockedSkipped ?? 0;
        totals.nameLockedSkipped += s.nameLockedSkipped ?? 0;
        totals.zeroPriceSkipped += s.zeroPriceSkipped ?? res.zeroPriceSkipped ?? 0;

        console.log(
          `  [Batch ${batchNum}/${totalBatches}] ✅ sent=${batch.length} | created=${s.created ?? 0} | updated=${s.updated ?? 0} | priceLocked=${s.priceLockedSkipped ?? 0} | zeroPrice=${s.zeroPriceSkipped ?? 0}`
        );
      } catch (err) {
        totals.failedBatches++;
        const errMsg = err instanceof Error ? err.message : String(err);
        writeLog('ERROR', `Batch ${batchNum}/${totalBatches} failed: ${errMsg}`);
        console.error(`  [Batch ${batchNum}/${totalBatches}] ❌ ${errMsg}`);
      }
    }

    // Safe Non-Destructive Reconciliation: ONLY run if ALL batches succeeded
    if (!SKIP_RECONCILE && totals.failedBatches === 0) {
      try {
        const presentMatCodes = validItems.map((item) => item.matCode);
        const reconcileRes = await postSyncPayload(
          syncUrl,
          apiKey,
          {
            action: 'reconcile_absent',
            presentMatCodes,
          },
          'Reconcile Absent Items'
        );
        totals.absentDeactivated = reconcileRes.summary?.deactivatedCount ?? 0;
        console.log(
          `  [Reconcile Absent] ✅ safely hidden (stock=0, isActive=false): ${totals.absentDeactivated} (ZERO products deleted)`
        );
      } catch (err) {
        totals.failedBatches++;
        const errMsg = err instanceof Error ? err.message : String(err);
        writeLog('ERROR', `Reconcile absent failed: ${errMsg}`);
        console.error(`  [Reconcile Absent] ❌ ${errMsg}`);
      }
    } else if (totals.failedBatches > 0) {
      console.warn(
        '⚠️ Skipping absent-item reconciliation because one or more sync batches failed.'
      );
    }

    const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(2);
    writeLog(
      totals.failedBatches > 0 ? 'ERROR' : 'INFO',
      `Sync finished in ${elapsedSec}s | sent=${totals.totalSent} | created=${totals.created} | updated=${totals.updated} | priceLocked=${totals.priceLockedSkipped} | absentDeactivated=${totals.absentDeactivated} | failedBatches=${totals.failedBatches}/${totalBatches}`
    );

    console.log('\n================ FINAL SYNC REPORT ================');
    console.log(`Duration:              ${elapsedSec}s`);
    console.log(`Total Sent:            ${totals.totalSent}`);
    console.log(`Created (Draft):       ${totals.created}`);
    console.log(`Updated:               ${totals.updated}`);
    console.log(`Price Locked Skip:     ${totals.priceLockedSkipped}`);
    console.log(`Name Locked Skip:      ${totals.nameLockedSkipped}`);
    console.log(`Zero-Price Skipped:    ${totals.zeroPriceSkipped}`);
    console.log(`Absent Safe-Hidden:    ${totals.absentDeactivated} (NO DELETE)`);
    console.log(`Failed Batches:        ${totals.failedBatches}/${totalBatches}`);
    console.log('===================================================');

    if (totals.failedBatches > 0) {
      process.exitCode = 1;
    }
  } finally {
    await source.close();
  }
}

main().catch((err) => {
  const errMsg = err instanceof Error ? err.message : String(err);
  writeLog('ERROR', `Fatal sync error: ${errMsg}`);
  console.error('❌ Fatal sync error:', errMsg);
  process.exit(1);
});
