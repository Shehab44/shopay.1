import NextAuth, { NextAuthOptions } from "next-auth";
import type { JWT } from "next-auth/jwt";
import CredentialsProvider from "next-auth/providers/credentials";
import prisma from "@/lib/db";
import bcrypt from "bcrypt";
import {
  loginCache,
  staffLoginLockCache,
  STAFF_LOGIN_MAX_ATTEMPTS,
  checkRateLimit,
  resetRateLimit,
  isBruteForceLocked,
  recordFailedLoginAttempt,
  clearBruteForceLock,
} from "@/lib/rateLimit";
import { validateEnv } from "@/lib/env";
import {
  STAFF_SESSION_MAX_AGE_MS,
  isStaffRole,
  normalizeRole,
} from "@/lib/roles";
import { buildPhoneLookupCandidates, normalizeLebaneseCore } from "@/lib/phone";

// Fail-Closed: Validate mandatory environment variables before NextAuth initialization
validateEnv();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface AuthenticatedUser {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  role: string;
  tokenVersion: number;
  staffExpiresAt?: number | null;
}

interface ExtendedToken extends JWT {
  id?: string;
  role?: string;
  phone?: string | null;
  email?: string | null;
  tokenVersion?: number;
  staffExpiresAt?: number | null;
}

interface ExtendedSessionUser {
  id?: string;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  role?: string;
  tokenVersion?: number;
  staffExpiresAt?: number | null;
}

