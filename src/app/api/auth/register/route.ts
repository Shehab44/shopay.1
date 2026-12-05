import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import bcrypt from 'bcrypt';
import { registerCache, checkRateLimit } from '@/lib/rateLimit';
import {
  buildPhoneLookupCandidates,
  isValidLebanesePhone,
  toCanonicalLebanesePhone,
} from '@/lib/phone';
import { isStaffRole, normalizeRole } from '@/lib/roles';

export async function POST(request: Request) {
  try {
    const rawFwd = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown-ip';
    const ip = rawFwd.split(',')[0].trim() || 'unknown-ip';

    // Rate Limiting: max 5 registration requests per 15 minutes per IP
    const ipRate = checkRateLimit(registerCache, `register_ip_${ip}`, 5);
    if (!ipRate.success) {
      return NextResponse.json(
        { success: false, error: 'طلبات تسجيل كثيرة جداً. يرجى المحاولة بعد 15 دقيقة.' },
        { status: 429 }
      );
    }

    const body = await request.json();
    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const rawPhone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!fullName || fullName.length < 2) {
      return NextResponse.json(
        { success: false, error: 'يرجى إدخال الاسم الكامل بشكل صحيح' },
        { status: 400 }
      );
    }

    if (!rawPhone || !isValidLebanesePhone(rawPhone)) {
      return NextResponse.json(
        {
          success: false,
          error: 'يرجى إدخال رقم هاتف لبناني صحيح (مثال: 03 123 456 أو 81 123 456)',
        },
        { status: 400 }
      );
    }

    if (!password || password.length < 6) {
      return NextResponse.json(
        { success: false, error: 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل' },
        { status: 400 }
      );
    }

    const canonicalPhone = toCanonicalLebanesePhone(rawPhone);
    const candidates = buildPhoneLookupCandidates(rawPhone);

    // Prevent duplicate phone numbers across all formatting variations
    const existingUser = await prisma.user.findFirst({
      where: {
        phone: { in: candidates },
      },
    });

    if (existingUser) {
      const existingRole = normalizeRole(existingUser.role);

      // Block if already registered with a password or if it belongs to staff
      if (isStaffRole(existingRole) || existingUser.passwordHash !== 'GUEST_NO_LOGIN') {
        return NextResponse.json(
          { success: false, error: 'رقم الهاتف هذا مسجّل مسبقاً. يرجى تسجيل الدخول بحسابك.' },
          { status: 409 }
        );
      }

      // Seamlessly upgrade legacy guest-order record for this phone into a full customer account
      const passwordHash = await bcrypt.hash(password, 10);
      await prisma.user.update({
        where: { id: existingUser.id },
        data: {
          fullName,
          phone: canonicalPhone,
          passwordHash,
          role: 'CUSTOMER',
          isActive: true,
        },
      });

      return NextResponse.json(
        {
          success: true,
          message: 'تم إنشاء وتفعيل حسابك بنجاح',
          phone: canonicalPhone,
        },
        { status: 201 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await prisma.user.create({
      data: {
        fullName,
        phone: canonicalPhone,
        passwordHash,
        role: 'CUSTOMER',
        isActive: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: 'تم إنشاء حسابك بنجاح',
        phone: canonicalPhone,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error('Registration API Error:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في الخادم أثناء إنشاء الحساب' },
      { status: 500 }
    );
  }
}
