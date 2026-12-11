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
import {
  checkRateLimit,
  customerOrderCache,
  getClientIp,
  guestOrderCache,
} from "@/lib/rateLimit";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_ORDER_ITEMS = 50;
const MAX_ITEM_QUANTITY = 99;
const MAX_NAME_LEN = 100;
const MAX_CITY_LEN = 80;
const MAX_AREA_LEN = 80;
const MAX_ADDRESS_LEN = 300;
const MAX_NOTES_LEN = 500;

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

    const ip = getClientIp(request);

    if (session?.user) {
      const auth = await requireCustomerApi();
      if (auth instanceof NextResponse) return auth;
      authenticatedCustomer = auth;

      const customerRate = checkRateLimit(
        customerOrderCache,
        `customer_order_${auth.id}_${ip}`,
        15
      );
      if (!customerRate.success) {
        return NextResponse.json(
          { error: "طلبات كثيرة جداً. يرجى المحاولة بعد 15 دقيقة." },
          { status: 429 }
        );
      }
    } else {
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

    if (name.length > MAX_NAME_LEN) {
      return NextResponse.json(
        { error: `الاسم الكامل يجب ألا يتجاوز ${MAX_NAME_LEN} حرفاً` },
        { status: 400 }
      );
    }

    if (city.length > MAX_CITY_LEN) {
      return NextResponse.json(
        { error: `اسم المدينة يجب ألا يتجاوز ${MAX_CITY_LEN} حرفاً` },
        { status: 400 }
      );
    }

    if (typeof body.area === "string" && body.area.trim().length > MAX_AREA_LEN) {
      return NextResponse.json(
        { error: `اسم المنطقة يجب ألا يتجاوز ${MAX_AREA_LEN} حرفاً` },
        { status: 400 }
      );
    }

    if (address.length > MAX_ADDRESS_LEN) {
      return NextResponse.json(
        { error: `العنوان التفصيلي يجب ألا يتجاوز ${MAX_ADDRESS_LEN} حرفاً` },
        { status: 400 }
      );
    }

    if (notes && notes.length > MAX_NOTES_LEN) {
      return NextResponse.json(
        { error: `الملاحظات يجب ألا تتجاوز ${MAX_NOTES_LEN} حرفاً` },
        { status: 400 }
      );
    }

    if (body.items.length > MAX_ORDER_ITEMS) {
      return NextResponse.json(
        { error: `الحد الأقصى هو ${MAX_ORDER_ITEMS} صنفاً في الطلب الواحد` },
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
        quantity <= 0 ||
        quantity > MAX_ITEM_QUANTITY
      ) {
        return NextResponse.json(
          {
            error: `كمية المنتج غير صالحة، يجب أن تكون رقماً صحيحاً بين 1 و ${MAX_ITEM_QUANTITY}`,
          },
          { status: 400 }
        );
      }

      sanitizedItems.push({ productId: parsedId, quantity });
    }

    // Aggregate quantities by productId to validate against stock & per-item quantity cap
    const productQuantityMap = new Map<number, number>();
    for (const item of sanitizedItems) {
      const nextQty = (productQuantityMap.get(item.productId) || 0) + item.quantity;
      if (nextQty > MAX_ITEM_QUANTITY) {
        return NextResponse.json(
          {
            error: `الحد الأقصى للكمية هو ${MAX_ITEM_QUANTITY} قطعة لكل صنف`,
          },
          { status: 400 }
        );
      }
      productQuantityMap.set(item.productId, nextQty);
    }

    if (productQuantityMap.size > MAX_ORDER_ITEMS) {
      return NextResponse.json(
        { error: `الحد الأقصى هو ${MAX_ORDER_ITEMS} صنفاً في الطلب الواحد` },
        { status: 400 }
      );
    }

    // Deterministic ascending order prevents PostgreSQL row-lock deadlocks
    const sortedProductEntries = Array.from(productQuantityMap.entries()).sort(
      (a, b) => a[0] - b[0]
    );
    const productIds = sortedProductEntries.map(([id]) => id);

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

      // Atomically decrement inventory in ascending productId order (prevents deadlocks & negative stock)
      for (const [productId, qtyToDecrement] of sortedProductEntries) {
        const dbProduct = dbProductMap.get(productId)!;

        if (dbProduct.allowOutOfStockOrder) {
          // Re-read authoritative stock inside transaction to avoid stale-read race
          const fresh = await tx.product.findUnique({
            where: { id: productId },
            select: {
              isActive: true,
              price: true,
              allowOutOfStockOrder: true,
              stockQuantity: true,
            },
          });

          if (
            !fresh ||
            !fresh.isActive ||
            !Number.isFinite(fresh.price) ||
            fresh.price <= 0 ||
            !fresh.allowOutOfStockOrder
          ) {
            throw new OrderValidationError(
              `عذراً، المنتج "${dbProduct.nameAr}" لم يعد متاحاً للطلب`
            );
          }

          if (fresh.stockQuantity > 0) {
            const decrementAmount = Math.min(
              fresh.stockQuantity,
              qtyToDecrement
            );
            const updateResult = await tx.product.updateMany({
              where: {
                id: productId,
                isActive: true,
                price: { gt: 0 },
                allowOutOfStockOrder: true,
                stockQuantity: { gte: decrementAmount },
              },
              data: {
                stockQuantity: { decrement: decrementAmount },
              },
            });

            if (updateResult.count === 0) {
              // Concurrent order reduced stock below decrementAmount; clamp remaining stock safely to 0 (never negative)
              const clampResult = await tx.product.updateMany({
                where: {
                  id: productId,
                  isActive: true,
                  price: { gt: 0 },
                  allowOutOfStockOrder: true,
                  stockQuantity: { gt: 0, lte: qtyToDecrement },
                },
                data: { stockQuantity: 0 },
              });

              if (clampResult.count === 0) {
                const verifyStillAvailable = await tx.product.findUnique({
                  where: { id: productId },
                  select: {
                    isActive: true,
                    price: true,
                    allowOutOfStockOrder: true,
                  },
                });
                if (
                  !verifyStillAvailable ||
                  !verifyStillAvailable.isActive ||
                  verifyStillAvailable.price <= 0 ||
                  !verifyStillAvailable.allowOutOfStockOrder
                ) {
                  throw new OrderValidationError(
                    `عذراً، المنتج "${dbProduct.nameAr}" لم يعد متاحاً للطلب`
                  );
                }
              }
            }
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
