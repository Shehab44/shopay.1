import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { isStaffRole, normalizeRole } from "@/lib/roles";
import {
  OTP_EXPIRY_MINUTES,
  OTP_PURPOSE_PASSWORD_RESET,
  checkOtpRequestGuards,
  createEmailOtpRecord,
} from "@/lib/otp";
import { sendPasswordResetOtpEmail } from "@/lib/email";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const GENERIC_SUCCESS_MESSAGE =
  "إذا كان البريد الإلكتروني مسجّلاً لدينا، فقد أرسلنا رمز تحقق مكوّناً من 6 أرقام إلى بريدك الإلكتروني.";

export async function POST(request: Request) {
  try {
    const rawFwd =
      request.headers.get("x-forwarded-for") ||
      request.headers.get("x-real-ip") ||
      "unknown-ip";
    const ip = rawFwd.split(",")[0].trim() || "unknown-ip";

    const body: { email?: unknown } = await request.json().catch(() => ({}));
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

    if (!email || !EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { success: false, error: "يرجى إدخال بريد إلكتروني صحيح." },
        { status: 400 }
      );
    }

    // Apply uniform IP, email, and 60s resend cooldown guards BEFORE DB lookup
    // to prevent account/email enumeration via timing or rate responses.
    const guard = checkOtpRequestGuards(email, OTP_PURPOSE_PASSWORD_RESET, ip);
    if (!guard.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: guard.error,
          retryAfterSeconds: guard.retryAfterSeconds,
        },
        { status: guard.status }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        isActive: true,
        passwordHash: true,
      },
    });

    if (
      user &&
      user.email &&
      user.isActive &&
      user.passwordHash !== "GUEST_NO_LOGIN" &&
      !isStaffRole(normalizeRole(user.role))
    ) {
      try {
        const { code } = await createEmailOtpRecord({
          identifier: user.email,
          purpose: OTP_PURPOSE_PASSWORD_RESET,
        });

        await sendPasswordResetOtpEmail({
          to: user.email,
          fullName: user.fullName,
          otpCode: code,
          expiresMinutes: OTP_EXPIRY_MINUTES,
        });
      } catch (otpErr: unknown) {
        const maybeStatus = (otpErr as { status?: number; retryAfterSeconds?: number })
          ?.status;
        if (maybeStatus === 429) {
          const retryAfter = (otpErr as { retryAfterSeconds?: number }).retryAfterSeconds;
          return NextResponse.json(
            {
              success: false,
              error:
                otpErr instanceof Error
                  ? otpErr.message
                  : "يرجى الانتظار 60 ثانية قبل إعادة الإرسال.",
              retryAfterSeconds: retryAfter,
            },
            { status: 429 }
          );
        }
        console.error(
          "[Forgot Password OTP Request Error]",
          otpErr instanceof Error ? otpErr.message : String(otpErr)
        );
      }
    }

    // Always return identical generic success response (anti-email-enumeration)
    return NextResponse.json({
      success: true,
      message: GENERIC_SUCCESS_MESSAGE,
      cooldownSeconds: 60,
    });
  } catch (error: unknown) {
    console.error("Forgot password request error:", error);
    return NextResponse.json(
      { success: false, error: "حدث خطأ غير متوقع. يرجى المحاولة لاحقاً." },
      { status: 500 }
    );
  }
}
