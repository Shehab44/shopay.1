import crypto from "crypto";
import prisma from "@/lib/db";
import {
  checkRateLimit,
  otpRequestEmailCache,
  otpRequestIpCache,
  otpResendCooldownCache,
  otpVerifyCache,
} from "@/lib/rateLimit";

export const OTP_PURPOSE_PASSWORD_RESET = "PASSWORD_RESET" as const;
export const OTP_EXPIRY_MINUTES = 10;
export const OTP_EXPIRY_MS = OTP_EXPIRY_MINUTES * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_SECONDS = 60;
export const OTP_RESEND_COOLDOWN_MS = OTP_RESEND_COOLDOWN_SECONDS * 1000;

function getOtpPepper(): string {
  const secret = process.env.NEXTAUTH_SECRET?.trim();
  if (!secret) {
    throw new Error(
      "[Fail-Closed OTP Security] Missing NEXTAUTH_SECRET for OTP hashing pepper"
    );
  }
  return secret;
}

export function normalizeOtpIdentifier(identifier: string): string {
  return identifier.trim().toLowerCase();
}

/**
 * Generates a cryptographically strong 6-digit numeric OTP in [100000, 999999].
 */
export function generateOtpCode(): string {
  return String(crypto.randomInt(100000, 1000000));
}

/**
 * Hashes an OTP code with SHA-256 + NEXTAUTH_SECRET pepper + scoped identifier/purpose.
 * Raw OTP codes are NEVER stored in the database.
 */
export function hashOtpCode(
  identifier: string,
  purpose: string,
  rawCode: string
): string {
  const normalizedId = normalizeOtpIdentifier(identifier);
  const pepper = getOtpPepper();
  return crypto
    .createHash("sha256")
    .update(`${pepper}:${purpose}:${normalizedId}:${rawCode.trim()}`)
    .digest("hex");
}

function timingSafeHexEqual(aHex: string, bHex: string): boolean {
  const aBuf = Buffer.from(aHex, "utf8");
  const bBuf = Buffer.from(bHex, "utf8");
  if (aBuf.length !== bBuf.length) return false;
  return crypto.timingSafeEqual(aBuf, bBuf);
}

/**
 * Checks IP + email rate limits AND uniform 60-second resend cooldown
 * BEFORE checking whether the user exists (prevents email enumeration).
 */
export function checkOtpRequestGuards(
  identifier: string,
  purpose: string,
  ip: string
):
  | { allowed: true }
  | { allowed: false; status: 429; error: string; retryAfterSeconds?: number } {
  const normalizedId = normalizeOtpIdentifier(identifier);

  const ipLimit = checkRateLimit(otpRequestIpCache, `otp_req_ip_${ip}`, 10);
  if (!ipLimit.success) {
    return {
      allowed: false,
      status: 429,
      error: "طلبات تحقق كثيرة جداً. يرجى الانتظار 15 دقيقة قبل المحاولة مجدداً.",
    };
  }

  const cooldownKey = `otp_cd_${purpose}_${normalizedId}`;
  const cooldownUntil = otpResendCooldownCache.get(cooldownKey);
  if (cooldownUntil && cooldownUntil > Date.now()) {
    const remaining = Math.max(1, Math.ceil((cooldownUntil - Date.now()) / 1000));
    return {
      allowed: false,
      status: 429,
      error: `يرجى الانتظار ${remaining} ثانية قبل طلب رمز جديد.`,
      retryAfterSeconds: remaining,
    };
  }

  const emailLimit = checkRateLimit(
    otpRequestEmailCache,
    `otp_req_id_${purpose}_${normalizedId}`,
    5
  );
  if (!emailLimit.success) {
    return {
      allowed: false,
      status: 429,
      error: "تجاوزت الحد المسموح لطلب رموز التحقق. يرجى المحاولة بعد 15 دقيقة.",
    };
  }

  otpResendCooldownCache.set(cooldownKey, Date.now() + OTP_RESEND_COOLDOWN_MS);
  return { allowed: true };
}

/**
 * Issues a single-use hashed OTP for an existing verified account,
 * invalidating any prior active codes for the same identifier & purpose.
 */
