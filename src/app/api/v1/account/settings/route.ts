import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireCustomerApi } from "@/lib/customer-auth";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const SAFE_CUSTOMER_SELECT = {
  id: true,
  fullName: true,
  phone: true,
  email: true,
  createdAt: true,
} as const;

export async function GET() {
  const auth = await requireCustomerApi();
  if (auth instanceof NextResponse) return auth;

  return NextResponse.json({
    success: true,
    user: {
      id: auth.id,
      name: auth.fullName,
      phone: auth.phone,
      email: auth.email,
      createdAt: auth.createdAt,
    },
  });
}

export async function PUT(request: Request) {
  const auth = await requireCustomerApi();
  if (auth instanceof NextResponse) return auth;

  try {
    const body: { name?: unknown; email?: unknown } = await request
      .json()
      .catch(() => ({}));

    const cleanName = typeof body.name === "string" ? body.name.trim() : "";
    if (!cleanName || cleanName.length < 2) {
      return NextResponse.json(
        { success: false, error: "الاسم الكامل مطلوب (حرفان على الأقل)" },
        { status: 400 }
      );
    }

    const updateData: { fullName: string; email?: string | null } = {
      fullName: cleanName,
    };

    if (body.email !== undefined) {
      const cleanEmail =
        typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

      if (!cleanEmail) {
        return NextResponse.json(
          {
            success: false,
            error: "يرجى إدخال بريد إلكتروني صحيح (لا يمكن ترك البريد فارغاً)",
          },
          { status: 400 }
        );
      }

      if (!EMAIL_REGEX.test(cleanEmail)) {
        return NextResponse.json(
          { success: false, error: "صيغة البريد الإلكتروني غير صحيحة" },
          { status: 400 }
        );
      }

      if (cleanEmail !== (auth.email || "").toLowerCase()) {
        const conflict = await prisma.user.findUnique({
          where: { email: cleanEmail },
          select: { id: true },
        });
        if (conflict && conflict.id !== auth.id) {
          return NextResponse.json(
            {
              success: false,
              error: "هذا البريد الإلكتروني مرتبط بحساب آخر مسبقاً.",
            },
            { status: 409 }
          );
        }
      }

      updateData.email = cleanEmail;
    }

    const updatedUser = await prisma.user.update({
      where: { id: auth.id },
      data: updateData,
      select: SAFE_CUSTOMER_SELECT,
    });

    return NextResponse.json({
      success: true,
      user: {
        id: updatedUser.id,
        name: updatedUser.fullName,
        phone: updatedUser.phone,
        email: updatedUser.email,
        createdAt: updatedUser.createdAt,
      },
    });
  } catch (error: unknown) {
    console.error("Account settings update error:", error);
    return NextResponse.json(
      { success: false, error: "حدث خطأ أثناء تحديث البيانات" },
      { status: 500 }
    );
  }
}
