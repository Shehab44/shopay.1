import { LRUCache } from 'lru-cache';

/**
 * ⚠️ ملاحظة هامة حول التصميم (In-Memory Caveat):
 * هذا الحل يعتمد على الذاكرة المؤقتة (In-Memory LRU Cache) لحماية مسارات تسجيل الدخول والتسجيل.
 * - إيجابياته: سريع جداً، ولا يرهق قاعدة البيانات، ومثالي لبيئة Node.js/SQLite الحالية (VPS/Local).
 * - محدداته: يتم تفريغ الذاكرة وتصفير العدادات تلقائياً عند إعادة تشغيل السيرفر (Server Restart)
 *   أو عند النشر (Deployment).
 * - المستقبل: عند الانتقال لبيئة استضافة سحابية موزعة (Serverless) أو قاعدة بيانات خارجية،
 *   يجب استبدال هذا الحل بـ Redis أو جدول RateLimit داخل قاعدة البيانات لضمان استمرار الحماية عبر الخوادم المتعددة.
 */

export const BRUTE_FORCE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
export const STAFF_LOGIN_MAX_ATTEMPTS = 5;

const options = {
  max: 5000, // Maximum number of keys to track
  ttl: BRUTE_FORCE_WINDOW_MS, // 15 minutes window
};

// Cache for OTP requests (legacy / future SMS use)
export const otpCache = new LRUCache<string, number>(options);

// Dedicated Email OTP rate-limit caches (IP, email, verify, and uniform 60s resend cooldown)
export const otpRequestIpCache = new LRUCache<string, number>(options);
export const otpRequestEmailCache = new LRUCache<string, number>(options);
export const otpVerifyCache = new LRUCache<string, number>(options);
export const otpResendCooldownCache = new LRUCache<string, number>({
  max: 5000,
  ttl: 60 * 1000, // 60 seconds cooldown
  updateAgeOnGet: false,
  updateAgeOnHas: false,
});

// Cache for Customer Login attempts (Max 5 per 15 mins)
export const loginCache = new LRUCache<string, number>(options);

// Dedicated Brute-Force Lock cache for Staff (/admin/login) failed attempts (5 fails -> 15 min lock)
export const staffLoginLockCache = new LRUCache<string, number>({
  max: 5000,
  ttl: BRUTE_FORCE_WINDOW_MS,
  updateAgeOnGet: false,
  updateAgeOnHas: false,
});

// Cache for Customer Registration attempts (Max 5 per 15 mins per IP)
export const registerCache = new LRUCache<string, number>(options);

// Cache for Guest Order Tracking lookups (Max 15 per 15 mins per IP)
export const trackOrderCache = new LRUCache<string, number>(options);

// Cache for Guest Order Creation (Max 10 per 15 mins per IP)
export const guestOrderCache = new LRUCache<string, number>(options);

// Cache for Contact Form submissions (Max 5 per 15 mins per IP)
export const contactMessageCache = new LRUCache<string, number>(options);

// Cache for Newsletter / Countdown Notify subscriptions (Max 5 per 15 mins per IP)
export const subscriberCache = new LRUCache<string, number>(options);

export function checkRateLimit(
  cache: LRUCache<string, number>,
  key: string,
  limit: number
): { success: boolean; current: number } {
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
 * Checks whether a key is currently locked due to too many failed login attempts.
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
 * Records a single failed login attempt. Once `attempts >= maxAttempts`,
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
