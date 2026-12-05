import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/auth-guard';
import { isStaffRole, normalizeRole } from '@/lib/roles';

const STAFF_ROLE_MATCHES = [
  'ADMIN',
  'admin',
  'PHOTOGRAPHER',
  'photographer',
  'ACCOUNTANT',
  'accountant',
];

const PUBLIC_STAFF_SELECT = {
  id: true,
  fullName: true,
  phone: true,
  email: true,
  role: true,
  isActive: true,
  createdAt: true,
} as const;

export async function GET() {
  const authResult = await requireAdmin();
  if (authResult instanceof NextResponse) return authResult;

  try {
    const users = await prisma.user.findMany({
      where: { role: { in: STAFF_ROLE_MATCHES } },
      select: PUBLIC_STAFF_SELECT,
      orderBy: { createdAt: 'desc' },
    });

    const normalizedUsers = users.map((u) => ({
      ...u,
      role: normalizeRole(u.role),
    }));

    return NextResponse.json({ success: true, users: normalizedUsers });
  } catch (error: unknown) {
    console.error('Admin list users error:', error instanceof Error ? error.message : String(error));
    return NextResponse.json({ success: false, error: 'حدث خطأ أثناء جلب قائمة الموظفين' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const authResult = await requireAdmin();
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body = await request.json();
    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const role = normalizeRole(body.role);

    if (!fullName || !phone || !password) {
      return NextResponse.json(
        { success: false, error: 'جميع الحقول مطلوبة (الاسم، رقم الهاتف، كلمة المرور)' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { success: false, error: 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل' },
        { status: 400 }
      );
    }

    if (!isStaffRole(role)) {
      return NextResponse.json(
        { success: false, error: 'الدور غير صالح. الأدوار المتاحة: ADMIN, PHOTOGRAPHER, ACCOUNTANT' },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { phone } });
    if (existing) {
      return NextResponse.json(
        { success: false, error: 'رقم الهاتف مسجل مسبقاً في النظام' },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const created = await prisma.user.create({
      data: {
        fullName,
        phone,
        passwordHash,
        role,
        isActive: true,
      },
      select: PUBLIC_STAFF_SELECT,
    });

    revalidatePath('/admin/users');

    return NextResponse.json(
      {
        success: true,
        user: {
          ...created,
          role: normalizeRole(created.role),
        },
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error('Admin create user error:', error instanceof Error ? error.message : String(error));
    return NextResponse.json({ success: false, error: 'حدث خطأ أثناء إنشاء حساب الموظف' }, { status: 500 });
  }
}
