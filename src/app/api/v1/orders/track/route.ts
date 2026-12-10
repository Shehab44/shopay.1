import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { trackOrderCache, checkRateLimit } from '@/lib/rateLimit';

/**
 * Normalizes Lebanese phone numbers for resilient matching:
 * - Converts Arabic-Indic digits (٠-٩) to ASCII digits
 * - Strips spaces, +, -, parentheses
 * - Strips leading country code (00961 or 961)
 * - Strips leading zeros (so 03 123 456, +961 3 123 456, 0096103123456 -> 3123456)
 */
function normalizeLebanesePhone(raw: string): string {
  // Support archived legacy guest phone format `guest:<id>:<phone>` so guest orders stay trackable
  const withoutArchivePrefix = raw.replace(/^guest:\d+:/i, '');
  const ascii = withoutArchivePrefix.replace(/[٠-٩]/g, (d) =>
    String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))
  );
  let digits = ascii.replace(/\D/g, '');
  if (digits.startsWith('00961')) {
    digits = digits.slice(5);
  } else if (digits.startsWith('961')) {
    digits = digits.slice(3);
  }
  digits = digits.replace(/^0+/, '');
  return digits;
}

export async function POST(request: Request) {
  try {
    const rawFwd =
      request.headers.get('x-forwarded-for') ||
      request.headers.get('x-real-ip') ||
      'unknown-ip';
    const ip = rawFwd.split(',')[0].trim() || 'unknown-ip';
    const rate = checkRateLimit(trackOrderCache, `track_${ip}`, 15);
    if (!rate.success) {
      return NextResponse.json(
        { success: false, error: 'طلبات كثيرة جداً، يرجى المحاولة بعد 15 دقيقة.' },
        { status: 429 }
      );
    }

    const body = await request.json();
    const rawOrderId = String(body?.orderId ?? '').trim().replace(/^#/, '');
    const rawPhone = typeof body?.phone === 'string' ? body.phone.trim() : '';

    const orderId = parseInt(rawOrderId, 10);
    const normalizedInputPhone = normalizeLebanesePhone(rawPhone);

    if (isNaN(orderId) || orderId <= 0 || !normalizedInputPhone || normalizedInputPhone.length < 7) {
      return NextResponse.json(
        { success: false, error: 'يرجى إدخال رقم طلب صحيح ورقم هاتف لبناني صحيح' },
        { status: 400 }
      );
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        status: true,
        paymentMethod: true,
        subtotal: true,
        shippingFee: true,
        total: true,
        createdAt: true,
        shippingName: true,
        shippingPhone: true,
        shippingCity: true,
        user: {
          select: {
            fullName: true,
            phone: true,
          },
        },
        address: {
          select: {
            city: true, // City ONLY — never expose fullAddress for guest privacy
          },
        },
        items: {
          select: {
            id: true,
            quantity: true,
            unitPriceAtOrder: true,
            product: {
              select: {
                nameAr: true,
                matCode: true,
                mainImageUrl: true,
              },
            },
          },
        },
      },
    });

    const authoritativePhone = order?.shippingPhone || order?.user?.phone || null;

    if (!order || !authoritativePhone) {
      return NextResponse.json(
        { success: false, error: 'لم يتم العثور على طلب مطابق لرقم الطلب ورقم الهاتف المدخلين' },
        { status: 404 }
      );
    }

    const normalizedOrderPhone = normalizeLebanesePhone(authoritativePhone);
    if (normalizedOrderPhone !== normalizedInputPhone) {
      return NextResponse.json(
        { success: false, error: 'لم يتم العثور على طلب مطابق لرقم الطلب ورقم الهاتف المدخلين' },
        { status: 404 }
      );
    }

    const displayFullName =
      order.shippingName || order.user?.fullName || 'عميلنا العزيز';

    // Privacy-safe response (no fullAddress, no raw phone, no internal user IDs)
    return NextResponse.json({
      success: true,
      order: {
        id: order.id,
        status: order.status,
        paymentMethod: order.paymentMethod || 'cod',
        subtotal: order.subtotal ?? 0,
        shippingFee: order.shippingFee ?? 0,
        total: order.total ?? 0,
        createdAt: order.createdAt,
        customerFirstName: displayFullName.split(/\s+/)[0] || 'عميلنا العزيز',
        city: order.shippingCity || order.address?.city || null,
        items: order.items.map((item) => ({
          id: item.id,
          quantity: item.quantity,
          unitPriceAtOrder: item.unitPriceAtOrder,
          nameAr: item.product?.nameAr || 'منتج',
          matCode: item.product?.matCode || '',
          mainImageUrl: item.product?.mainImageUrl || null,
        })),
      },
    });
  } catch (error: unknown) {
    console.error('Guest track order error:', error instanceof Error ? error.message : String(error));
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء البحث عن الطلب، يرجى المحاولة لاحقاً' },
      { status: 500 }
    );
  }
}
