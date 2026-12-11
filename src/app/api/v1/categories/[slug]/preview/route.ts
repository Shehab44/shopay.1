import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { STOREFRONT_VISIBLE_WHERE } from "@/lib/storefront-stock";
import {
  categoryPreviewCache,
  checkRateLimit,
  getClientIp,
} from "@/lib/rateLimit";

const PREVIEW_CACHE_CONTROL =
  "public, s-maxage=60, stale-while-revalidate=300";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const ip = getClientIp(request);
    const rateCheck = checkRateLimit(
      categoryPreviewCache,
      `cat_preview_${ip}`,
      90
    );
    if (!rateCheck.success) {
      return NextResponse.json(
        {
          success: false,
          error: "طلبات كثيرة جداً. يرجى الانتظار دقيقة ثم المحاولة مجدداً.",
        },
        { status: 429 }
      );
    }

    const { slug } = await context.params;
    let decoded = "";
    try {
      decoded = decodeURIComponent(slug || "").trim();
    } catch {
      return NextResponse.json(
        { success: false, error: "معرّف القسم غير صالح" },
        { status: 400 }
      );
    }

    if (!decoded || decoded.length > 64) {
      return NextResponse.json(
        { success: false, error: "معرّف القسم غير صالح" },
        { status: 400 }
      );
    }

    const category = await prisma.category.findFirst({
      where: {
        codePrefix: decoded,
        isActive: true,
      },
      select: {
        id: true,
        codePrefix: true,
      },
    });

    if (!category) {
      return NextResponse.json(
        { success: false, error: "القسم غير موجود أو غير متاح حالياً" },
        { status: 404 }
      );
    }

    // Fail-closed minimal public select (zero cost/admin fields)
    const rows = await prisma.product.findMany({
      where: {
        AND: [STOREFRONT_VISIBLE_WHERE, { categoryId: category.id }],
      },
      select: {
        id: true,
        matCode: true,
        nameAr: true,
        price: true,
        compareAtPrice: true,
        mainImageUrl: true,
        stockQuantity: true,
      },
      orderBy: [
        { hasImage: "desc" },
        { isFeatured: "desc" },
        { stockQuantity: "desc" },
        { id: "desc" },
      ],
      take: 8,
    });

    const items = rows.map((p) => ({
      id: p.id,
      slug: p.matCode,
      matCode: p.matCode,
      nameAr: p.nameAr,
      price: p.price,
      compareAtPrice: p.compareAtPrice,
      mainImageUrl: p.mainImageUrl,
      stockQuantity: p.stockQuantity,
    }));

    return NextResponse.json(
      {
        success: true,
        categorySlug: category.codePrefix,
        items,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": PREVIEW_CACHE_CONTROL,
        },
      }
    );
  } catch (error) {
    console.error("Category preview API error:", error);
    return NextResponse.json(
      { success: false, error: "تعذّر تحميل معاينة القسم حالياً" },
      { status: 500 }
    );
  }
}
