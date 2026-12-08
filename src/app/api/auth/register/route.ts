import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import bcrypt from "bcrypt";
import { registerCache, checkRateLimit } from "@/lib/rateLimit";
import {
  buildPhoneLookupCandidates,
  isValidLebanesePhone,
  toCanonicalLebanesePhone,
} from "@/lib/phone";
import { isStaffRole, normalizeRole } from "@/lib/roles";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BCRYPT_CUSTOMER_ROUNDS = 12;

export async function POST(request: Request) {
  try {
    const rawFwd =
      request.headers.get("x-forwarded-for") ||
      request.headers.get("x-real-ip") ||
      "unknown-ip";
    const ip = rawFwd.split(",")[0].trim() || "unknown-ip";

    // Rate Limiting: max 5 registration requests per 15 minutes per IP
    const ipRate = checkRateLimit(registerCache, `register_ip_${ip}`, 5);
    if (!ipRate.success) {
      return NextResponse.json(
        {
          success: false,
          error: "طلبات تسجيل كثيرة جداً. يرجى المحاولة بعد 15 دقيقة.",
        },
        { status: 429 }
      );
    }

    const body: {
      fullName?: unknown;
      phone?: unknown;
      email?: unknown;
      password?: unknown;
    } = await request.json();

    const fullName =
      typeof body.fullName === "string" ? body.fullName.trim() : "";
    const rawPhone = typeof body.phone === "string" ? body.phone.trim() : "";
    const normalizedEmail =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!fullName || fullName.length < 2) {
      return NextResponse.json(
        { success: false, error: "يرجى إدخال الاسم الكامل بشكل صحيح" },
        { status: 400 }
      );
    }

    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      return NextResponse.json(
        {
          success: false,
          error: "يرجى إدخال بريد إلكتروني صحيح (مطلوب لتأكيد الطلبات واستعادة كلمة المرور)",
        },
        { status: 400 }
      );
    }

    if (!rawPhone || !isValidLebanesePhone(rawPhone)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "يرجى إدخال رقم هاتف لبناني صحيح (مثال: 03 123 456 أو 81 123 456)",
        },
        { status: 400 }
      );
    }

    if (!password || password.length < 6) {
      return NextResponse.json(
        {
          success: false,
          error: "يجب أن تتكون كلمة المرور من 6 أحرف على الأقل",
        },
        { status: 400 }
      );
    }

    const canonicalPhone = toCanonicalLebanesePhone(rawPhone);
    const phoneCandidates = buildPhoneLookupCandidates(rawPhone);

    const [existingByPhone, existingByEmail] = await Promise.all([
      prisma.user.findFirst({
        where: { phone: { in: phoneCandidates } },
        select: {
          id: true,
          phone: true,
          email: true,
          role: true,
          passwordHash: true,
        },
      }),
      prisma.user.findUnique({
        where: { email: normalizedEmail },
        select: {
          id: true,
          phone: true,
          email: true,
          role: true,
          passwordHash: true,
        },
      }),
    ]);

    // Reject duplicate email for any registered customer or staff account
    if (existingByEmail) {
      const emailRole = normalizeRole(existingByEmail.role);
      if (
        isStaffRole(emailRole) ||
        existingByEmail.passwordHash !== "GUEST_NO_LOGIN"
      ) {
        return NextResponse.json(
          {
            success: false,
            error:
              "البريد الإلكتروني مسجّل مسبقاً. يرجى تسجيل الدخول أو استخدام خيار استعادة كلمة المرور.",
          },
          { status: 409 }
        );
      }
    }

    // Reject duplicate phone for any registered customer or staff account
    if (existingByPhone) {
      const phoneRole = normalizeRole(existingByPhone.role);
      if (
        isStaffRole(phoneRole) ||
        existingByPhone.passwordHash !== "GUEST_NO_LOGIN"
      ) {
        return NextResponse.json(
          {
            success: false,
            error: "رقم الهاتف هذا مسجّل مسبقاً. يرجى تسجيل الدخول بحسابك.",
          },
          { status: 409 }
        );
      }
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_CUSTOMER_ROUNDS);

    // Anti-Account-Takeover Transaction:
    // NEVER upgrade or attach legacy GUEST_NO_LOGIN orders/addresses to a newly registered account.
    // Archive any legacy guest record under `guest:<id>:<phone>` with isActive=false so its
    // historical orders remain intact in /admin/orders and /track-order, then create a fresh User.
    await prisma.$transaction(async (tx) => {
      const legacyGuestsToArchive = new Map<
        number,
        { id: number; phone: string | null; email: string | null }
      >();

      if (
        existingByPhone &&
        existingByPhone.passwordHash === "GUEST_NO_LOGIN" &&
        !isStaffRole(normalizeRole(existingByPhone.role))
      ) {
        legacyGuestsToArchive.set(existingByPhone.id, existingByPhone);
      }

      if (
        existingByEmail &&
        existingByEmail.passwordHash === "GUEST_NO_LOGIN" &&
        !isStaffRole(normalizeRole(existingByEmail.role))
      ) {
        legacyGuestsToArchive.set(existingByEmail.id, existingByEmail);
      }

      for (const guest of legacyGuestsToArchive.values()) {
        await tx.user.update({
          where: { id: guest.id },
          data: {
            phone: guest.phone ? `guest:${guest.id}:${guest.phone}` : null,
            email: guest.email ? `guest:${guest.id}:${guest.email}` : null,
            isActive: false,
            tokenVersion: { increment: 1 },
          },
        });
      }

      await tx.user.create({
        data: {
          fullName,
          phone: canonicalPhone,
          email: normalizedEmail,
          passwordHash,
          role: "CUSTOMER",
          isActive: true,
          tokenVersion: 0,
        },
      });
    });

    return NextResponse.json(
      {
        success: true,
        message: "تم إنشاء حسابك بنجاح",
        phone: canonicalPhone,
        email: normalizedEmail,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error("Registration API Error:", error);
    return NextResponse.json(
      { success: false, error: "حدث خطأ في الخادم أثناء إنشاء الحساب" },
      { status: 500 }
    );
  }
}
