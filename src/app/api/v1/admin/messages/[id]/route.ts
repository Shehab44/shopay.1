import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/db';
import { requireRoles } from '@/lib/auth-guard';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireRoles(['ADMIN', 'ACCOUNTANT']);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id } = await params;
    const messageId = parseInt(id, 10);
    if (isNaN(messageId)) {
      return NextResponse.json({ success: false, error: 'معرف الرسالة غير صالح' }, { status: 400 });
    }

    const body = await request.json();
    const isRead = body.isRead !== undefined ? Boolean(body.isRead) : true;

    const updated = await prisma.contactMessage.update({
      where: { id: messageId },
      data: { isRead },
    });

    revalidatePath('/admin/messages');

    return NextResponse.json({ success: true, message: updated });
  } catch (error: unknown) {
    console.error('Update contact message error:', error instanceof Error ? error.message : String(error));
    return NextResponse.json({ success: false, error: 'تعذر تحديث حالة الرسالة' }, { status: 500 });
  }
}
