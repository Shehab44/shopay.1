import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/auth-guard';
import { deleteImageByUrl } from '@/lib/storage';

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
      title?: unknown;
      imageUrl?: unknown;
      mobileImageUrl?: unknown;
      linkUrl?: unknown;
      displayOrder?: unknown;
      isActive?: unknown;
      startsAt?: unknown;
      endsAt?: unknown;
    } = await request.json().catch(() => ({}));

    const updateData: {
      title?: string | null;
      imageUrl?: string;
      mobileImageUrl?: string | null;
      linkUrl?: string | null;
      displayOrder?: number;
      isActive?: boolean;
      startsAt?: Date | null;
      endsAt?: Date | null;
    } = {};

    if (body.title !== undefined) {
      updateData.title =
        typeof body.title === 'string' && body.title.trim() !== ''
          ? body.title.trim().slice(0, 160)
          : null;
    }

    if (body.imageUrl !== undefined) {
      const nextImage = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
      if (!nextImage) {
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
      updateData.linkUrl =
        typeof body.linkUrl === 'string' && body.linkUrl.trim() !== ''
          ? body.linkUrl.trim().slice(0, 500)
          : null;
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

    // Clean up replaced/removed cloud images safely
    const urlsToDelete: string[] = [];
    const prevDesktop = existing.imageUrl?.trim() || null;
    const nextDesktop = updated.imageUrl?.trim() || null;
    if (
      updateData.imageUrl !== undefined &&
      prevDesktop &&
      prevDesktop !== nextDesktop &&
      prevDesktop !== updated.mobileImageUrl
    ) {
      urlsToDelete.push(prevDesktop);
    }

    const prevMobile = existing.mobileImageUrl?.trim() || null;
    const nextMobile = updated.mobileImageUrl?.trim() || null;
    if (
      updateData.mobileImageUrl !== undefined &&
      prevMobile &&
      prevMobile !== nextMobile &&
      prevMobile !== updated.imageUrl
    ) {
      urlsToDelete.push(prevMobile);
    }

    if (urlsToDelete.length > 0) {
      await Promise.allSettled(urlsToDelete.map((url) => deleteImageByUrl(url)));
    }

    revalidatePath('/');
    revalidatePath('/admin/banners');

    return NextResponse.json({ success: true, banner: updated });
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
      select: { id: true, imageUrl: true, mobileImageUrl: true },
    });

    if (!banner) {
      return NextResponse.json({ error: 'البانر غير موجود' }, { status: 404 });
    }

    await prisma.banner.delete({ where: { id: bannerId } });

    const urlsToDelete = new Set<string>();
    if (banner.imageUrl?.trim()) urlsToDelete.add(banner.imageUrl.trim());
    if (banner.mobileImageUrl?.trim()) urlsToDelete.add(banner.mobileImageUrl.trim());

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
