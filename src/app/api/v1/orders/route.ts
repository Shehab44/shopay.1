import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import prisma from "@/lib/db";
import { getStoreSettings } from "@/lib/store-settings";
import {
  requireCustomerApi,
  type AuthorizedCustomer,
} from "@/lib/customer-auth";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { CURRENCY_SYMBOL } from "@/lib/constants";
import {
  isValidLebanesePhone,
  toCanonicalLebanesePhone,
} from "@/lib/phone";
import { checkRateLimit, guestOrderCache } from "@/lib/rateLimit";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

class OrderValidationError extends Error {
  status = 400;
  constructor(message: string) {
    super(message);
    this.name = "OrderValidationError";
  }
}

interface RawOrderItemInput {
  productId?: unknown;
  quantity?: unknown;
}

export async function POST(request: Request) {
  try {
    // 0. Resolve session:
    //    - If signed in: MUST pass fail-closed requireCustomerApi() (checks isActive, tokenVersion, non-staff).
    //    - If Guest (no session): allow standalone guest order WITHOUT creating/touching User records
    //      so an existing customer's unique User.phone NEVER triggers P2002 or links to their account.
    const session = await getServerSession(authOptions);
    let authenticatedCustomer: AuthorizedCustomer | null = null;

    if (session?.user) {
      const auth = await requireCustomerApi();
      if (auth instanceof NextResponse) return auth;
      authenticatedCustomer = auth;
    } else {
      const rawFwd =
        request.headers.get("x-forwarded-for") ||
        request.headers.get("x-real-ip") ||
        "unknown-ip";
      const ip = rawFwd.split(",")[0].trim() || "unknown-ip";
      const guestRate = checkRateLimit(
        guestOrderCache,
        `guest_order_ip_${ip}`,
        10
      );
      if (!guestRate.success) {
        return NextResponse.json(
          { error: "طلبات كثيرة جداً. يرجى المحاولة بعد 15 دقيقة." },
          { status: 429 }
        );
      }
    }

    const body: {
      name?: unknown;
      phone?: unknown;
      email?: unknown;
      city?: unknown;
      area?: unknown;
      address?: unknown;
      addressId?: unknown;
      notes?: unknown;
      items?: unknown;
      paymentMethod?: unknown;
    } = await request.json();

    // 1. Strict Input Stripping: Ignore any client-supplied prices, totals, or subtotals
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const rawPhone = typeof body.phone === "string" ? body.phone.trim() : "";
    const city = typeof body.city === "string" ? body.city.trim() : "";
    const area =
      typeof body.area === "string" && body.area.trim()
        ? body.area.trim().slice(0, 80)
        : null;
    const address = typeof body.address === "string" ? body.address.trim() : "";
    const rawEmail =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const notes =
      typeof body.notes === "string" && body.notes.trim()
        ? body.notes.trim()
        : null;
    const paymentMethod =
      typeof body.paymentMethod === "string" && body.paymentMethod.trim()
        ? body.paymentMethod.trim()
        : "cod";
    const parsedAddressId =
      typeof body.addressId === "number"
        ? body.addressId
        : typeof body.addressId === "string" && body.addressId.trim()
        ? parseInt(body.addressId, 10)
        : null;

    if (
      !name ||
      !rawPhone ||
      !city ||
      !address ||
      !Array.isArray(body.items) ||
      body.items.length === 0
    ) {
      return NextResponse.json(
        { error: "بيانات الطلب غير مكتملة أو غير صالحة" },
        { status: 400 }
      );
    }

    if (!authenticatedCustomer && !isValidLebanesePhone(rawPhone)) {
      return NextResponse.json(
        { error: "يرجى إدخال رقم هاتف لبناني صحيح لتأكيد التوصيل" },
        { status: 400 }
      );
    }

    if (rawEmail && !EMAIL_REGEX.test(rawEmail)) {
      return NextResponse.json(
        { error: "صيغة البريد الإلكتروني غير صحيحة" },
        { status: 400 }
      );
    }

    const shippingPhone = isValidLebanesePhone(rawPhone)
      ? toCanonicalLebanesePhone(rawPhone)
      : rawPhone;
    const fullShippingAddress = area ? `${area} - ${address}` : address;

    // 2. Strict Item Extraction: Accept ONLY productId and quantity
    const sanitizedItems: { productId: number; quantity: number }[] = [];
    for (const rawItem of body.items) {
      if (!rawItem || typeof rawItem !== "object") {
        return NextResponse.json(
          { error: "بيانات عنصر الطلب غير صالحة" },
          { status: 400 }
        );
      }

      const item = rawItem as RawOrderItemInput;
      const parsedId =
        typeof item.productId === "number"
          ? item.productId
          : parseInt(String(item.productId ?? ""), 10);
      const quantity = item.quantity;

      if (isNaN(parsedId) || !Number.isInteger(parsedId) || parsedId <= 0) {
        return NextResponse.json(
          { error: "معرف المنتج غير صالح" },
          { status: 400 }
        );
      }

      if (
        typeof quantity !== "number" ||
        !Number.isInteger(quantity) ||
        quantity <= 0
      ) {
        return NextResponse.json(
          {
            error:
              "كمية المنتج غير صالحة، يجب أن تكون رقماً صحيحاً أكبر من صفر",
          },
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
    const dbProducts = await prisma.product.findMany({
      where: {
        id: { in: productIds },
      },
    });

    if (dbProducts.length !== productIds.length) {
      return NextResponse.json(
        { error: "عذراً، أحد المنتجات المطلوبة غير متوفر أو غير صالح" },
        { status: 400 }
      );
    }

    const dbProductMap = new Map(dbProducts.map((p) => [p.id, p]));

    for (const [productId, reqQty] of productQuantityMap.entries()) {
      const dbProduct = dbProductMap.get(productId)!;

      if (!dbProduct.isActive) {
        return NextResponse.json(
          {
            error: `عذراً، المنتج "${dbProduct.nameAr}" غير مفعّل أو غير متوفر حالياً`,
          },
          { status: 400 }
        );
      }

      if (!Number.isFinite(dbProduct.price) || dbProduct.price <= 0) {
        return NextResponse.json(
          {
            error: `عذراً، لا يمكن إتمام الطلب للمنتج "${dbProduct.nameAr}" لأن سعره غير محدد حالياً`,
          },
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
      const officialUnitPrice = dbProduct.price;
      calculatedSubtotal += officialUnitPrice * item.quantity;

      return {
        productId: item.productId,
        quantity: item.quantity,
        unitPriceAtOrder: officialUnitPrice,
      };
    });

    const storeSettings = await getStoreSettings();
    const officialShippingFee = Math.max(
      0,
      Number(storeSettings.defaultShippingFee) || 0
    );
    const roundedSubtotal = Math.round(calculatedSubtotal * 100) / 100;
    const calculatedTotalAmount =
      Math.round((roundedSubtotal + officialShippingFee) * 100) / 100;

    // 5. Transactional Persistence:
    //    - Authenticated customer: deduplicate saved address + link userId & addressId + snapshot shipping fields
    //    - Guest: userId = null, addressId = null, snapshot shipping fields ONLY (never touches User table!)
    const order = await prisma.$transaction(async (tx) => {
      let targetAddressId: number | null = null;

      if (authenticatedCustomer) {
        const existingAddresses = await tx.address.findMany({
          where: { userId: authenticatedCustomer.id },
          select: {
            id: true,
            city: true,
            area: true,
            fullAddress: true,
          },
        });

        const normalizedCity = city.toLowerCase();
        const normalizedAddress = address.toLowerCase();
        const normalizedArea = (area || "").toLowerCase();

        const matchedById =
          parsedAddressId && !isNaN(parsedAddressId)
            ? existingAddresses.find(
                (a) =>
                  a.id === parsedAddressId &&
                  (a.city || "").trim().toLowerCase() === normalizedCity &&
                  (a.fullAddress || "").trim().toLowerCase() ===
                    normalizedAddress
              )
            : undefined;

        const matchedIdentical =
          matchedById ??
          existingAddresses.find(
            (a) =>
              (a.city || "").trim().toLowerCase() === normalizedCity &&
              (a.fullAddress || "").trim().toLowerCase() ===
                normalizedAddress &&
              (a.area || "").trim().toLowerCase() === normalizedArea
          );

        await tx.address.updateMany({
          where: { userId: authenticatedCustomer.id, isDefault: true },
          data: { isDefault: false },
        });

        if (matchedIdentical) {
          await tx.address.update({
            where: { id: matchedIdentical.id },
            data: { isDefault: true },
          });
          targetAddressId = matchedIdentical.id;
        } else {
          const createdAddress = await tx.address.create({
            data: {
              userId: authenticatedCustomer.id,
              city,
              area,
              fullAddress: address,
              isDefault: true,
            },
            select: { id: true },
          });
          targetAddressId = createdAddress.id;
        }
      }

      const createdOrder = await tx.order.create({
        data: {
          userId: authenticatedCustomer ? authenticatedCustomer.id : null,
          addressId: targetAddressId,
          shippingName: name,
          shippingPhone,
          shippingCity: city,
          shippingAddress: fullShippingAddress,
          subtotal: roundedSubtotal,
          shippingFee: officialShippingFee,
          total: calculatedTotalAmount,
          status: "pending",
          paymentMethod,
          notes,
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
          const decrementAmount = Math.min(
            Math.max(0, dbProduct.stockQuantity),
            qtyToDecrement
          );
          const updateResult = await tx.product.updateMany({
            where: {
              id: productId,
              isActive: true,
              price: { gt: 0 },
              allowOutOfStockOrder: true,
            },
            data:
              decrementAmount > 0
                ? { stockQuantity: { decrement: decrementAmount } }
                : {},
          });

          if (updateResult.count === 0) {
            throw new OrderValidationError(
              `عذراً، المنتج "${dbProduct.nameAr}" لم يعد متاحاً للطلب`
            );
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
            throw new OrderValidationError(
              "الكمية المطلوبة لم تعد متوفرة في المخزون أثناء معالجة الطلب"
            );
          }
        }
      }

      return createdOrder;
    });

    // 6. Non-blocking Order Confirmation Email (never fails the order)
    const confirmationEmail =
      rawEmail || authenticatedCustomer?.email || "";
    let emailSent = false;
    if (confirmationEmail && EMAIL_REGEX.test(confirmationEmail)) {
      try {
        const emailResult = await sendOrderConfirmationEmail({
          to: confirmationEmail,
          orderId: order.id,
          customerName: name,
          city,
          fullAddress: fullShippingAddress,
          paymentMethod,
          subtotal: roundedSubtotal,
          shippingFee: officialShippingFee,
          total: calculatedTotalAmount,
          currencySymbol: CURRENCY_SYMBOL,
          items: sanitizedItems.map((item) => {
            const dbProduct = dbProductMap.get(item.productId)!;
            return {
              nameAr: dbProduct.nameAr,
              matCode: dbProduct.matCode,
              quantity: item.quantity,
              unitPriceAtOrder: dbProduct.price,
            };
          }),
        });
        emailSent = emailResult.ok;
      } catch (emailErr: unknown) {
        console.error(
          `[Order #${order.id} Confirmation Email Error]`,
          emailErr instanceof Error ? emailErr.message : String(emailErr)
        );
      }
    }

    return NextResponse.json({
      success: true,
      orderId: order.id,
      subtotal: order.subtotal,
      shippingFee: order.shippingFee,
      total: order.total,
      emailSent,
    });
  } catch (error: unknown) {
    console.error("Create order error:", error);
    if (error instanceof OrderValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json(
      {
        error:
          process.env.NODE_ENV === "production"
            ? "حدث خطأ أثناء حفظ الطلب، يرجى المحاولة لاحقاً"
            : (error instanceof Error ? error.message : String(error)) ||
              "فشل في حفظ الطلب",
      },
      { status: 500 }
    );
  }
}