function extractClientIp(
  req: { headers?: Record<string, unknown> } | undefined
): string {
  const raw = req?.headers?.["x-forwarded-for"] || req?.headers?.["x-real-ip"] || "any-ip";
  if (Array.isArray(raw)) return String(raw[0] || "any-ip").trim();
  return String(raw).split(",")[0].trim() || "any-ip";
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        loginType: { label: "نوع الدخول", type: "text" },
        identifier: { label: "رقم الهاتف أو البريد الإلكتروني", type: "text" },
        email: { label: "البريد الإلكتروني", type: "email" },
        phone: { label: "رقم الهاتف", type: "text" },
        password: { label: "كلمة المرور", type: "password" },
      },
      async authorize(credentials, req) {
        const loginType = (credentials?.loginType || "").trim().toLowerCase();
        const password = credentials?.password || "";
        const ip = extractClientIp(req);

        // ============================================================
        // CHANNEL 1: STAFF PORTAL (/admin/login) — EMAIL ONLY
        // ============================================================
        if (loginType === "staff") {
          const email = (credentials?.email || "").trim().toLowerCase();

          if (!email || !password) {
            throw new Error("يرجى إدخال البريد الإلكتروني وكلمة المرور");
          }

          if (!EMAIL_REGEX.test(email)) {
            throw new Error("يرجى إدخال بريد إلكتروني صحيح (لا يُسمح بأرقام الهواتف في بوابة الإدارة)");
          }

          const emailLockKey = `staff_email_${email}`;
          const ipEmailLockKey = `staff_ip_email_${ip}_${email}`;
          const ipLockKey = `staff_ip_${ip}`;

          // Fail-Closed Brute-Force Lock check BEFORE DB query
          const emailLock = isBruteForceLocked(staffLoginLockCache, emailLockKey, STAFF_LOGIN_MAX_ATTEMPTS);
          const ipEmailLock = isBruteForceLocked(staffLoginLockCache, ipEmailLockKey, STAFF_LOGIN_MAX_ATTEMPTS);
          const ipLock = isBruteForceLocked(staffLoginLockCache, ipLockKey, STAFF_LOGIN_MAX_ATTEMPTS * 2);

          if (emailLock.locked || ipEmailLock.locked || ipLock.locked) {
            throw new Error(
              "تم حظر محاولات الدخول مؤقتاً بسبب تكرار المحاولات الخاطئة. يرجى الانتظار لمدة 15 دقيقة."
            );
          }

          const failAndThrow = (customMsg?: string): never => {
            const r1 = recordFailedLoginAttempt(staffLoginLockCache, emailLockKey, STAFF_LOGIN_MAX_ATTEMPTS);
            const r2 = recordFailedLoginAttempt(staffLoginLockCache, ipEmailLockKey, STAFF_LOGIN_MAX_ATTEMPTS);
            recordFailedLoginAttempt(staffLoginLockCache, ipLockKey, STAFF_LOGIN_MAX_ATTEMPTS * 2);

            if (r1.locked || r2.locked) {
              throw new Error(
                "تم حظر محاولات الدخول لمدة 15 دقيقة بعد 5 محاولات فاشلة."
              );
            }
            throw new Error(customMsg || "البريد الإلكتروني أو كلمة المرور غير صحيحة");
          };

          // Lookup strictly by email ONLY
          const user = await prisma.user.findUnique({
            where: { email },
          });

          if (!user || user.passwordHash === "GUEST_NO_LOGIN") {
            failAndThrow();
          }

          const role = normalizeRole(user!.role);

          // Strictly require staff role (ADMIN, ACCOUNTANT, PHOTOGRAPHER) — reject CUSTOMER
          if (!isStaffRole(role)) {
            failAndThrow();
          }

          const isPasswordValid = await bcrypt.compare(password, user!.passwordHash);
          if (!isPasswordValid) {
            failAndThrow();
          }

          if (!user!.isActive) {
            failAndThrow("تم تعطيل هذا الحساب الإداري. يرجى التواصل مع المدير العام.");
          }

          // Clear brute-force counters on successful staff authentication
          clearBruteForceLock(staffLoginLockCache, emailLockKey);
          clearBruteForceLock(staffLoginLockCache, ipEmailLockKey);
          clearBruteForceLock(staffLoginLockCache, ipLockKey);

          const staffAuthUser: AuthenticatedUser = {
            id: user!.id.toString(),
            name: user!.fullName,
            email: user!.email,
            phone: user!.phone,
            role,
            tokenVersion: user!.tokenVersion,
            staffExpiresAt: Date.now() + STAFF_SESSION_MAX_AGE_MS,
          };
          return staffAuthUser;
        }

        // ============================================================
        // CHANNEL 2: CUSTOMER STOREFRONT (/login) — PHONE OR EMAIL
        // ============================================================
        if (loginType === "customer") {
          const rawIdentifier = (
            credentials?.identifier ||
            credentials?.phone ||
            credentials?.email ||
            ""
          ).trim();

          if (!rawIdentifier || !password) {
            throw new Error("يرجى إدخال رقم الهاتف أو البريد الإلكتروني وكلمة المرور");
          }

          const isEmailLookup = EMAIL_REGEX.test(rawIdentifier);
          const lookupKey = isEmailLookup
            ? rawIdentifier.toLowerCase()
            : normalizeLebaneseCore(rawIdentifier) || rawIdentifier;
          const rateLimitKey = `customer_${ip}_${lookupKey}`;

          const { success } = checkRateLimit(loginCache, rateLimitKey, 5);
          if (!success) {
            throw new Error(
              "تجاوزت الحد الأقصى لمحاولات الدخول الخاطئة. يرجى الانتظار لمدة 15 دقيقة."
            );
          }

          const user = isEmailLookup
            ? await prisma.user.findUnique({
                where: { email: rawIdentifier.toLowerCase() },
              })
            : await prisma.user.findFirst({
                where: { phone: { in: buildPhoneLookupCandidates(rawIdentifier) } },
              });

          if (!user) {
            throw new Error("بيانات الدخول غير صحيحة");
          }

          const role = normalizeRole(user.role);

          // Strictly isolate: reject ANY staff account on customer portal
          if (isStaffRole(role)) {
            throw new Error("بيانات الدخول غير صحيحة");
          }

          if (user.passwordHash === "GUEST_NO_LOGIN") {
            throw new Error(
              "هذا الرقم مرتبط بطلب سابق كضيف ولا يملك حساباً مسجّلاً. يرجى إنشاء حساب جديد."
            );
          }

          if (!user.isActive) {
            throw new Error("تم تعطيل هذا الحساب. يرجى التواصل مع خدمة العملاء.");
          }

          const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
          if (!isPasswordValid) {
            throw new Error("بيانات الدخول غير صحيحة");
          }

          resetRateLimit(loginCache, rateLimitKey);

          const customerAuthUser: AuthenticatedUser = {
            id: user.id.toString(),
            name: user.fullName,
            phone: user.phone,
            email: user.email,
            role: "CUSTOMER",
            tokenVersion: user.tokenVersion,
            staffExpiresAt: null,
          };
          return customerAuthUser;
        }

        // Fail-Closed: Reject any authentication attempt without an explicit valid channel
        throw new Error("بوابة تسجيل الدخول غير صالحة");
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      const extToken = token as ExtendedToken;
      if (user) {
        const authUser = user as unknown as AuthenticatedUser;
        const normalized = normalizeRole(authUser.role) || "CUSTOMER";
        extToken.role = normalized;
        extToken.id = authUser.id;
        extToken.phone = authUser.phone ?? null;
        extToken.email = authUser.email ?? null;
        extToken.tokenVersion =
          typeof authUser.tokenVersion === "number" ? authUser.tokenVersion : 0;
        extToken.staffExpiresAt = isStaffRole(normalized)
          ? typeof authUser.staffExpiresAt === "number"
            ? authUser.staffExpiresAt
            : Date.now() + STAFF_SESSION_MAX_AGE_MS
          : null;
      }

      if (trigger === "update" && session && typeof session === "object") {
        const updatePayload = session as { name?: unknown; email?: unknown };
        if (typeof updatePayload.name === "string" && updatePayload.name.trim()) {
          extToken.name = updatePayload.name.trim();
        }
        if (typeof updatePayload.email === "string" && updatePayload.email.trim()) {
          extToken.email = updatePayload.email.trim().toLowerCase();
        }
      }

      return extToken;
    },
    async session({ session, token }) {
      const extToken = token as ExtendedToken;
      const role = normalizeRole(extToken.role) || "CUSTOMER";

      // Immediate DB revocation check for customer sessions (isActive & tokenVersion)
      if (!isStaffRole(role)) {
        const userId = parseInt(String(extToken.id ?? ""), 10);
        if (isNaN(userId) || typeof extToken.tokenVersion !== "number") {
          return { expires: new Date(0).toISOString() };
        }

        const dbCustomer = await prisma.user.findUnique({
          where: { id: userId },
          select: {
            fullName: true,
            email: true,
            phone: true,
            role: true,
            isActive: true,
            tokenVersion: true,
          },
        });

        if (
          !dbCustomer ||
          !dbCustomer.isActive ||
          isStaffRole(normalizeRole(dbCustomer.role)) ||
          dbCustomer.tokenVersion !== extToken.tokenVersion
        ) {
          return { expires: new Date(0).toISOString() };
        }

        if (session.user) {
          const extUser = session.user as ExtendedSessionUser;
          extUser.name = dbCustomer.fullName;
          extUser.role = "CUSTOMER";
          extUser.id = String(userId);
          extUser.phone = dbCustomer.phone ?? null;
          extUser.email = dbCustomer.email ?? null;
          extUser.tokenVersion = dbCustomer.tokenVersion;
          extUser.staffExpiresAt = null;
        }
        return session;
      }

      if (session.user) {
        const extUser = session.user as ExtendedSessionUser;
        extUser.role = role;
        extUser.id = extToken.id;
        extUser.phone = extToken.phone ?? null;
        extUser.email = extToken.email ?? null;
        extUser.tokenVersion =
          typeof extToken.tokenVersion === "number"
            ? extToken.tokenVersion
            : undefined;
        extUser.staffExpiresAt =
          typeof extToken.staffExpiresAt === "number"
            ? extToken.staffExpiresAt
            : null;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  secret: process.env.NEXTAUTH_SECRET,
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
