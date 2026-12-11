import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/auth-guard';
import {
  type BannerPlacement,
  isBannerPlacement,
  parseCollageImages,
  sanitizeSafeUrl,
} from '@/lib/home-sections';

function parseOptionalDate(raw: unknown): { ok: true; value: Date | null } | { ok: false } {
  if (raw === undefined || raw === null || raw === '') {
    return { ok: true, value: null };
  }
  if (typeof raw !== 'string') {
    return { ok: false };
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: true, value: null };
  }
  const parsed = new Date(trimmed);
  if (isNaN(parsed.getTime())) {
    return { ok: false };
  }
  return { ok: true, value: parsed };
}

function normalizeCollageInput(
  rawImages: unknown,
  rawJson: unknown
): { ok: true; images: string[]; json: string | null } | { ok: false; error: string } {
  if (rawImages === undefined && rawJson === undefined) {
    return { ok: true, images: [], json: null };
  }

  let list: unknown = rawImages;
  if (list === undefined && rawJson !== undefined) {
    if (rawJson === null || rawJson === '') {
      return { ok: true, images: [], json: null };
    }
    if (typeof rawJson === 'string') {
      try {
        list = JSON.parse(rawJson);
      } catch {
        return { ok: false, error: 'صيغة صور الكولاج غير صالحة' };
      }
    } else {
      list = rawJson;
    }
  }

  if (list === null) {
    return { ok: true, images: [], json: null };
  }

  if (!Array.isArray(list)) {
    return { ok: false, error: 'صور الكولاج يجب أن تكون قائمة روابط صالحة' };
  }

  const cleaned = list
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((url) => url.trim())
    .slice(0, 8);

  return {
    ok: true,
    images: cleaned,
    json: cleaned.length > 0 ? JSON.stringify(cleaned) : null,
  };
}

export async function GET() {
  const authResult = await requireAdmin();
  if (authResult instanceof NextResponse) return authResult;

  try {
    const banners = await prisma.banner.findMany({
      orderBy: [{ displayOrder: 'asc' }, { id: 'desc' }],
    });

    return NextResponse.json({
      success: true,
      banners: banners.map((b) => ({
        ...b,
        collageImages: parseCollageImages(b.collageImagesJson),
      })),
    });
  } catch (error: unknown) {
    console.error(
      'Admin fetch banners error:',
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json({ error: 'حدث خطأ أثناء جلب البانرات' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const authResult = await requireAdmin();
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body: {
      placement?: unknown;
      title?: unknown;
      subtitle?: unknown;
      ctaText?: unknown;
      imageUrl?: unknown;
      mobileImageUrl?: unknown;
      linkUrl?: unknown;
      countdownEndsAt?: unknown;
      collageImages?: unknown;
      collageImagesJson?: unknown;
      displayOrder?: unknown;
      isActive?: unknown;
      startsAt?: unknown;
      endsAt?: unknown;
    } = await request.json().catch(() => ({}));

    let placement: BannerPlacement = 'HERO_SLIDER';
    if (body.placement !== undefined && body.placement !== null && body.placement !== '') {
      if (!isBannerPlacement(body.placement)) {
        return NextResponse.json(
          { error: 'موقع عرض البانر غير صالح' },
          { status: 400 }
        );
      }
      placement = body.placement;
    }

    const collageParsed = normalizeCollageInput(body.collageImages, body.collageImagesJson);
    if (!collageParsed.ok) {
      return NextResponse.json({ error: collageParsed.error }, { status: 400 });
    }

    let imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
    if (!imageUrl && placement === 'SHOWROOM_COLLAGE' && collageParsed.images.length > 0) {
      imageUrl = collageParsed.images[0];
    }

    if (!imageUrl && (placement === 'HERO_SLIDER' || placement === 'BOTTOM_PROMO')) {
      return NextResponse.json({ error: 'صورة البانر للحاسوب مطلوبة' }, { status: 400 });
    }

    if (placement === 'SHOWROOM_COLLAGE' && collageParsed.images.length === 0 && !imageUrl) {
      return NextResponse.json(
        { error: 'يرجى رفع صورة واحدة على الأقل لكولاج صالة العرض' },
        { status: 400 }
      );
    }

    const mobileImageUrl =
      typeof body.mobileImageUrl === 'string' && body.mobileImageUrl.trim() !== ''
        ? body.mobileImageUrl.trim()
        : null;

    const title =
      typeof body.title === 'string' && body.title.trim() !== ''
        ? body.title.trim().slice(0, 160)
        : null;

    const subtitle =
      typeof body.subtitle === 'string' && body.subtitle.trim() !== ''
        ? body.subtitle.trim().slice(0, 300)
        : null;

    const ctaText =
      typeof body.ctaText === 'string' && body.ctaText.trim() !== ''
        ? body.ctaText.trim().slice(0, 80)
        : null;

    const linkUrlParsed = sanitizeSafeUrl(body.linkUrl, 500);
    if (!linkUrlParsed.ok) {
      return NextResponse.json({ error: linkUrlParsed.error }, { status: 400 });
    }
    const linkUrl = linkUrlParsed.value;

    let displayOrder = 0;
    if (body.displayOrder !== undefined && body.displayOrder !== null && body.displayOrder !== '') {
      const parsedOrder = Number(body.displayOrder);
      if (!Number.isFinite(parsedOrder)) {
        return NextResponse.json({ error: 'ترتيب العرض يجب أن يكون رقماً صحيحاً' }, { status: 400 });
      }
      displayOrder = Math.trunc(parsedOrder);
    }

    const isActive = body.isActive !== undefined ? Boolean(body.isActive) : true;

    const startsAtParsed = parseOptionalDate(body.startsAt);
    if (!startsAtParsed.ok) {
      return NextResponse.json({ error: 'تاريخ بداية العرض غير صالح' }, { status: 400 });
    }

    const endsAtParsed = parseOptionalDate(body.endsAt);
    if (!endsAtParsed.ok) {
      return NextResponse.json({ error: 'تاريخ نهاية العرض غير صالح' }, { status: 400 });
    }

    const countdownParsed = parseOptionalDate(body.countdownEndsAt);
    if (!countdownParsed.ok) {
      return NextResponse.json({ error: 'تاريخ انتهاء العداد التنازلي غير صالح' }, { status: 400 });
    }

    if (
      startsAtParsed.value &&
      endsAtParsed.value &&
      endsAtParsed.value.getTime() < startsAtParsed.value.getTime()
    ) {
      return NextResponse.json(
        { error: 'تاريخ نهاية العرض يجب أن يكون بعد تاريخ البداية' },
        { status: 400 }
      );
    }

    const banner = await prisma.banner.create({
      data: {
        placement,
        title,
        subtitle,
        ctaText,
        imageUrl,
        mobileImageUrl,
        linkUrl,
        countdownEndsAt: countdownParsed.value,
        collageImagesJson: collageParsed.json,
        displayOrder,
        isActive,
        startsAt: startsAtParsed.value,
        endsAt: endsAtParsed.value,
      },
    });

    revalidatePath('/');
    revalidatePath('/admin/banners');

    return NextResponse.json({
      success: true,
      banner: {
        ...banner,
        collageImages: parseCollageImages(banner.collageImagesJson),
      },
    });
  } catch (error: unknown) {
    console.error(
      'Admin create banner error:',
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json({ error: 'حدث خطأ أثناء إضافة البانر' }, { status: 500 });
  }
}
