import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { checkRateLimit, subscriberCache } from '@/lib/rateLimit';
import {
  SUBSCRIBER_CHANNELS,
  SUBSCRIBER_SOURCES,
  type SubscriberChannel,
  type SubscriberSource,
} from '@/lib/home-sections';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'unknown';
}

function normalizeWhatsAppPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) {
    return null;
  }
  return `+${digits}`;
}

export async function POST(request: Request) {
  try {
    const clientIp = getClientIp(request);
    const rateCheck = checkRateLimit(subscriberCache, `sub:${clientIp}`, 5);
    if (!rateCheck.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'تم إرسال عدة طلبات اشتراك مؤخراً. يرجى المحاولة بعد قليل.',
        },
        { status: 429 }
      );
    }

    const body: {
      contact?: unknown;
      channel?: unknown;
      source?: unknown;
      website?: unknown; // optional honeypot
    } = await request.json().catch(() => ({}));

    // Silent honeypot trap for automated bots
    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      return NextResponse.json({
        success: true,
        message: 'تم تسجيل اشتراكك بنجاح',
      });
    }

    const rawContact = typeof body.contact === 'string' ? body.contact.trim() : '';
    if (!rawContact) {
      return NextResponse.json(
        { success: false, error: 'يرجى إدخال البريد الإلكتروني أو رقم الواتساب' },
        { status: 400 }
      );
    }

    const rawSource = typeof body.source === 'string' ? body.source.trim().toUpperCase() : 'FOOTER';
    const source: SubscriberSource = (SUBSCRIBER_SOURCES as readonly string[]).includes(rawSource)
      ? (rawSource as SubscriberSource)
      : 'FOOTER';

    const rawChannel =
      typeof body.channel === 'string' ? body.channel.trim().toUpperCase() : '';
    let channel: SubscriberChannel;
    if ((SUBSCRIBER_CHANNELS as readonly string[]).includes(rawChannel)) {
      channel = rawChannel as SubscriberChannel;
    } else {
      channel = rawContact.includes('@') ? 'EMAIL' : 'WHATSAPP';
    }

    let normalizedContact = '';
    if (channel === 'EMAIL') {
      const lowered = rawContact.toLowerCase();
      if (!EMAIL_REGEX.test(lowered) || lowered.length > 180) {
        return NextResponse.json(
          { success: false, error: 'يرجى إدخال بريد إلكتروني صحيح' },
          { status: 400 }
        );
      }
      normalizedContact = lowered;
    } else {
      const normalizedPhone = normalizeWhatsAppPhone(rawContact);
      if (!normalizedPhone) {
        return NextResponse.json(
          { success: false, error: 'يرجى إدخال رقم واتساب صحيح (7 إلى 15 رقماً)' },
          { status: 400 }
        );
      }
      normalizedContact = normalizedPhone;
    }

    const existing = await prisma.subscriber.findUnique({
      where: {
        contact_source: {
          contact: normalizedContact,
          source,
        },
      },
      select: { id: true },
    });

    const subscriber = await prisma.subscriber.upsert({
      where: {
        contact_source: {
          contact: normalizedContact,
          source,
        },
      },
      update: { channel },
      create: {
        contact: normalizedContact,
        channel,
        source,
      },
    });

    return NextResponse.json(
      {
        success: true,
        alreadySubscribed: Boolean(existing),
        subscriber: {
          id: subscriber.id,
          channel: subscriber.channel,
          source: subscriber.source,
        },
        message: existing
          ? 'أنت مشترك بالفعل في هذه القائمة!'
          : source === 'COUNTDOWN_NOTIFY'
            ? 'تم تسجيلك بنجاح — سننبهك فور توفر العرض!'
            : 'شكراً لانضمامك إلى نشرة متجر النور!',
      },
      { status: existing ? 200 : 201 }
    );
  } catch (error: unknown) {
    console.error(
      'Public subscribe error:',
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      { success: false, error: 'تعذّر تسجيل الاشتراك حالياً. يرجى المحاولة لاحقاً.' },
      { status: 500 }
    );
  }
}
