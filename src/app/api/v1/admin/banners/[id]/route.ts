import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/auth-guard';
import { deleteImageByUrl } from '@/lib/storage';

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
      select: { id: true, imageUrl: true },
    });

    if (!banner) {
      return NextResponse.json({ error: 'البانر غير موجود' }, { status: 404 });
    }

    await prisma.banner.delete({ where: { id: bannerId } });

    if (banner.imageUrl) {
      await deleteImageByUrl(banner.imageUrl);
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
