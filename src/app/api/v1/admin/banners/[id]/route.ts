import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/auth-guard';
import { deleteImageByUrl } from '@/lib/storage';
import {
  type BannerPlacement,
  isBannerPlacement,
  parseCollageImages,
  sanitizeSafeUrl,
} from '@/lib/home-sections';

function parseOptionalDate(raw: unknown): { ok: true; value: Date | null } | { ok: false } {
  if (raw === null || raw === '') {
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
): { ok: true; provided: boolean; images: string[]; json: string | null } | { ok: false; error: string } {
  if (rawImages === undefined && rawJson === undefined) {
    return { ok: true, provided: false, images: [], json: null };
  }

  let list: unknown = rawImages;
  if (list === undefined && rawJson !== undefined) {
    if (rawJson === null || rawJson === '') {
      return { ok: true, provided: true, images: [], json: null };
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
    return { ok: true, provided: true, images: [], json: null };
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
    provided: true,
    images: cleaned,
    json: cleaned.length > 0 ? JSON.stringify(cleaned) : null,
  };
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdmin();
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id } = await params;
    const bannerId = parseInt(id, 10);
    if (isNaN(bannerId) || bannerId <= 0) {
      return NextResponse.json({ error: 'معرف البانر غير صالح' }, { status: 400 });
    }

    const existing = await prisma.banner.findUnique({
      where: { id: bannerId },
    });

    if (!existing) {
      return NextResponse.json({ error: 'البانر غير موجود' }, { status: 404 });
    }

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

    const updateData: {
      placement?: BannerPlacement;
      title?: string | null;
      subtitle?: string | null;
      ctaText?: string | null;
      imageUrl?: string;
      mobileImageUrl?: string | null;
      linkUrl?: string | null;
      countdownEndsAt?: Date | null;
      collageImagesJson?: string | null;
      displayOrder?: number;
      isActive?: boolean;
      startsAt?: Date | null;
      endsAt?: Date | null;
    } = {};

    let effectivePlacement: BannerPlacement = isBannerPlacement(existing.placement)
      ? existing.placement
      : 'HERO_SLIDER';

    if (body.placement !== undefined) {
      if (!isBannerPlacement(body.placement)) {
        return NextResponse.json({ error: 'موقع عرض البانر غير صالح' }, { status: 400 });
      }
      updateData.placement = body.placement;
      effectivePlacement = body.placement;
    }

    if (body.title !== undefined) {
      updateData.title =
        typeof body.title === 'string' && body.title.trim() !== ''
          ? body.title.trim().slice(0, 160)
          : null;
    }

    if (body.subtitle !== undefined) {
      updateData.subtitle =
        typeof body.subtitle === 'string' && body.subtitle.trim() !== ''
          ? body.subtitle.trim().slice(0, 300)
          : null;
    }

    if (body.ctaText !== undefined) {
      updateData.ctaText =
        typeof body.ctaText === 'string' && body.ctaText.trim() !== ''
          ? body.ctaText.trim().slice(0, 80)
          : null;
    }

    const collageParsed = normalizeCollageInput(body.collageImages, body.collageImagesJson);
    if (!collageParsed.ok) {
      return NextResponse.json({ error: collageParsed.error }, { status: 400 });
    }
    if (collageParsed.provided) {
      updateData.collageImagesJson = collageParsed.json;
    }

    if (body.imageUrl !== undefined) {
      let nextImage = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
      if (!nextImage && effectivePlacement === 'SHOWROOM_COLLAGE') {
        const effectiveCollage = collageParsed.provided
          ? collageParsed.images
          : parseCollageImages(existing.collageImagesJson);
        if (effectiveCollage.length > 0) {
          nextImage = effectiveCollage[0];
        }
      }
      if (
        !nextImage &&
        (effectivePlacement === 'HERO_SLIDER' || effectivePlacement === 'BOTTOM_PROMO')
      ) {
        return NextResponse.json(
          { error: 'صورة البانر للحاسوب لا يمكن أن تكون فارغة' },
          { status: 400 }
        );
      }
      updateData.imageUrl = nextImage;
    }

    if (body.mobileImageUrl !== undefined) {
      updateData.mobileImageUrl =
        typeof body.mobileImageUrl === 'string' && body.mobileImageUrl.trim() !== ''
          ? body.mobileImageUrl.trim()
          : null;
    }

    if (body.linkUrl !== undefined) {
      const linkUrlParsed = sanitizeSafeUrl(body.linkUrl, 500);
      if (!linkUrlParsed.ok) {
        return NextResponse.json({ error: linkUrlParsed.error }, { status: 400 });
      }
      updateData.linkUrl = linkUrlParsed.value;
    }

    if (body.displayOrder !== undefined) {
      const parsedOrder = Number(body.displayOrder);
      if (!Number.isFinite(parsedOrder)) {
        return NextResponse.json(
          { error: 'ترتيب العرض يجب أن يكون رقماً صحيحاً' },
          { status: 400 }
        );
      }
      updateData.displayOrder = Math.trunc(parsedOrder);
    }

    if (body.isActive !== undefined) {
      if (typeof body.isActive !== 'boolean') {
        return NextResponse.json({ error: 'قيمة حالة التفعيل غير صالحة' }, { status: 400 });
      }
      updateData.isActive = body.isActive;
    }

    if (body.startsAt !== undefined) {
      const parsed = parseOptionalDate(body.startsAt);
      if (!parsed.ok) {
        return NextResponse.json({ error: 'تاريخ بداية العرض غير صالح' }, { status: 400 });
      }
      updateData.startsAt = parsed.value;
    }

    if (body.endsAt !== undefined) {
      const parsed = parseOptionalDate(body.endsAt);
      if (!parsed.ok) {
        return NextResponse.json({ error: 'تاريخ نهاية العرض غير صالح' }, { status: 400 });
      }
      updateData.endsAt = parsed.value;
    }

    if (body.countdownEndsAt !== undefined) {
      const parsed = parseOptionalDate(body.countdownEndsAt);
      if (!parsed.ok) {
        return NextResponse.json(
          { error: 'تاريخ انتهاء العداد التنازلي غير صالح' },
          { status: 400 }
        );
      }
      updateData.countdownEndsAt = parsed.value;
    }

    const effectiveStartsAt =
      updateData.startsAt !== undefined ? updateData.startsAt : existing.startsAt;
    const effectiveEndsAt =
      updateData.endsAt !== undefined ? updateData.endsAt : existing.endsAt;

    if (
      effectiveStartsAt &&
      effectiveEndsAt &&
      effectiveEndsAt.getTime() < effectiveStartsAt.getTime()
    ) {
      return NextResponse.json(
        { error: 'تاريخ نهاية العرض يجب أن يكون بعد تاريخ البداية' },
        { status: 400 }
      );
    }

    const updated = await prisma.banner.update({
      where: { id: bannerId },
      data: updateData,
    });

    // Clean up replaced/removed cloud images safely (desktop, mobile, and collage)
    const nextUrls = new Set<string>();
    if (updated.imageUrl?.trim()) nextUrls.add(updated.imageUrl.trim());
    if (updated.mobileImageUrl?.trim()) nextUrls.add(updated.mobileImageUrl.trim());
    const nextCollage = parseCollageImages(updated.collageImagesJson);
    for (const url of nextCollage) nextUrls.add(url);

    const prevUrls = new Set<string>();
    if (existing.imageUrl?.trim()) prevUrls.add(existing.imageUrl.trim());
    if (existing.mobileImageUrl?.trim()) prevUrls.add(existing.mobileImageUrl.trim());
    for (const url of parseCollageImages(existing.collageImagesJson)) prevUrls.add(url);

    const urlsToDelete: string[] = [];
    for (const prev of prevUrls) {
      if (!nextUrls.has(prev)) {
        urlsToDelete.push(prev);
      }
    }

    if (urlsToDelete.length > 0) {
      await Promise.allSettled(urlsToDelete.map((url) => deleteImageByUrl(url)));
    }

    revalidatePath('/');
    revalidatePath('/admin/banners');

    return NextResponse.json({
      success: true,
      banner: {
        ...updated,
        collageImages: nextCollage,
      },
    });
  } catch (error: unknown) {
    console.error(
      'Update banner error:',
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json({ error: 'فشل تحديث البانر' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdmin();
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id } = await params;
    const bannerId = parseInt(id, 10);
    if (isNaN(bannerId) || bannerId <= 0) {
      return NextResponse.json({ error: 'معرف غير صالح' }, { status: 400 });
    }

    const banner = await prisma.banner.findUnique({
      where: { id: bannerId },
      select: {
        id: true,
        imageUrl: true,
        mobileImageUrl: true,
        collageImagesJson: true,
      },
    });

    if (!banner) {
      return NextResponse.json({ error: 'البانر غير موجود' }, { status: 404 });
    }

    await prisma.banner.delete({ where: { id: bannerId } });

    const urlsToDelete = new Set<string>();
    if (banner.imageUrl?.trim()) urlsToDelete.add(banner.imageUrl.trim());
    if (banner.mobileImageUrl?.trim()) urlsToDelete.add(banner.mobileImageUrl.trim());
    for (const url of parseCollageImages(banner.collageImagesJson)) {
      urlsToDelete.add(url);
    }

    if (urlsToDelete.size > 0) {
      await Promise.allSettled(
        Array.from(urlsToDelete).map((url) => deleteImageByUrl(url))
      );
    }

    revalidatePath('/');
    revalidatePath('/admin/banners');

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error(
      'Delete banner error:',
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json({ error: 'فشل حذف البانر' }, { status: 500 });
  }
}
