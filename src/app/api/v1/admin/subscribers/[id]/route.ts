import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/db';
import { requireRoles } from '@/lib/auth-guard';

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireRoles(['ADMIN', 'ACCOUNTANT']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id } = await params;
    const subscriberId = parseInt(id, 10);
    if (isNaN(subscriberId) || subscriberId <= 0) {
      return NextResponse.json(
        { success: false, error: 'معرف المشترك غير صالح' },
        { status: 400 }
      );
    }

    const existing = await prisma.subscriber.findUnique({
      where: { id: subscriberId },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'المشترك غير موجود' },
        { status: 404 }
      );
    }

    await prisma.subscriber.delete({
      where: { id: subscriberId },
    });

    revalidatePath('/admin/messages');

    return NextResponse.json({ success: true, deletedId: subscriberId });
  } catch (error: unknown) {
    console.error(
      'Delete subscriber error:',
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      { success: false, error: 'تعذّر حذف المشترك' },
      { status: 500 }
    );
  }
}
