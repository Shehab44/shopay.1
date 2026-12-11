import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/auth-guard';
import {
  isHomeSectionType,
  parseHomeSectionConfig,
  sanitizeHomeSectionConfig,
} from '@/lib/home-sections';

export async function GET() {
  const authResult = await requireAdmin();
  if (authResult instanceof NextResponse) return authResult;

  try {
    const sections = await prisma.homeSection.findMany({
      orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
    });

    return NextResponse.json({
      success: true,
      sections: sections.map((s) => ({
        ...s,
        config: parseHomeSectionConfig(s.configJson),
      })),
    });
  } catch (error: unknown) {
    console.error(
      'Admin fetch home sections error:',
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      { success: false, error: 'تعذّر جلب أقسام الصفحة الرئيسية' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const authResult = await requireAdmin();
  if (authResult instanceof NextResponse) return authResult;

  try {
    const body: {
      action?: unknown;
      sectionId?: unknown;
      direction?: unknown;
      orderedIds?: unknown;
      id?: unknown;
      titleAr?: unknown;
      subtitleAr?: unknown;
      isActive?: unknown;
      config?: unknown;
    } = await request.json().catch(() => ({}));

    // 1. Atomic Reorder (move up/down OR explicit orderedIds)
    if (body.action === 'reorder') {
      const allSections = await prisma.homeSection.findMany({
        orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
        select: { id: true, displayOrder: true },
      });

      let nextOrderIds: number[] = [];

      if (Array.isArray(body.orderedIds) && body.orderedIds.length > 0) {
        const requested = body.orderedIds
          .map((v) => Number(v))
          .filter((n) => Number.isInteger(n) && n > 0);
        const existingSet = new Set(allSections.map((s) => s.id));
        const seen = new Set<number>();
        for (const id of requested) {
          if (existingSet.has(id) && !seen.has(id)) {
            seen.add(id);
            nextOrderIds.push(id);
          }
        }
        // Append any missing IDs at the end in existing order
        for (const s of allSections) {
          if (!seen.has(s.id)) {
            nextOrderIds.push(s.id);
          }
        }
      } else {
        const targetId = Number(body.sectionId);
        const direction = body.direction === 'up' || body.direction === 'down' ? body.direction : null;
        if (!Number.isInteger(targetId) || !direction) {
          return NextResponse.json(
            { success: false, error: 'بيانات إعادة الترتيب غير صالحة' },
            { status: 400 }
          );
        }

        nextOrderIds = allSections.map((s) => s.id);
        const idx = nextOrderIds.indexOf(targetId);
        if (idx === -1) {
          return NextResponse.json(
            { success: false, error: 'القسم المطلوب غير موجود' },
            { status: 404 }
          );
        }

        const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (swapIdx < 0 || swapIdx >= nextOrderIds.length) {
          const unchanged = await prisma.homeSection.findMany({
            orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
          });
          return NextResponse.json({
            success: true,
            sections: unchanged.map((s) => ({
              ...s,
              config: parseHomeSectionConfig(s.configJson),
            })),
          });
        }

        const temp = nextOrderIds[idx];
        nextOrderIds[idx] = nextOrderIds[swapIdx];
        nextOrderIds[swapIdx] = temp;
      }

      await prisma.$transaction(
        nextOrderIds.map((id, index) =>
          prisma.homeSection.update({
            where: { id },
            data: { displayOrder: index },
          })
        )
      );

      const reordered = await prisma.homeSection.findMany({
        orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
      });

      revalidatePath('/');
      revalidatePath('/admin/homepage');

      return NextResponse.json({
        success: true,
        sections: reordered.map((s) => ({
          ...s,
          config: parseHomeSectionConfig(s.configJson),
        })),
      });
    }

    // 2. Update a single HomeSection
    const sectionId = Number(body.id);
    if (!Number.isInteger(sectionId) || sectionId <= 0) {
      return NextResponse.json(
        { success: false, error: 'معرف القسم غير صالح' },
        { status: 400 }
      );
    }

    const existing = await prisma.homeSection.findUnique({
      where: { id: sectionId },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'القسم غير موجود' },
        { status: 404 }
      );
    }

    const updateData: {
      titleAr?: string | null;
      subtitleAr?: string | null;
      isActive?: boolean;
      configJson?: string | null;
    } = {};

    if (body.titleAr !== undefined) {
      updateData.titleAr =
        typeof body.titleAr === 'string' && body.titleAr.trim() !== ''
          ? body.titleAr.trim().slice(0, 160)
          : null;
    }

    if (body.subtitleAr !== undefined) {
      updateData.subtitleAr =
        typeof body.subtitleAr === 'string' && body.subtitleAr.trim() !== ''
          ? body.subtitleAr.trim().slice(0, 300)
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

    if (body.config !== undefined) {
      if (!isHomeSectionType(existing.type)) {
        return NextResponse.json(
          { success: false, error: 'نوع القسم غير مدعوم' },
          { status: 400 }
        );
      }
      const sanitized = sanitizeHomeSectionConfig(existing.type, body.config);
      updateData.configJson = JSON.stringify(sanitized);
    }

    const updated = await prisma.homeSection.update({
      where: { id: sectionId },
      data: updateData,
    });

    revalidatePath('/');
    revalidatePath('/admin/homepage');

    return NextResponse.json({
      success: true,
      section: {
        ...updated,
        config: parseHomeSectionConfig(updated.configJson),
      },
    });
  } catch (error: unknown) {
    console.error(
      'Admin update home section error:',
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء حفظ إعدادات الصفحة الرئيسية' },
      { status: 500 }
    );
  }
}
