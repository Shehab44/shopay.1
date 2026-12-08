import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireCustomerApi } from "@/lib/customer-auth";

const ADDRESS_SELECT = {
  id: true,
  label: true,
  city: true,
  area: true,
  fullAddress: true,
  isDefault: true,
} as const;

export async function GET() {
  const auth = await requireCustomerApi();
  if (auth instanceof NextResponse) return auth;

  try {
    const addresses = await prisma.address.findMany({
      where: { userId: auth.id },
      orderBy: [{ isDefault: "desc" }, { id: "desc" }],
      select: ADDRESS_SELECT,
    });

    return NextResponse.json({
      success: true,
      addresses,
      customer: {
        fullName: auth.fullName,
        phone: auth.phone,
        email: auth.email,
      },
    });
  } catch (error: unknown) {
    console.error("List customer addresses error:", error);
    return NextResponse.json(
      { success: false, error: "تعذّر جلب العناوين المحفوظة" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireCustomerApi();
  if (auth instanceof NextResponse) return auth;

  try {
    const body: {
      label?: unknown;
      city?: unknown;
      area?: unknown;
      fullAddress?: unknown;
      isDefault?: unknown;
    } = await request.json().catch(() => ({}));

    const label =
      typeof body.label === "string" && body.label.trim()
        ? body.label.trim().slice(0, 50)
        : null;
    const city = typeof body.city === "string" ? body.city.trim() : "";
    const area =
      typeof body.area === "string" && body.area.trim()
        ? body.area.trim().slice(0, 80)
        : null;
    const fullAddress =
      typeof body.fullAddress === "string" ? body.fullAddress.trim() : "";
    const requestedDefault = Boolean(body.isDefault);

    if (!city || city.length < 2) {
      return NextResponse.json(
        { success: false, error: "يرجى إدخال المدينة أو المحافظة" },
        { status: 400 }
      );
    }

    if (!fullAddress || fullAddress.length < 4) {
      return NextResponse.json(
        { success: false, error: "يرجى إدخال العنوان التفصيلي بشكل واضح" },
        { status: 400 }
      );
    }

    const created = await prisma.$transaction(async (tx) => {
      const existingCount = await tx.address.count({
        where: { userId: auth.id },
      });
      const shouldBeDefault = requestedDefault || existingCount === 0;

      if (shouldBeDefault) {
        await tx.address.updateMany({
          where: { userId: auth.id, isDefault: true },
          data: { isDefault: false },
        });
      }

      return tx.address.create({
        data: {
          userId: auth.id,
          label,
          city,
          area,
          fullAddress,
          isDefault: shouldBeDefault,
        },
        select: ADDRESS_SELECT,
      });
    });

    return NextResponse.json(
      { success: true, address: created },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error("Create customer address error:", error);
    return NextResponse.json(
      { success: false, error: "حدث خطأ أثناء حفظ العنوان" },
      { status: 500 }
    );
  }
}
