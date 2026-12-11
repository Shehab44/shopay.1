import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/auth-guard';

export async function GET() {
  const authResult = await requireAdmin();
  if (authResult instanceof NextResponse) return authResult;

  try {
    const posts = await prisma.socialPost.findMany({
      orderBy: [{ displayOrder: 'asc' }, { id: 'desc' }],
    });

    return NextResponse.json({ success: true, posts });
  } catch (error: unknown) {
    console.error(
      'Admin fetch social posts error:',
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      { success: false, error: 'تعذّر جلب منشورات السوشيال ميديا' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const authResult = await requireAdmin();
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body: {
      imageUrl?: unknown;
      postUrl?: unknown;
      handle?: unknown;
      caption?: unknown;
      isActive?: unknown;
      displayOrder?: unknown;
    } = await request.json().catch(() => ({}));

    const imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
    if (!imageUrl) {
      return NextResponse.json(
        { success: false, error: 'صورة المنشور مطلوبة' },
        { status: 400 }
      );
    }

    const postUrl =
      typeof body.postUrl === 'string' && body.postUrl.trim() !== ''
        ? body.postUrl.trim().slice(0, 500)
        : null;

    if (postUrl && !/^https?:\/\//i.test(postUrl)) {
      return NextResponse.json(
        { success: false, error: 'رابط المنشور يجب أن يبدأ بـ http:// أو https://' },
        { status: 400 }
      );
    }

    const rawHandle = typeof body.handle === 'string' ? body.handle.trim() : '';
    const handle = rawHandle ? rawHandle.slice(0, 60) : '@alnoor.lb';

    const caption =
      typeof body.caption === 'string' && body.caption.trim() !== ''
        ? body.caption.trim().slice(0, 280)
        : null;

    let displayOrder = 0;
    if (body.displayOrder !== undefined && body.displayOrder !== null && body.displayOrder !== '') {
      const parsedOrder = Number(body.displayOrder);
      if (!Number.isFinite(parsedOrder)) {
        return NextResponse.json(
          { success: false, error: 'ترتيب العرض يجب أن يكون رقماً صحيحاً' },
          { status: 400 }
        );
      }
      displayOrder = Math.trunc(parsedOrder);
    }

    const isActive = body.isActive !== undefined ? Boolean(body.isActive) : true;

    const post = await prisma.socialPost.create({
      data: {
        imageUrl,
        postUrl,
        handle,
        caption,
        isActive,
        displayOrder,
      },
    });

    revalidatePath('/');
    revalidatePath('/admin/social');

    return NextResponse.json({ success: true, post }, { status: 201 });
  } catch (error: unknown) {
    console.error(
      'Admin create social post error:',
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء إضافة المنشور' },
      { status: 500 }
    );
  }
}
