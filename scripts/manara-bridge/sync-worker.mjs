import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import sql from 'mssql';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from scripts/manara-bridge/.env regardless of working directory
dotenv.config({ path: path.join(__dirname, '.env') });

const BATCH_SIZE = 500;
const IS_DRY_RUN = process.argv.includes('--dry-run');
const LOG_FILE_PATH = path.join(__dirname, 'sync.log');
const MAX_LOG_LINES = 500;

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

function requireEnv(name) {
  const val = process.env[name]?.trim();
  if (!val) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return val;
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
  const rawMatCode = String(row.matCode ?? '').trim();
  const matCode = normalizeMatCode(rawMatCode);
  const nameAr = String(row.nameAr ?? '').trim();
  const barcode = String(row.barcode ?? '').trim();
  const unit = String(row.unit ?? '').trim();
  const rawPrice = Number(row.basePrice ?? 0);
  const basePrice = Number.isFinite(rawPrice) && rawPrice >= 0 ? rawPrice : 0;
  const rawCost = Number(row.costPrice ?? 0);
  const costPrice = Number.isFinite(rawCost) && rawCost >= 0 ? Math.round(rawCost * 100) / 100 : 0;
  const rawStock = Number(row.stockQuantity ?? 0);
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

async function compareWithLocalStoreDb(validEntries) {
  const dbPath = path.resolve(__dirname, '../../prisma/dev.db');
  if (!fs.existsSync(dbPath)) {
    console.log(`⚠️ Local store DB not found at ${dbPath} — skipping comparison.`);
    return;
  }

  try {
    const { DatabaseSync } = await import('node:sqlite');
    const db = new DatabaseSync(dbPath, { readOnly: true });
    const rows = db.prepare('SELECT mat_code, name_ar, price FROM products').all();
    const cats = db.prepare('SELECT id, code_prefix, name_ar FROM categories').all();
    db.close();

    const storeMap = new Map(rows.map((r) => [normalizeMatCode(r.mat_code), r]));
    const sortedCats = cats
      .map((c) => ({ id: c.id, prefix: normalizeMatCode(c.code_prefix), nameAr: c.name_ar }))
      .filter((c) => c.prefix.length > 0)
      .sort((a, b) => b.prefix.length - a.prefix.length);

    let matchedCount = 0;
    let newCount = 0;
    let categoryMatchedNew = 0;

    for (const entry of validEntries) {
      const code = entry.payload.matCode;
      if (storeMap.has(code)) {
        matchedCount++;
      } else {
        newCount++;
        if (sortedCats.some((c) => code.startsWith(c.prefix))) {
          categoryMatchedNew++;
        }
      }
    }

    console.log('\n--- COMPARISON WITH LOCAL prisma/dev.db (after leading-zero normalization) ---');
    console.log(`Store DB total products:         ${storeMap.size}`);
    console.log(`Matched existing products:       ${matchedCount}`);
    console.log(`New products (not in store DB):  ${newCount} (auto-matched to category: ${categoryMatchedNew})`);

    console.log('\n--- FIRST 10 MANARA ITEMS vs prisma/dev.db ---');
    const preview = validEntries.slice(0, 10).map((entry) => {
      const item = entry.payload;
      const existing = storeMap.get(item.matCode);
      const matchedCat = sortedCats.find((c) => item.matCode.startsWith(c.prefix));

      return {
        rawCode: entry.rawMatCode,
        normalized: item.matCode,
        barcode: item.barcode || '-',
        nameAr: item.nameAr.slice(0, 26),
        cost: item.costPrice,
        basePrice: item.basePrice,
        qty: item.stockQuantity,
        category: matchedCat ? matchedCat.prefix : 'NONE',
        storeMatch: existing ? `MATCH (${existing.mat_code})` : 'NEW',
      };
    });
    console.table(preview);
  } catch (err) {
    console.log(`⚠️ Could not compare with local SQLite DB: ${err instanceof Error ? err.message : String(err)}`);
  }
}

async function sendBatch(syncUrl, apiKey, items, batchIndex, totalBatches) {
  const response = await fetch(syncUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
    },
    body: JSON.stringify({ items }),
  });

  let payload;
  try {
    payload = await response.json();
  } catch {
    payload = { error: `Non-JSON response (HTTP ${response.status})` };
  }

  if (!response.ok || !payload?.success) {
    throw new Error(
      `Batch ${batchIndex}/${totalBatches} failed (HTTP ${response.status}): ${payload?.error || JSON.stringify(payload)}`
    );
  }

  return payload;
}

