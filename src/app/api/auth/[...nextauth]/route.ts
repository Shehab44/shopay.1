/* eslint-disable @typescript-eslint/no-explicit-any */
import NextAuth, { NextAuthOptions } from "next-auth";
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
import { isStaffRole, normalizeRole } from "@/lib/roles";
import { buildPhoneLookupCandidates, normalizeLebaneseCore } from "@/lib/phone";

// Fail-Closed: Validate mandatory environment variables before NextAuth initialization
validateEnv();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function extractClientIp(req: any): string {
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

          return {
            id: user!.id.toString(),
            name: user!.fullName,
            email: user!.email,
            phone: user!.phone,
            role,
          } as any;
        }

        // ============================================================
        // CHANNEL 2: CUSTOMER STOREFRONT (/login) — PHONE ONLY
        // ============================================================
        if (loginType === "customer") {
          const rawPhone = (credentials?.phone || "").trim();

          if (!rawPhone || !password) {
            throw new Error("يرجى إدخال رقم الهاتف وكلمة المرور");
          }

          const phoneCore = normalizeLebaneseCore(rawPhone) || rawPhone;
          const rateLimitKey = `customer_${ip}_${phoneCore}`;

          const { success } = checkRateLimit(loginCache, rateLimitKey, 5);
          if (!success) {
            throw new Error("تجاوزت الحد الأقصى لمحاولات الدخول الخاطئة. يرجى الانتظار لمدة 15 دقيقة.");
          }

          const candidates = buildPhoneLookupCandidates(rawPhone);
          const user = await prisma.user.findFirst({
            where: { phone: { in: candidates } },
          });

          if (!user) {
            throw new Error("رقم الهاتف أو كلمة المرور غير صحيحة");
          }

          const role = normalizeRole(user.role);

          // Strictly isolate: reject ANY staff account on customer portal
          if (isStaffRole(role)) {
            throw new Error("رقم الهاتف أو كلمة المرور غير صحيحة");
          }

          if (user.passwordHash === "GUEST_NO_LOGIN") {
            throw new Error("هذا الرقم مرتبط بطلبات سابقة كضيف. يرجى إنشاء حساب جديد بنفس الرقم لتفعيله.");
          }

          if (!user.isActive) {
            throw new Error("تم تعطيل هذا الحساب. يرجى التواصل مع خدمة العملاء.");
          }

          const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
          if (!isPasswordValid) {
            throw new Error("رقم الهاتف أو كلمة المرور غير صحيحة");
          }

          resetRateLimit(loginCache, rateLimitKey);

          return {
            id: user.id.toString(),
            name: user.fullName,
            phone: user.phone,
            email: user.email,
            role: "CUSTOMER",
          } as any;
        }

        // Fail-Closed: Reject any authentication attempt without an explicit valid channel
        throw new Error("بوابة تسجيل الدخول غير صالحة");
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = ((user as any).role || "CUSTOMER").toUpperCase();
        token.id = user.id;
        token.phone = (user as any).phone ?? null;
        token.email = user.email ?? null;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).role = ((token.role as string) || "CUSTOMER").toUpperCase();
        (session.user as any).id = token.id;
        (session.user as any).phone = token.phone ?? null;
        session.user.email = (token.email as string | null) ?? null;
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
