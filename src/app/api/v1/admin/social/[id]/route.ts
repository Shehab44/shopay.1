import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/auth-guard';
import { deleteImageByUrl } from '@/lib/storage';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdmin();
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id } = await params;
    const postId = parseInt(id, 10);
    if (isNaN(postId) || postId <= 0) {
      return NextResponse.json(
        { success: false, error: 'معرف المنشور غير صالح' },
        { status: 400 }
      );
    }

    const existing = await prisma.socialPost.findUnique({
      where: { id: postId },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'المنشور غير موجود' },
        { status: 404 }
      );
    }

    const body: {
      imageUrl?: unknown;
      postUrl?: unknown;
      handle?: unknown;
      caption?: unknown;
      isActive?: unknown;
      displayOrder?: unknown;
    } = await request.json().catch(() => ({}));

    const updateData: {
      imageUrl?: string;
      postUrl?: string | null;
      handle?: string;
      caption?: string | null;
      isActive?: boolean;
      displayOrder?: number;
    } = {};

    if (body.imageUrl !== undefined) {
      const nextUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
      if (!nextUrl) {
        return NextResponse.json(
          { success: false, error: 'صورة المنشور لا يمكن أن تكون فارغة' },
          { status: 400 }
        );
      }
      updateData.imageUrl = nextUrl;
    }

    if (body.postUrl !== undefined) {
      const nextPostUrl =
        typeof body.postUrl === 'string' && body.postUrl.trim() !== ''
          ? body.postUrl.trim().slice(0, 500)
          : null;
      if (nextPostUrl && !/^https?:\/\//i.test(nextPostUrl)) {
        return NextResponse.json(
          { success: false, error: 'رابط المنشور يجب أن يبدأ بـ http:// أو https://' },
          { status: 400 }
        );
      }
      updateData.postUrl = nextPostUrl;
    }

    if (body.handle !== undefined) {
      const nextHandle = typeof body.handle === 'string' ? body.handle.trim() : '';
      updateData.handle = nextHandle ? nextHandle.slice(0, 60) : '@alnoor.lb';
    }

    if (body.caption !== undefined) {
      updateData.caption =
        typeof body.caption === 'string' && body.caption.trim() !== ''
          ? body.caption.trim().slice(0, 280)
          : null;
    }

    if (body.isActive !== undefined) {
      if (typeof body.isActive !== 'boolean') {
        return NextResponse.json(
          { success: false, error: 'قيمة حالة التفعيل غير صالحة' },
          { status: 400 }
        );
      }
      updateData.isActive = body.isActive;
    }

    if (body.displayOrder !== undefined) {
      const parsedOrder = Number(body.displayOrder);
      if (!Number.isFinite(parsedOrder)) {
        return NextResponse.json(
          { success: false, error: 'ترتيب العرض يجب أن يكون رقماً صحيحاً' },
          { status: 400 }
        );
      }
      updateData.displayOrder = Math.trunc(parsedOrder);
    }

    const updated = await prisma.socialPost.update({
      where: { id: postId },
      data: updateData,
    });

    const prevImage = existing.imageUrl?.trim() || null;
    const nextImage = updated.imageUrl?.trim() || null;
    if (updateData.imageUrl !== undefined && prevImage && prevImage !== nextImage) {
      await deleteImageByUrl(prevImage);
    }

    revalidatePath('/');
    revalidatePath('/admin/social');

    return NextResponse.json({ success: true, post: updated });
  } catch (error: unknown) {
    console.error(
      'Admin update social post error:',
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      { success: false, error: 'فشل تحديث المنشور' },
      { status: 500 }
    );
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
    const postId = parseInt(id, 10);
    if (isNaN(postId) || postId <= 0) {
      return NextResponse.json(
        { success: false, error: 'معرف المنشور غير صالح' },
        { status: 400 }
      );
    }

    const existing = await prisma.socialPost.findUnique({
      where: { id: postId },
      select: { id: true, imageUrl: true },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'المنشور غير موجود' },
        { status: 404 }
      );
    }

    await prisma.socialPost.delete({ where: { id: postId } });

    if (existing.imageUrl?.trim()) {
      await deleteImageByUrl(existing.imageUrl.trim());
    }

    revalidatePath('/');
    revalidatePath('/admin/social');

    return NextResponse.json({ success: true, deletedId: postId });
  } catch (error: unknown) {
    console.error(
      'Admin delete social post error:',
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      { success: false, error: 'فشل حذف المنشور' },
      { status: 500 }
    );
  }
}
