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

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireCustomerApi();
  if (auth instanceof NextResponse) return auth;

  try {
    const { id } = await params;
    const addressId = parseInt(id, 10);
    if (isNaN(addressId) || addressId <= 0) {
      return NextResponse.json(
        { success: false, error: "معرف العنوان غير صالح" },
        { status: 400 }
      );
    }

    // Strict ownership lock: userId MUST equal authenticated customer ID
    const existing = await prisma.address.findFirst({
      where: { id: addressId, userId: auth.id },
      select: ADDRESS_SELECT,
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: "العنوان غير موجود" },
        { status: 404 }
      );
    }

    const body: {
      label?: unknown;
      city?: unknown;
      area?: unknown;
      fullAddress?: unknown;
      isDefault?: unknown;
    } = await request.json().catch(() => ({}));

    const updateData: {
      label?: string | null;
      city?: string;
      area?: string | null;
      fullAddress?: string;
      isDefault?: boolean;
    } = {};

    if (body.label !== undefined) {
      updateData.label =
        typeof body.label === "string" && body.label.trim()
          ? body.label.trim().slice(0, 50)
          : null;
    }

    if (body.city !== undefined) {
      const city = typeof body.city === "string" ? body.city.trim() : "";
      if (!city || city.length < 2) {
        return NextResponse.json(
          { success: false, error: "يرجى إدخال المدينة أو المحافظة" },
          { status: 400 }
        );
      }
      updateData.city = city;
    }

    if (body.area !== undefined) {
      updateData.area =
        typeof body.area === "string" && body.area.trim()
          ? body.area.trim().slice(0, 80)
          : null;
    }

    if (body.fullAddress !== undefined) {
      const fullAddress =
        typeof body.fullAddress === "string" ? body.fullAddress.trim() : "";
      if (!fullAddress || fullAddress.length < 4) {
        return NextResponse.json(
          { success: false, error: "يرجى إدخال العنوان التفصيلي بشكل واضح" },
          { status: 400 }
        );
      }
      updateData.fullAddress = fullAddress;
    }

    const setAsDefault = body.isDefault === true;
    if (setAsDefault) {
      updateData.isDefault = true;
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (setAsDefault) {
        await tx.address.updateMany({
          where: { userId: auth.id, id: { not: addressId }, isDefault: true },
          data: { isDefault: false },
        });
      }

      return tx.address.update({
        where: { id: addressId },
        data: updateData,
        select: ADDRESS_SELECT,
      });
    });

    return NextResponse.json({ success: true, address: updated });
  } catch (error: unknown) {
    console.error("Update customer address error:", error);
    return NextResponse.json(
      { success: false, error: "تعذّر تحديث العنوان" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireCustomerApi();
  if (auth instanceof NextResponse) return auth;

  try {
    const { id } = await params;
    const addressId = parseInt(id, 10);
    if (isNaN(addressId) || addressId <= 0) {
      return NextResponse.json(
        { success: false, error: "معرف العنوان غير صالح" },
        { status: 400 }
      );
    }

    // Strict ownership lock
    const existing = await prisma.address.findFirst({
      where: { id: addressId, userId: auth.id },
      select: { id: true, isDefault: true },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: "العنوان غير موجود" },
        { status: 404 }
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.address.delete({ where: { id: addressId } });

      if (existing.isDefault) {
        const nextFallback = await tx.address.findFirst({
          where: { userId: auth.id },
          orderBy: { id: "desc" },
          select: { id: true },
        });

        if (nextFallback) {
          await tx.address.update({
            where: { id: nextFallback.id },
            data: { isDefault: true },
          });
        }
      }
    });

    return NextResponse.json({ success: true, deletedId: addressId });
  } catch (error: unknown) {
    console.error("Delete customer address error:", error);
    return NextResponse.json(
      { success: false, error: "تعذّر حذف العنوان" },
      { status: 500 }
    );
  }
}