async function main() {
  const startedAt = Date.now();
  const modeLabel = IS_DRY_RUN ? 'DRY-RUN MODE' : 'LIVE SYNC MODE';
  console.log('======================================================');
  console.log(`SHOPAY <-> Al-Manara Sync Bridge (${modeLabel})`);
  console.log('======================================================');
  writeLog('INFO', `Starting sync (${modeLabel})`);

  const sqlConfig = buildSqlConfig();
  let syncUrl = null;
  let apiKey = null;

  if (!IS_DRY_RUN) {
    syncUrl = requireEnv('STORE_SYNC_URL');
    apiKey = requireEnv('MANARA_SYNC_API_KEY');
  }

  let pool;
  try {
    const portInfo = sqlConfig.port ? `:${sqlConfig.port}` : '';
    console.log(`Connecting to SQL Server (${process.env.SQL_SERVER}${portInfo} / ${sqlConfig.database})...`);
    pool = await sql.connect(sqlConfig);
    console.log('✅ Connected to SQL Server successfully (Read-Only query).');

    const result = await pool.request().query(READ_ONLY_QUERY);
    const rawRows = result.recordset || [];
    console.log(`Fetched ${rawRows.length} rows from dbo.mnrMaterial.`);

    const validEntries = [];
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
      validEntries.push(entry);
    }

    // Code format diagnostics (raw vs normalized)
    const rawLengthCounts = new Map();
    const normLengthCounts = new Map();
    let rawLeadingZeroCount = 0;
    for (const entry of validEntries) {
      rawLengthCounts.set(entry.rawMatCode.length, (rawLengthCounts.get(entry.rawMatCode.length) || 0) + 1);
      normLengthCounts.set(entry.payload.matCode.length, (normLengthCounts.get(entry.payload.matCode.length) || 0) + 1);
      if (entry.rawMatCode.startsWith('0')) rawLeadingZeroCount++;
    }

    console.log(`Valid items ready: ${validEntries.length} (skipped empty name/code: ${skippedEmptyName}, zero-price in source: ${zeroPriceInSource})`);
    console.log(`Raw matCode lengths: ${JSON.stringify(Object.fromEntries(rawLengthCounts))} (starting with '0': ${rawLeadingZeroCount})`);
    console.log(`Normalized matCode lengths: ${JSON.stringify(Object.fromEntries(normLengthCounts))}`);

    if (IS_DRY_RUN) {
      await compareWithLocalStoreDb(validEntries);
      writeLog('INFO', `Dry-run completed: fetched=${validEntries.length}, zeroPriceInSource=${zeroPriceInSource}`);
      console.log('\n✅ Dry-run completed safely without sending any data to SHOPAY.');
      return;
    }

    // Send in batches of 500
    const validItems = validEntries.map((e) => e.payload);
    const totalBatches = Math.ceil(validItems.length / BATCH_SIZE);
    const totals = {
      totalSent: 0,
      created: 0,
      updated: 0,
      priceLockedSkipped: 0,
      zeroPriceSkipped: 0,
      failedBatches: 0,
    };

    console.log(`\nSending ${validItems.length} items to ${syncUrl} in ${totalBatches} batch(es) of up to ${BATCH_SIZE}...`);

    for (let i = 0; i < totalBatches; i++) {
      const start = i * BATCH_SIZE;
      const batch = validItems.slice(start, start + BATCH_SIZE);
      const batchNum = i + 1;

      try {
        const res = await sendBatch(syncUrl, apiKey, batch, batchNum, totalBatches);
        const s = res.summary || {};
        totals.totalSent += s.total ?? batch.length;
        totals.created += s.created ?? 0;
        totals.updated += s.updated ?? 0;
        totals.priceLockedSkipped += s.priceLockedSkipped ?? 0;
        totals.zeroPriceSkipped += s.zeroPriceSkipped ?? res.zeroPriceSkipped ?? 0;

        console.log(
          `  [Batch ${batchNum}/${totalBatches}] ✅ sent=${batch.length} | created=${s.created ?? 0} | updated=${s.updated ?? 0} | locked=${s.priceLockedSkipped ?? 0} | zeroPrice=${s.zeroPriceSkipped ?? 0}`
        );
      } catch (err) {
        totals.failedBatches++;
        const errMsg = err instanceof Error ? err.message : String(err);
        writeLog('ERROR', `Batch ${batchNum}/${totalBatches} failed: ${errMsg}`);
        console.error(`  [Batch ${batchNum}/${totalBatches}] ❌ ${errMsg}`);
      }
    }

    const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(2);
    writeLog(
      totals.failedBatches > 0 ? 'ERROR' : 'INFO',
      `Sync finished in ${elapsedSec}s | sent=${totals.totalSent} | created=${totals.created} | updated=${totals.updated} | locked=${totals.priceLockedSkipped} | zeroPrice=${totals.zeroPriceSkipped} | failedBatches=${totals.failedBatches}/${totalBatches}`
    );
    console.log('\n================ FINAL SYNC REPORT ================');
    console.log(`Duration:            ${elapsedSec}s`);
    console.log(`Total Sent:          ${totals.totalSent}`);
    console.log(`Created (Draft):     ${totals.created}`);
    console.log(`Updated:             ${totals.updated}`);
    console.log(`Price Locked Skip:   ${totals.priceLockedSkipped}`);
    console.log(`Zero-Price Skipped:  ${totals.zeroPriceSkipped}`);
    console.log(`Failed Batches:      ${totals.failedBatches}/${totalBatches}`);
    console.log('===================================================');

    if (totals.failedBatches > 0) {
      process.exitCode = 1;
    }
  } finally {
    if (pool) {
      await pool.close();
      console.log('SQL Server connection closed.');
    }
  }
}

main().catch((err) => {
  const errMsg = err instanceof Error ? err.message : String(err);
  writeLog('ERROR', `Fatal sync error: ${errMsg}`);
  console.error('❌ Fatal sync error:', errMsg);
  process.exit(1);
});
