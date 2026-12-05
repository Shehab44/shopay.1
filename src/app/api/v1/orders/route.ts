/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import prisma from '@/lib/db';
import { getStoreSettings } from '@/lib/store-settings';
import { isStaffRole, normalizeRole } from '@/lib/roles';

export async function POST(request: Request) {
  try {
    // 0. Mandatory Authenticated Customer Check (Fail-Closed)
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json(
        { error: 'يرجى تسجيل الدخول أو إنشاء حساب مجاني لتثبيت الطلب' },
        { status: 401 }
      );
    }

    const sessionUserId = parseInt(String((session.user as any).id), 10);
    if (isNaN(sessionUserId) || sessionUserId <= 0) {
      return NextResponse.json(
        { error: 'جلسة غير صالحة. يرجى تسجيل الدخول مجدداً' },
        { status: 401 }
      );
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: sessionUserId },
      select: { id: true, role: true, isActive: true },
    });

    if (!dbUser || !dbUser.isActive) {
      return NextResponse.json(
        { error: 'حسابك غير مفعّل أو غير موجود. يرجى تسجيل الدخول مجدداً' },
        { status: 401 }
      );
    }

    if (isStaffRole(normalizeRole(dbUser.role))) {
      return NextResponse.json(
        { error: 'لا يمكن إتمام طلبات الشراء باستخدام حساب إداري. يرجى تسجيل الدخول بحساب زبون.' },
        { status: 403 }
      );
    }

    const body = await request.json();

    // 1. Strict Input Stripping: Only extract contact & delivery details + raw items
    // Absolutely ignore any client-supplied prices, totals, or subtotals
    const { name, phone, city, address, notes, items, paymentMethod } = body;

    // Validate customer contact & shipping details
    if (
      !name || typeof name !== 'string' || !name.trim() ||
      !phone || typeof phone !== 'string' || !phone.trim() ||
      !city || typeof city !== 'string' || !city.trim() ||
      !address || typeof address !== 'string' || !address.trim() ||
      !Array.isArray(items) || items.length === 0
    ) {
      return NextResponse.json(
        { error: 'بيانات الطلب غير مكتملة أو غير صالحة' },
        { status: 400 }
      );
    }

    // 2. Strict Item Extraction: Accept ONLY productId and quantity
    const sanitizedItems: { productId: number; quantity: number }[] = [];
    for (const item of items) {
      if (!item || typeof item !== 'object') {
        return NextResponse.json(
          { error: 'بيانات عنصر الطلب غير صالحة' },
          { status: 400 }
        );
      }

      const rawId = item.productId;
      const parsedId = typeof rawId === 'number' ? rawId : parseInt(String(rawId), 10);
      const quantity = item.quantity;

      if (isNaN(parsedId) || !Number.isInteger(parsedId) || parsedId <= 0) {
        return NextResponse.json(
          { error: 'معرف المنتج غير صالح' },
          { status: 400 }
        );
      }

      if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity <= 0) {
        return NextResponse.json(
          { error: 'كمية المنتج غير صالحة، يجب أن تكون رقماً صحيحاً أكبر من صفر' },
          { status: 400 }
        );
      }

      sanitizedItems.push({ productId: parsedId, quantity });
    }

    // Aggregate quantities by productId to validate against stock
    const productQuantityMap = new Map<number, number>();
    for (const item of sanitizedItems) {
      productQuantityMap.set(
        item.productId,
        (productQuantityMap.get(item.productId) || 0) + item.quantity
      );
    }

    const productIds = Array.from(productQuantityMap.keys());

    // 3. Fail Closed Database Verification: Fetch authoritative products
    //    Enforce Zero-Price Firewall: reject inactive products or products with price <= 0
    const dbProducts = await prisma.product.findMany({
      where: {
        id: { in: productIds },
      },
    });

    if (dbProducts.length !== productIds.length) {
      return NextResponse.json(
        { error: 'عذراً، أحد المنتجات المطلوبة غير متوفر أو غير صالح' },
        { status: 400 }
      );
    }

    const dbProductMap = new Map(dbProducts.map((p) => [p.id, p]));

    // Fail Closed Active, Price > 0, and Stock Verification
    for (const [productId, reqQty] of productQuantityMap.entries()) {
      const dbProduct = dbProductMap.get(productId)!;

      if (!dbProduct.isActive) {
        return NextResponse.json(
          { error: `عذراً، المنتج "${dbProduct.nameAr}" غير مفعّل أو غير متوفر حالياً` },
          { status: 400 }
        );
      }

      if (!Number.isFinite(dbProduct.price) || dbProduct.price <= 0) {
        return NextResponse.json(
          { error: `عذراً، لا يمكن إتمام الطلب للمنتج "${dbProduct.nameAr}" لأن سعره غير محدد حالياً` },
          { status: 400 }
        );
      }

      if (!dbProduct.allowOutOfStockOrder) {
        if (dbProduct.stockQuantity <= 0) {
          return NextResponse.json(
            {
              error: `عذراً، المنتج "${dbProduct.nameAr}" نفد من المخزون حالياً ولا يمكن إتمام طلبه`,
            },
            { status: 400 }
          );
        }

        if (reqQty > dbProduct.stockQuantity) {
          return NextResponse.json(
            {
              error: `الكمية المطلوبة (${reqQty}) غير متوفرة في المخزون للمنتج: "${dbProduct.nameAr}". المتوفر حالياً: ${dbProduct.stockQuantity}`,
            },
            { status: 400 }
          );
        }
      }
    }

    // 4. Exclusive Server-Side Financial Calculation
    let calculatedSubtotal = 0;
    const orderItemsData = sanitizedItems.map((item) => {
      const dbProduct = dbProductMap.get(item.productId)!;
      const officialUnitPrice = dbProduct.price; // authoritative DB price
      const itemTotal = officialUnitPrice * item.quantity;
      calculatedSubtotal += itemTotal;

      return {
        productId: item.productId,
        quantity: item.quantity,
        unitPriceAtOrder: officialUnitPrice,
      };
    });

    const storeSettings = await getStoreSettings();
    const officialShippingFee = Math.max(0, Number(storeSettings.defaultShippingFee) || 0);
    const roundedSubtotal = Math.round(calculatedSubtotal * 100) / 100;
    const calculatedTotalAmount = Math.round((roundedSubtotal + officialShippingFee) * 100) / 100;

    // 5. Transactional Persistence bound strictly to the authenticated customer account
    const order = await prisma.$transaction(async (tx) => {
      const savedAddress = await tx.address.create({
        data: {
          userId: dbUser.id,
          fullAddress: address.trim(),
          city: city.trim(),
          isDefault: true,
        },
      });

      const createdOrder = await tx.order.create({
        data: {
          userId: dbUser.id,
          addressId: savedAddress.id,
          subtotal: roundedSubtotal,
          shippingFee: officialShippingFee,
          total: calculatedTotalAmount,
          status: 'pending',
          paymentMethod:
            typeof paymentMethod === 'string' && paymentMethod.trim()
              ? paymentMethod.trim()
              : 'cod',
          notes: notes && typeof notes === 'string' ? notes.trim() : null,
          items: {
            create: orderItemsData,
          },
        },
        include: {
          items: true,
        },
      });

      // Atomically decrement inventory (respecting allowOutOfStockOrder override)
      for (const [productId, qtyToDecrement] of productQuantityMap.entries()) {
        const dbProduct = dbProductMap.get(productId)!;

        if (dbProduct.allowOutOfStockOrder) {
          const decrementAmount = Math.min(Math.max(0, dbProduct.stockQuantity), qtyToDecrement);
          const updateResult = await tx.product.updateMany({
            where: {
              id: productId,
              isActive: true,
              price: { gt: 0 },
              allowOutOfStockOrder: true,
            },
            data: decrementAmount > 0 ? { stockQuantity: { decrement: decrementAmount } } : {},
          });

          if (updateResult.count === 0) {
            const unavailableErr: any = new Error(`عذراً، المنتج "${dbProduct.nameAr}" لم يعد متاحاً للطلب`);
            unavailableErr.status = 400;
            throw unavailableErr;
          }
        } else {
          const updateResult = await tx.product.updateMany({
            where: {
              id: productId,
              isActive: true,
              price: { gt: 0 },
              stockQuantity: { gte: qtyToDecrement },
            },
            data: {
              stockQuantity: {
                decrement: qtyToDecrement,
              },
            },
          });

          if (updateResult.count === 0) {
            const outOfStockErr: any = new Error('الكمية المطلوبة لم تعد متوفرة في المخزون أثناء معالجة الطلب');
            outOfStockErr.status = 400;
            throw outOfStockErr;
          }
        }
      }

      return createdOrder;
    });

    return NextResponse.json({
      success: true,
      orderId: order.id,
      subtotal: order.subtotal,
      shippingFee: order.shippingFee,
      total: order.total,
    });
  } catch (error: any) {
    console.error('Create order error:', error);
    if ((error as any).status === 400) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : String(error) },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: (error instanceof Error ? error.message : String(error)) || 'فشل في حفظ الطلب' },
      { status: 500 }
    );
  }
}
