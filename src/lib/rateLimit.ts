import { LRUCache } from 'lru-cache';

/**
 * Pluggable Rate Limiter Layer (Ready for Upstash Redis / Distributed Store in 10.3).
 *
 * Uses In-Memory LRU caches by default when distributed Redis credentials are absent,
 * while exposing a clean RateLimitStore contract and safe `getClientIp()` extractor.
 */

export const BRUTE_FORCE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
export const ONE_MINUTE_WINDOW_MS = 60 * 1000; // 1 minute
export const STAFF_LOGIN_MAX_ATTEMPTS = 5;

export interface RateLimitDecision {
  success: boolean;
  current: number;
}

export interface RateLimitStore {
  check(key: string, limit: number): RateLimitDecision;
  reset(key: string): void;
}

export class InMemoryLruRateLimitStore implements RateLimitStore {
  private readonly cache: LRUCache<string, number>;

  constructor(max: number, ttlMs: number, sliding = false) {
    this.cache = new LRUCache<string, number>({
      max,
      ttl: ttlMs,
      updateAgeOnGet: sliding,
      updateAgeOnHas: sliding,
    });
  }

  check(key: string, limit: number): RateLimitDecision {
    return checkRateLimit(this.cache, key, limit);
  }

  reset(key: string): void {
    this.cache.delete(key);
  }
}

const fifteenMinOptions = {
  max: 5000,
  ttl: BRUTE_FORCE_WINDOW_MS,
  updateAgeOnGet: false,
  updateAgeOnHas: false,
};

const oneMinOptions = {
  max: 10000,
  ttl: ONE_MINUTE_WINDOW_MS,
  updateAgeOnGet: false,
  updateAgeOnHas: false,
};

// Cache for OTP requests (legacy / future SMS use)
export const otpCache = new LRUCache<string, number>(fifteenMinOptions);

// Dedicated Email OTP rate-limit caches (IP, email, verify, and uniform 60s resend cooldown)
export const otpRequestIpCache = new LRUCache<string, number>(fifteenMinOptions);
export const otpRequestEmailCache = new LRUCache<string, number>(fifteenMinOptions);
export const otpVerifyCache = new LRUCache<string, number>(fifteenMinOptions);
export const otpResendCooldownCache = new LRUCache<string, number>({
  max: 5000,
  ttl: ONE_MINUTE_WINDOW_MS,
  updateAgeOnGet: false,
  updateAgeOnHas: false,
});

// Cache for Customer Login attempts (Max 5 per 15 mins)
export const loginCache = new LRUCache<string, number>(fifteenMinOptions);

// Dedicated Brute-Force Lock cache for Staff (/admin/login) failed attempts (5 fails -> 15 min lock)
export const staffLoginLockCache = new LRUCache<string, number>(fifteenMinOptions);

// Cache for Customer Registration attempts (Max 5 per 15 mins per IP)
export const registerCache = new LRUCache<string, number>(fifteenMinOptions);

// Cache for Guest Order Tracking lookups (Max 15 per 15 mins per IP)
export const trackOrderCache = new LRUCache<string, number>(fifteenMinOptions);

// Cache for Guest Order Creation (Max 10 per 15 mins per IP)
export const guestOrderCache = new LRUCache<string, number>(fifteenMinOptions);

// Cache for Authenticated Customer Order Creation (Max 15 per 15 mins per user+IP)
export const customerOrderCache = new LRUCache<string, number>(fifteenMinOptions);

// Cache for Contact Form submissions (Max 5 per 15 mins per IP)
export const contactMessageCache = new LRUCache<string, number>(fifteenMinOptions);

// Cache for Newsletter / Countdown Notify subscriptions (Max 5 per 15 mins per IP)
export const subscriberCache = new LRUCache<string, number>(fifteenMinOptions);

// Cache for Search Suggestions (Max 60 per 1 min per IP)
export const searchSuggestionsCache = new LRUCache<string, number>(oneMinOptions);

// Cache for Quick View API lookups (Max 90 per 1 min per IP)
export const quickViewCache = new LRUCache<string, number>(oneMinOptions);

// Cache for MegaMenu Lazy Category Preview lookups (Max 90 per 1 min per IP)
export const categoryPreviewCache = new LRUCache<string, number>(oneMinOptions);

// Cache for Customer Password Changes (Max 5 per 15 mins per user+IP)
export const changePasswordCache = new LRUCache<string, number>(fifteenMinOptions);

// Cache for Admin/Staff Image Uploads (Max 40 per 1 min per user+IP)
export const uploadCache = new LRUCache<string, number>(oneMinOptions);

