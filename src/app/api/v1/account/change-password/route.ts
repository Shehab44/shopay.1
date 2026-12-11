import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import prisma from "@/lib/db";
import { requireCustomerApi } from "@/lib/customer-auth";
import {
  changePasswordCache,
  checkRateLimit,
  getClientIp,
} from "@/lib/rateLimit";

const BCRYPT_CUSTOMER_ROUNDS = 12;

export async function POST(request: Request) {
  const auth = await requireCustomerApi();
  if (auth instanceof NextResponse) return auth;

  const ip = getClientIp(request);
  const rate = checkRateLimit(
    changePasswordCache,
    `chg_pwd_${auth.id}_${ip}`,
    5
  );
  if (!rate.success) {
    return NextResponse.json(
      {
        success: false,
        error: "محاولات كثيرة جداً لتغيير كلمة المرور. يرجى المحاولة بعد 15 دقيقة.",
      },
      { status: 429 }
    );
  }

  try {
    const body: { currentPassword?: unknown; newPassword?: unknown } =
      await request.json().catch(() => ({}));

    const currentPassword =
      typeof body.currentPassword === "string" ? body.currentPassword : "";
    const newPassword =
      typeof body.newPassword === "string" ? body.newPassword : "";

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        {
          success: false,
          error: "يرجى إدخال كلمة المرور الحالية وكلمة المرور الجديدة.",
        },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        {
          success: false,
          error: "يجب أن تتكون كلمة المرور الجديدة من 6 أحرف على الأقل.",
        },
        { status: 400 }
      );
    }

    if (currentPassword === newPassword) {
      return NextResponse.json(
        {
          success: false,
          error: "كلمة المرور الجديدة يجب أن تختلف عن كلمة المرور الحالية.",
        },
        { status: 400 }
      );
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: auth.id },
      select: { id: true, passwordHash: true },
    });

    if (!dbUser || dbUser.passwordHash === "GUEST_NO_LOGIN") {
      return NextResponse.json(
        { success: false, error: "تعذّر التحقق من الحساب." },
        { status: 401 }
      );
    }

    const isCurrentValid = await bcrypt.compare(
      currentPassword,
      dbUser.passwordHash
    );
    if (!isCurrentValid) {
      return NextResponse.json(
        { success: false, error: "كلمة المرور الحالية غير صحيحة." },
        { status: 400 }
      );
    }

    const nextHash = await bcrypt.hash(newPassword, BCRYPT_CUSTOMER_ROUNDS);

    await prisma.user.update({
      where: { id: auth.id },
      data: {
        passwordHash: nextHash,
        tokenVersion: { increment: 1 },
      },
    });

    return NextResponse.json({
      success: true,
      message:
        "تم تغيير كلمة المرور بنجاح وإغلاق الجلسات السابقة. يرجى تسجيل الدخول مجدداً.",
    });
  } catch (error: unknown) {
    console.error("Change password error:", error);
    return NextResponse.json(
      { success: false, error: "حدث خطأ أثناء تغيير كلمة المرور." },
      { status: 500 }
    );
  }
}
