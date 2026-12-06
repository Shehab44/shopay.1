import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/db";
import { requireAdmin } from "@/lib/auth-guard";
import { getStoreSettings } from "@/lib/store-settings";
import {
  OFFICIAL_FACEBOOK_URL,
  OFFICIAL_INSTAGRAM_URL,
  OFFICIAL_TIKTOK_URL,
  normalizeExternalUrl,
} from "@/lib/social-links";

export async function GET() {
  const authResult = await requireAdmin();
  if (authResult instanceof NextResponse) return authResult;

  try {
    const settings = await getStoreSettings();
    return NextResponse.json({ success: true, settings });
  } catch (error: unknown) {
    console.error(
      "Get store settings error:",
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      { success: false, error: "تعذر جلب إعدادات المتجر" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const authResult = await requireAdmin();
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body = await request.json();

    const storeName =
      typeof body.storeName === "string" ? body.storeName.trim() : "";
    const storeAddress =
      typeof body.storeAddress === "string" ? body.storeAddress.trim() : "";
    const whatsappNumber =
      typeof body.whatsappNumber === "string"
        ? body.whatsappNumber.replace(/[^\d]/g, "")
        : "";
    const instagramUrl = normalizeExternalUrl(
      typeof body.instagramUrl === "string" ? body.instagramUrl : "",
      OFFICIAL_INSTAGRAM_URL
    );
    const tiktokUrl = normalizeExternalUrl(
      typeof body.tiktokUrl === "string" ? body.tiktokUrl : "",
      OFFICIAL_TIKTOK_URL
    );
    const facebookUrl = normalizeExternalUrl(
      typeof body.facebookUrl === "string" ? body.facebookUrl : "",
      OFFICIAL_FACEBOOK_URL
    );
    const manaraMarkupPercent = Number(body.manaraMarkupPercent);
    const defaultShippingFee = Number(body.defaultShippingFee);
    const announcementText =
      typeof body.announcementText === "string"
        ? body.announcementText.trim()
        : "";

    if (!storeName) {
      return NextResponse.json(
        { success: false, error: "اسم المتجر مطلوب" },
        { status: 400 }
      );
    }

    if (!whatsappNumber || whatsappNumber.length < 7) {
      return NextResponse.json(
        {
          success: false,
          error: "يرجى إدخال رقم واتساب صالح بصيغة دولية (مثال: 96178833607)",
        },
        { status: 400 }
      );
    }

    if (
      !Number.isFinite(manaraMarkupPercent) ||
      manaraMarkupPercent < 0 ||
      manaraMarkupPercent > 500
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "نسبة هامش الربح غير صالحة (يجب أن تكون بين 0 و 500)",
        },
        { status: 400 }
      );
    }

    if (!Number.isFinite(defaultShippingFee) || defaultShippingFee < 0) {
      return NextResponse.json(
        { success: false, error: "رسوم التوصيل يجب أن تكون رقماً غير سالب" },
        { status: 400 }
      );
    }

    const saved = await prisma.storeSetting.upsert({
      where: { id: 1 },
      update: {
        storeName,
        storeAddress:
          storeAddress ||
          "لبنان / البقاع / عنجر / الطريق العام / بجانب حي الفردوس",
        whatsappNumber,
        instagramUrl,
        tiktokUrl,
        facebookUrl,
        manaraMarkupPercent,
        defaultShippingFee,
        announcementText,
      },
      create: {
        id: 1,
        storeName,
        storeAddress:
          storeAddress ||
          "لبنان / البقاع / عنجر / الطريق العام / بجانب حي الفردوس",
        whatsappNumber,
        instagramUrl,
        tiktokUrl,
        facebookUrl,
        manaraMarkupPercent,
        defaultShippingFee,
        announcementText,
      },
    });

    revalidatePath("/", "layout");
    revalidatePath("/contact");
    revalidatePath("/admin/settings");

    return NextResponse.json({ success: true, settings: saved });
  } catch (error: unknown) {
    console.error(
      "Update store settings error:",
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      { success: false, error: "حدث خطأ أثناء حفظ الإعدادات" },
      { status: 500 }
    );
  }
}

export const PATCH = PUT;
