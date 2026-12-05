import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/auth-guard';
import { isStaffRole, normalizeRole } from '@/lib/roles';

const PUBLIC_STAFF_SELECT = {
  id: true,
  fullName: true,
  phone: true,
  email: true,
  role: true,
  isActive: true,
  createdAt: true,
} as const;

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAdmin();
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { id } = await params;
    const targetUserId = parseInt(id, 10);
    if (isNaN(targetUserId)) {
      return NextResponse.json({ success: false, error: 'معرف المستخدم غير صالح' }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { id: targetUserId } });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'الموظف غير موجود' }, { status: 404 });
    }

    const body = await request.json();
    const updateData: {
      fullName?: string;
      role?: string;
      isActive?: boolean;
      passwordHash?: string;
    } = {};

    const isSelf = authResult.user.id === targetUserId;

    if (body.fullName !== undefined) {
      const name = String(body.fullName).trim();
      if (!name) {
        return NextResponse.json({ success: false, error: 'الاسم لا يمكن أن يكون فارغاً' }, { status: 400 });
      }
      updateData.fullName = name;
    }

    if (body.role !== undefined) {
      const nextRole = normalizeRole(body.role);
      if (!isStaffRole(nextRole)) {
        return NextResponse.json(
          { success: false, error: 'الدور غير صالح. الأدوار المتاحة: ADMIN, PHOTOGRAPHER, ACCOUNTANT' },
          { status: 400 }
        );
      }
      if (isSelf && nextRole !== 'ADMIN') {
        return NextResponse.json(
          { success: false, error: 'لا يمكنك إزالة صلاحية المدير العام عن حسابك الشخصي' },
          { status: 400 }
        );
      }
      updateData.role = nextRole;
    }

    if (body.isActive !== undefined) {
      const nextActive = Boolean(body.isActive);
      if (isSelf && !nextActive) {
        return NextResponse.json(
          { success: false, error: 'لا يمكنك تعطيل حسابك الشخصي أثناء تسجيل الدخول' },
          { status: 400 }
        );
      }
      updateData.isActive = nextActive;
    }

    if (body.password !== undefined && String(body.password).length > 0) {
      const pwd = String(body.password);
      if (pwd.length < 6) {
        return NextResponse.json(
          { success: false, error: 'يجب أن تتكون كلمة المرور الجديدة من 6 أحرف على الأقل' },
          { status: 400 }
        );
      }
      updateData.passwordHash = await bcrypt.hash(pwd, 10);
    }

    const updated = await prisma.user.update({
      where: { id: targetUserId },
      data: updateData,
      select: PUBLIC_STAFF_SELECT,
    });

    revalidatePath('/admin/users');

    return NextResponse.json({
      success: true,
      user: {
        ...updated,
        role: normalizeRole(updated.role),
      },
    });
  } catch (error: unknown) {
    console.error('Admin update user error:', error instanceof Error ? error.message : String(error));
    return NextResponse.json({ success: false, error: 'حدث خطأ أثناء تحديث بيانات الموظف' }, { status: 500 });
  }
}