export async function createEmailOtpRecord({
  identifier,
  purpose,
}: {
  identifier: string;
  purpose: string;
}): Promise<{ code: string; expiresAt: Date }> {
  const normalizedId = normalizeOtpIdentifier(identifier);
  const now = new Date();

  // DB-level resend cooldown safeguard in case server restarted
  const latest = await prisma.otpCode.findFirst({
    where: {
      identifier: normalizedId,
      purpose,
      usedAt: null,
      expiresAt: { gt: now },
    },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });

  if (latest && now.getTime() - latest.createdAt.getTime() < OTP_RESEND_COOLDOWN_MS) {
    const remaining = Math.max(
      1,
      Math.ceil((OTP_RESEND_COOLDOWN_MS - (now.getTime() - latest.createdAt.getTime())) / 1000)
    );
    throw Object.assign(new Error(`يرجى الانتظار ${remaining} ثانية قبل طلب رمز جديد.`), {
      status: 429,
      retryAfterSeconds: remaining,
    });
  }

  const rawCode = generateOtpCode();
  const codeHash = hashOtpCode(normalizedId, purpose, rawCode);
  const expiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);

  await prisma.$transaction([
    // Invalidate all older unused codes for this identifier & purpose
    prisma.otpCode.updateMany({
      where: {
        identifier: normalizedId,
        purpose,
        usedAt: null,
      },
      data: { usedAt: now },
    }),
    prisma.otpCode.create({
      data: {
        phone: "",
        code: "", // Never store plaintext OTP
        identifier: normalizedId,
        codeHash,
        purpose,
        attempts: 0,
        expiresAt,
      },
    }),
  ]);

  return { code: rawCode, expiresAt };
}

export type VerifyOtpResult =
  | { ok: true; otpId: number }
  | { ok: false; status: 400 | 429; error: string };

/**
 * Validates a 6-digit OTP against the latest active hashed record.
 * Enforces rate limit, 10-min expiry, max 5 attempts (auto-invalidating on 5th fail),
 * and constant-time hash comparison. Caller consumes `otpId` atomically inside its transaction.
 */
export async function verifyEmailOtp({
  identifier,
  purpose,
  code,
  ip,
}: {
  identifier: string;
  purpose: string;
  code: string;
  ip: string;
}): Promise<VerifyOtpResult> {
  const normalizedId = normalizeOtpIdentifier(identifier);
  const cleanCode = code.trim();

  const rate = checkRateLimit(
    otpVerifyCache,
    `otp_verify_${ip}_${normalizedId}`,
    10
  );
  if (!rate.success) {
    return {
      ok: false,
      status: 429,
      error: "محاولات تحقق كثيرة جداً. يرجى الانتظار 15 دقيقة والمحاولة مجدداً.",
    };
  }

  if (!/^\d{6}$/.test(cleanCode)) {
    return {
      ok: false,
      status: 400,
      error: "يرجى إدخال رمز تحقق مكوّن من 6 أرقام.",
    };
  }

  const now = new Date();
  const record = await prisma.otpCode.findFirst({
    where: {
      identifier: normalizedId,
      purpose,
      usedAt: null,
      expiresAt: { gt: now },
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      codeHash: true,
      attempts: true,
    },
  });

  if (!record || !record.codeHash) {
    return {
      ok: false,
      status: 400,
      error: "رمز التحقق غير صحيح أو منتهي الصلاحية. يرجى طلب رمز جديد.",
    };
  }

  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    await prisma.otpCode.update({
      where: { id: record.id },
      data: { usedAt: now },
    });
    return {
      ok: false,
      status: 400,
      error: "تم إلغاء الرمز لتجاوز الحد الأقصى للمحاولات. يرجى طلب رمز جديد.",
    };
  }

  const expectedHash = hashOtpCode(normalizedId, purpose, cleanCode);
  const isMatch = timingSafeHexEqual(expectedHash, record.codeHash);

  if (!isMatch) {
    const nextAttempts = record.attempts + 1;
    const exhausted = nextAttempts >= OTP_MAX_ATTEMPTS;

    await prisma.otpCode.update({
      where: { id: record.id },
      data: {
        attempts: nextAttempts,
        ...(exhausted ? { usedAt: now } : {}),
      },
    });

    if (exhausted) {
      return {
        ok: false,
        status: 400,
        error: "تم إلغاء الرمز بعد 5 محاولات خاطئة. يرجى طلب رمز تحقق جديد.",
      };
    }

    const remaining = OTP_MAX_ATTEMPTS - nextAttempts;
    return {
      ok: false,
      status: 400,
      error: `رمز التحقق غير صحيح (المتبقي ${remaining} محاولات).`,
    };
  }

  return { ok: true, otpId: record.id };
}
