/**
 * Central Environment Variables Validation (Fail-Closed)
 * 
 * Verifies that all mandatory environment variables are present and non-empty.
 * Throws an explicit error halting execution immediately if any mandatory variable is missing.
 */

const REQUIRED_ENV_VARS = [
  'DATABASE_URL',
  'NEXTAUTH_SECRET',
  'NEXTAUTH_URL',
] as const;

export interface ValidatedEnv {
  DATABASE_URL: string;
  NEXTAUTH_SECRET: string;
  NEXTAUTH_URL: string;
  MANARA_SYNC_API_KEY?: string;
  MANARA_MARKUP_PERCENT: number;
  [key: string]: string | number | undefined;
}

export function getManaraMarkupPercent(): number {
  const raw = process.env.MANARA_MARKUP_PERCENT;
  if (!raw || raw.trim() === '') return 30;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new Error(
      `[Environment Configuration Error] Invalid MANARA_MARKUP_PERCENT value: "${raw}". Expected a non-negative number.`
    );
  }
  return parsed;
}

export function getManaraSyncConfig(): { apiKey: string; markupPercent: number } {
  const apiKey = process.env.MANARA_SYNC_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      '[Fail-Closed Environment Security] Missing or empty required environment variable: MANARA_SYNC_API_KEY'
    );
  }
  return {
    apiKey,
    markupPercent: getManaraMarkupPercent(),
  };
}

export function validateEnv(): ValidatedEnv {
  const missing: string[] = [];

  for (const varName of REQUIRED_ENV_VARS) {
    const val = process.env[varName];
    if (!val || val.trim() === '') {
      missing.push(varName);
    }
  }

  if (missing.length > 0) {
    throw new Error(
      `[Fail-Closed Environment Security] Missing or empty required environment variable(s): ${missing.join(', ')}`
    );
  }

  return {
    DATABASE_URL: process.env.DATABASE_URL!,
    NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET!,
    NEXTAUTH_URL: process.env.NEXTAUTH_URL!,
    MANARA_SYNC_API_KEY: process.env.MANARA_SYNC_API_KEY?.trim() || undefined,
    MANARA_MARKUP_PERCENT: getManaraMarkupPercent(),
  };
}
