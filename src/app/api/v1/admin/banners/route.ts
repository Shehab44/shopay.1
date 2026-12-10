import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/auth-guard';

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

export async function POST(request: Request) {
  const authResult = await requireAdmin();
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body: {
      title?: unknown;
      imageUrl?: unknown;
      mobileImageUrl?: unknown;
      linkUrl?: unknown;
      displayOrder?: unknown;
      isActive?: unknown;
      startsAt?: unknown;
      endsAt?: unknown;
    } = await request.json().catch(() => ({}));

    const imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
    if (!imageUrl) {
      return NextResponse.json({ error: 'صورة البانر للحاسوب مطلوبة' }, { status: 400 });
    }

    const mobileImageUrl =
      typeof body.mobileImageUrl === 'string' && body.mobileImageUrl.trim() !== ''
        ? body.mobileImageUrl.trim()
        : null;

    const title =
      typeof body.title === 'string' && body.title.trim() !== ''
        ? body.title.trim().slice(0, 160)
        : null;

    const linkUrl =
      typeof body.linkUrl === 'string' && body.linkUrl.trim() !== ''
        ? body.linkUrl.trim().slice(0, 500)
        : null;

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
        title,
        imageUrl,
        mobileImageUrl,
        linkUrl,
        displayOrder,
        isActive,
        startsAt: startsAtParsed.value,
        endsAt: endsAtParsed.value,
      },
    });

    revalidatePath('/');
    revalidatePath('/admin/banners');

    return NextResponse.json({ success: true, banner });
  } catch (error: unknown) {
    console.error(
      'Admin create banner error:',
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json({ error: 'حدث خطأ أثناء إضافة البانر' }, { status: 500 });
  }
}