// Cache for Failed Manara Sync Authentication attempts (Max 10 fails per 15 mins per IP)
export const manaraSyncFailCache = new LRUCache<string, number>(fifteenMinOptions);

const SAFE_IP_CHARS_RE = /^[0-9a-fA-F:.\-\[\]]+$/;

function normalizeIpCandidate(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  let candidate = raw.trim();
  if (!candidate) return null;

  // Strip IPv4 port suffix (e.g. "203.0.113.5:54321" -> "203.0.113.5")
  if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(candidate)) {
    candidate = candidate.slice(0, candidate.lastIndexOf(':'));
  }

  // Strip IPv6 brackets (e.g. "[::1]:3000" -> "::1")
  if (candidate.startsWith('[')) {
    const closeIdx = candidate.indexOf(']');
    if (closeIdx > 1) {
      candidate = candidate.slice(1, closeIdx);
    }
  }

  candidate = candidate.slice(0, 64);
  if (!candidate || !SAFE_IP_CHARS_RE.test(candidate)) {
    return null;
  }

  return candidate;
}

type HeaderSource =
  | Request
  | Headers
  | { headers?: Headers | Record<string, unknown> }
  | null
  | undefined;

function readHeaderValue(source: HeaderSource, name: string): string | null {
  if (!source) return null;

  if (typeof Headers !== 'undefined' && source instanceof Headers) {
    return source.get(name);
  }

  if ('headers' in source && source.headers) {
    const hdrs = source.headers;
    if (typeof (hdrs as Headers).get === 'function') {
      return (hdrs as Headers).get(name);
    }
    const record = hdrs as Record<string, unknown>;
    const raw = record[name] ?? record[name.toLowerCase()];
    if (Array.isArray(raw)) {
      return typeof raw[0] === 'string' ? raw[0] : null;
    }
    return typeof raw === 'string' ? raw : null;
  }

  return null;
}

/**
 * Unified, safe client IP extractor that prioritizes authoritative edge proxy headers:
 * 1. `cf-connecting-ip` (Cloudflare)
 * 2. `x-real-ip` (Vercel / Nginx)
 * 3. First valid sanitized entry in `x-forwarded-for`
 * Validates character set and length to prevent cache-key spoofing / memory abuse.
 */
export function getClientIp(source: HeaderSource): string {
  const cfIp = normalizeIpCandidate(readHeaderValue(source, 'cf-connecting-ip'));
  if (cfIp) return cfIp;

  const realIp = normalizeIpCandidate(readHeaderValue(source, 'x-real-ip'));
  if (realIp) return realIp;

  const xff = readHeaderValue(source, 'x-forwarded-for');
  if (xff) {
    const parts = xff.split(',');
    for (const part of parts) {
      const clean = normalizeIpCandidate(part);
      if (clean) return clean;
    }
  }

  return 'unknown-ip';
}

export function checkRateLimit(
  cache: LRUCache<string, number>,
  key: string,
  limit: number
): RateLimitDecision {
  const currentCount = cache.get(key) || 0;

  if (currentCount >= limit) {
    return { success: false, current: currentCount };
  }

  cache.set(key, currentCount + 1);
  return { success: true, current: currentCount + 1 };
}

export function resetRateLimit(cache: LRUCache<string, number>, key: string) {
  cache.delete(key);
}

/**
 * Checks whether a key is currently locked due to too many failed attempts.
 * Does NOT increment the counter.
 */
export function isBruteForceLocked(
  cache: LRUCache<string, number>,
  key: string,
  maxAttempts: number = STAFF_LOGIN_MAX_ATTEMPTS
): { locked: boolean; attempts: number; remainingAttempts: number } {
  const attempts = cache.get(key) || 0;
  return {
    locked: attempts >= maxAttempts,
    attempts,
    remainingAttempts: Math.max(0, maxAttempts - attempts),
  };
}

/**
 * Records a single failed attempt. Once `attempts >= maxAttempts`,
 * the key stays locked for the full 15-minute TTL window.
 */
export function recordFailedLoginAttempt(
  cache: LRUCache<string, number>,
  key: string,
  maxAttempts: number = STAFF_LOGIN_MAX_ATTEMPTS
): { locked: boolean; attempts: number; remainingAttempts: number } {
  const nextAttempts = (cache.get(key) || 0) + 1;
  cache.set(key, nextAttempts, { ttl: BRUTE_FORCE_WINDOW_MS });
  return {
    locked: nextAttempts >= maxAttempts,
    attempts: nextAttempts,
    remainingAttempts: Math.max(0, maxAttempts - nextAttempts),
  };
}

/**
 * Clears brute-force lock state after a successful authentication.
 */
export function clearBruteForceLock(cache: LRUCache<string, number>, key: string) {
  cache.delete(key);
}
