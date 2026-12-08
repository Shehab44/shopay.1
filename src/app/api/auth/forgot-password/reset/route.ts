import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import prisma from "@/lib/db";
import { isStaffRole, normalizeRole } from "@/lib/roles";
import { OTP_PURPOSE_PASSWORD_RESET, verifyEmailOtp } from "@/lib/otp";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BCRYPT_CUSTOMER_ROUNDS = 12;

export async function POST(request: Request) {
  try {
    const rawFwd =
      request.headers.get("x-forwarded-for") ||
      request.headers.get("x-real-ip") ||
      "unknown-ip";
    const ip = rawFwd.split(",")[0].trim() || "unknown-ip";

    const body: {
      email?: unknown;
      otp?: unknown;
      newPassword?: unknown;
    } = await request.json().catch(() => ({}));

    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const otp = typeof body.otp === "string" ? body.otp.trim() : "";
    const newPassword =
      typeof body.newPassword === "string" ? body.newPassword : "";

    if (!email || !EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { success: false, error: "يرجى إدخال بريد إلكتروني صحيح." },
        { status: 400 }
      );
    }

    if (!newPassword || newPassword.length < 6) {
      return NextResponse.json(
        {
          success: false,
          error: "يجب أن تتكون كلمة المرور الجديدة من 6 أحرف على الأقل.",
        },
        { status: 400 }
      );
    }

    const verification = await verifyEmailOtp({
      identifier: email,
      purpose: OTP_PURPOSE_PASSWORD_RESET,
      code: otp,
      ip,
    });

    if (!verification.ok) {
      return NextResponse.json(
        { success: false, error: verification.error },
        { status: verification.status }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        role: true,
        isActive: true,
        passwordHash: true,
      },
    });

    if (
      !user ||
      !user.isActive ||
      user.passwordHash === "GUEST_NO_LOGIN" ||
      isStaffRole(normalizeRole(user.role))
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "تعذّر إتمام إعادة التعيين. يرجى التحقق من البيانات والمحاولة مجدداً.",
        },
        { status: 400 }
      );
    }

    const nextHash = await bcrypt.hash(newPassword, BCRYPT_CUSTOMER_ROUNDS);
    const now = new Date();

    const consumed = await prisma.$transaction(async (tx) => {
      // Single-use atomic consumption guard
      const markUsed = await tx.otpCode.updateMany({
        where: {
          id: verification.otpId,
          usedAt: null,
        },
        data: { usedAt: now },
      });

      if (markUsed.count !== 1) {
        return false;
      }

      // Update password & increment tokenVersion to immediately revoke all prior sessions
      await tx.user.update({
        where: { id: user.id },
        data: {
          passwordHash: nextHash,
          tokenVersion: { increment: 1 },
        },
      });

      return true;
    });

    if (!consumed) {
      return NextResponse.json(
        {
          success: false,
          error: "تم استخدام رمز التحقق مسبقاً. يرجى طلب رمز جديد.",
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message:
        "تم تعيين كلمة المرور الجديدة بنجاح وإغلاق الجلسات السابقة. يمكنك الآن تسجيل الدخول.",
    });
  } catch (error: unknown) {
    console.error("Forgot password reset error:", error);
    return NextResponse.json(
      { success: false, error: "حدث خطأ غير متوقع أثناء تحديث كلمة المرور." },
      { status: 500 }
    );
  }
}
