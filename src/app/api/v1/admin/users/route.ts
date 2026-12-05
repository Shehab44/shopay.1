import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/auth-guard';
import { isStaffRole, normalizeRole } from '@/lib/roles';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_STAFF_PASSWORD_LEN = 10;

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
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const role = normalizeRole(body.role);

    if (!fullName || !email || !password) {
      return NextResponse.json(
        { success: false, error: 'جميع الحقول مطلوبة (الاسم الكامل، البريد الإلكتروني، كلمة المرور)' },
        { status: 400 }
      );
    }

    if (!EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { success: false, error: 'يرجى إدخال بريد إلكتروني صحيح' },
        { status: 400 }
      );
    }

    if (password.length < MIN_STAFF_PASSWORD_LEN) {
      return NextResponse.json(
        { success: false, error: `يجب أن تتكون كلمة مرور الموظف من ${MIN_STAFF_PASSWORD_LEN} خانات على الأقل` },
        { status: 400 }
      );
    }

    if (!isStaffRole(role)) {
      return NextResponse.json(
        { success: false, error: 'الدور غير صالح. الأدوار المتاحة: ADMIN, PHOTOGRAPHER, ACCOUNTANT' },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { success: false, error: 'البريد الإلكتروني مسجل مسبقاً في النظام' },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const created = await prisma.user.create({
      data: {
        fullName,
        email,
        phone: null,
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
