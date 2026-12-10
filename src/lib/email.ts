/**
 * Centralized Email Delivery Layer powered by Resend REST API.
 *
 * - Reads `RESEND_API_KEY` and `EMAIL_FROM` from environment variables.
 * - Defaults `EMAIL_FROM` to `ALNOOR STORE <onboarding@resend.dev>` for instant
 *   testing and zero-code-change domain switching in production.
 * - Safe Local Development Mode: when `RESEND_API_KEY` is missing outside
 *   production, prints the email details & OTP cleanly to the server console.
 * - Production Fail-Safe: logs a clear server error without ever leaking OTPs
 *   into HTTP responses.
 */

export interface SendEmailResult {
  ok: boolean;
  mode: "resend" | "dev-console" | "error";
  id?: string;
  error?: string;
}

export interface OrderConfirmationEmailItem {
  nameAr: string;
  matCode?: string | null;
  quantity: number;
  unitPriceAtOrder: number;
}

export interface OrderConfirmationEmailParams {
  to: string;
  orderId: number;
  customerName: string;
  city: string;
  fullAddress: string;
  paymentMethod: string;
  subtotal: number;
  shippingFee: number;
  total: number;
  items: OrderConfirmationEmailItem[];
  currencySymbol?: string;
}

const DEFAULT_EMAIL_FROM = "ALNOOR STORE <onboarding@resend.dev>";

function getEmailConfig() {
  return {
    apiKey: process.env.RESEND_API_KEY?.trim() || "",
    from: process.env.EMAIL_FROM?.trim() || DEFAULT_EMAIL_FROM,
    appUrl: (process.env.NEXTAUTH_URL?.trim() || "http://localhost:3000").replace(
      /\/+$/,
      ""
    ),
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function wrapBrandedEmailLayout({
  title,
  preheader,
  bodyHtml,
}: {
  title: string;
  preheader: string;
  bodyHtml: string;
}): string {
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#FAF6F2;font-family:'Segoe UI',Tahoma,Arial,sans-serif;color:#1C1917;direction:rtl;text-align:right;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#FAF6F2;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background-color:#FFFFFF;border:1px solid #EAE4DC;border-radius:16px;overflow:hidden;">
          <!-- Brand Header -->
          <tr>
            <td style="background-color:#5C4033;padding:24px 28px;text-align:center;border-bottom:4px solid #B87333;">
              <div style="font-size:22px;font-weight:800;letter-spacing:2px;color:#FFFFFF;direction:ltr;display:inline-block;">
                ALNOOR <span style="color:#E5B887;">STORE</span>
              </div>
              <div style="font-size:12px;color:#EAE4DC;margin-top:6px;">
                متجر النور — لبنان / البقاع / عنجر
              </div>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding:28px 26px;text-align:right;direction:rtl;">
              ${bodyHtml}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#FAF6F2;border-top:1px solid #EAE4DC;padding:18px 26px;text-align:center;font-size:12px;color:#57534E;line-height:1.7;">
              <div><strong>ALNOOR STORE</strong> — لبنان / البقاع / عنجر / الطريق العام / بجانب حي الفردوس</div>
              <div style="margin-top:4px;color:#78716C;">هذه رسالة آلية، يرجى عدم الرد المباشر عليها.</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendEmail({
  to,
  subject,
  html,
  text,
  devMeta,
}: {
  to: string;
  subject: string;
  html: string;
  text: string;
  devMeta?: string;
}): Promise<SendEmailResult> {
  const { apiKey, from } = getEmailConfig();
  const recipient = to.trim().toLowerCase();

  if (!apiKey) {
    if (process.env.NODE_ENV !== "production") {
      console.info(
        [
          "==========================================================",
          "[ALNOOR STORE Email — Local Dev Console Mode]",
          `From:    ${from}`,
          `To:      ${recipient}`,
          `Subject: ${subject}`,
          ...(devMeta ? [`Details: ${devMeta}`] : []),
          "--- Plain Text ---",
          text,
          "==========================================================",
        ].join("\n")
      );
      return { ok: true, mode: "dev-console" };
    }

    console.error(
      "[ALNOOR STORE Email Error] RESEND_API_KEY is not configured in production environment."
    );
    return {
      ok: false,
      mode: "error",
      error: "EMAIL_PROVIDER_NOT_CONFIGURED",
    };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [recipient],
        subject,
        html,
        text,
      }),
      signal: AbortSignal.timeout(10000),
    });

    const data: { id?: string; message?: string; name?: string } =
      await response.json().catch(() => ({}));

    if (!response.ok) {
      console.error(
        `[ALNOOR STORE Resend Error] HTTP ${response.status}: ${data.message || data.name || "Unknown error"}`
      );
      return {
        ok: false,
        mode: "error",
        error: data.message || `HTTP_${response.status}`,
      };
    }

    return {
      ok: true,
      mode: "resend",
      id: data.id,
    };
  } catch (err: unknown) {
    console.error(
      "[ALNOOR STORE Resend Network Error]",
      err instanceof Error ? err.message : String(err)
    );
    return {
      ok: false,
      mode: "error",
      error: err instanceof Error ? err.message : "NETWORK_ERROR",
    };
  }
}

export async function sendPasswordResetOtpEmail({
  to,
  fullName,
  otpCode,
  expiresMinutes = 10,
}: {
  to: string;
  fullName?: string | null;
  otpCode: string;
  expiresMinutes?: number;
}): Promise<SendEmailResult> {
  const safeName = escapeHtml((fullName || "عميلنا العزيز").trim());
  const safeCode = escapeHtml(otpCode);
  const subject = "رمز استعادة كلمة المرور — ALNOOR STORE";

  const html = wrapBrandedEmailLayout({
    title: subject,
    preheader: `رمز التحقق الخاص بك هو ${otpCode} وصالح لمدة ${expiresMinutes} دقائق.`,
    bodyHtml: `
      <h1 style="margin:0 0 12px 0;font-size:20px;font-weight:800;color:#1C1917;">
        مرحباً ${safeName}،
      </h1>
      <p style="margin:0 0 18px 0;font-size:14px;line-height:1.8;color:#57534E;">
        تلقّينا طلباً لإعادة تعيين كلمة المرور الخاصة بحسابك في <strong>ALNOOR STORE</strong>. استخدم رمز التحقق التالي لإتمام العملية:
      </p>
      <div style="background-color:#FAF6F2;border:1.5px dashed #B87333;border-radius:14px;padding:22px 16px;text-align:center;margin:20px 0;">
        <div style="font-size:12px;color:#57534E;margin-bottom:8px;font-weight:700;">رمز التحقق المكوّن من 6 أرقام</div>
        <div style="font-size:34px;font-weight:800;letter-spacing:10px;color:#5C4033;direction:ltr;font-family:'Courier New',Courier,monospace;">
          ${safeCode}
        </div>
        <div style="font-size:12px;color:#B87333;font-weight:700;margin-top:10px;">
          صالح لمدة ${expiresMinutes} دقائق وللاستخدام مرة واحدة فقط
        </div>
      </div>
      <p style="margin:18px 0 0 0;font-size:13px;line-height:1.7;color:#57534E;">
        إذا لم تطلب استعادة كلمة المرور، يمكنك تجاهل هذه الرسالة بأمان؛ حسابك وكلمة مرورك لم يتغيرا.
      </p>
    `,
  });

  const text = [
    `مرحباً ${(fullName || "عميلنا العزيز").trim()}،`,
    "",
    `رمز استعادة كلمة المرور الخاص بك في ALNOOR STORE هو: ${otpCode}`,
    `هذا الرمز صالح لمدة ${expiresMinutes} دقائق وللاستخدام مرة واحدة فقط.`,
    "",
    "إذا لم تطلب هذا الرمز، يرجى تجاهل هذه الرسالة.",
  ].join("\n");

  return sendEmail({
    to,
    subject,
    html,
    text,
    devMeta: `PASSWORD_RESET OTP = ${otpCode} (valid ${expiresMinutes} min)`,
  });
}

export async function sendOrderConfirmationEmail(
  params: OrderConfirmationEmailParams
): Promise<SendEmailResult> {
  const { appUrl } = getEmailConfig();
  const currency = params.currencySymbol || "$";
  const safeName = escapeHtml(params.customerName.trim() || "عميلنا العزيز");
  const safeCity = escapeHtml(params.city.trim());
  const safeAddress = escapeHtml(params.fullAddress.trim());
  const paymentLabel =
    params.paymentMethod === "cod"
      ? "الدفع عند الاستلام (COD)"
      : escapeHtml(params.paymentMethod);

  const itemsRowsHtml = params.items
    .map((item) => {
      const lineTotal = (item.unitPriceAtOrder * item.quantity).toFixed(2);
      const unitPrice = item.unitPriceAtOrder.toFixed(2);
      return `
        <tr>
          <td style="padding:10px 12px;border-bottom:1px solid #F0EAE2;font-size:13px;color:#1C1917;font-weight:700;">
            ${escapeHtml(item.nameAr)}
            ${
              item.matCode
                ? `<div style="font-size:11px;color:#78716C;font-weight:400;margin-top:2px;direction:ltr;text-align:right;">#${escapeHtml(item.matCode)}</div>`
                : ""
            }
          </td>
          <td style="padding:10px 8px;border-bottom:1px solid #F0EAE2;font-size:13px;color:#57534E;text-align:center;white-space:nowrap;">
            ${item.quantity} × ${unitPrice}${currency}
          </td>
          <td style="padding:10px 12px;border-bottom:1px solid #F0EAE2;font-size:13px;color:#5C4033;font-weight:800;text-align:left;white-space:nowrap;direction:ltr;">
            ${currency}${lineTotal}
          </td>
        </tr>
      `;
    })
    .join("");

  const trackUrl = `${appUrl}/track-order?orderId=${params.orderId}`;
  const subject = `تأكيد طلبك #${params.orderId} — ALNOOR STORE`;

  const html = wrapBrandedEmailLayout({
    title: subject,
    preheader: `تم استلام طلبك رقم #${params.orderId} بنجاح بقيمة ${currency}${params.total.toFixed(2)}.`,
    bodyHtml: `
      <div style="display:inline-block;background-color:#FAF6F2;border:1px solid #B87333;color:#5C4033;font-size:12px;font-weight:800;padding:5px 14px;border-radius:999px;margin-bottom:14px;">
        طلب رقم #${params.orderId}
      </div>
      <h1 style="margin:0 0 10px 0;font-size:20px;font-weight:800;color:#1C1917;">
        شكراً لطلبك يا ${safeName}!
      </h1>
      <p style="margin:0 0 20px 0;font-size:14px;line-height:1.8;color:#57534E;">
        تم تسجيل طلبك بنجاح لدى <strong>ALNOOR STORE</strong> ويجري الآن مراجعته وتجهيزه للتوصيل.
      </p>

      <!-- Delivery Info -->
      <div style="background-color:#FAF6F2;border:1px solid #EAE4DC;border-radius:12px;padding:14px 16px;margin-bottom:20px;font-size:13px;line-height:1.8;color:#1C1917;">
        <div><strong style="color:#5C4033;">المدينة / المحافظة:</strong> ${safeCity}</div>
        <div><strong style="color:#5C4033;">عنوان التوصيل:</strong> ${safeAddress}</div>
        <div><strong style="color:#5C4033;">طريقة الدفع:</strong> ${paymentLabel}</div>
      </div>

      <!-- Items Table -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #EAE4DC;border-radius:12px;overflow:hidden;border-collapse:separate;margin-bottom:20px;">
        <thead>
          <tr style="background-color:#FAF6F2;">
            <th style="padding:10px 12px;font-size:12px;color:#57534E;text-align:right;border-bottom:1px solid #EAE4DC;">المنتج</th>
            <th style="padding:10px 8px;font-size:12px;color:#57534E;text-align:center;border-bottom:1px solid #EAE4DC;">الكمية</th>
            <th style="padding:10px 12px;font-size:12px;color:#57534E;text-align:left;border-bottom:1px solid #EAE4DC;">الإجمالي</th>
          </tr>
        </thead>
        <tbody>
          ${itemsRowsHtml}
        </tbody>
      </table>

      <!-- Totals -->
      <div style="background-color:#FAF6F2;border:1px solid #EAE4DC;border-radius:12px;padding:16px;font-size:13px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:4px 0;color:#57534E;">المجموع الفرعي</td>
            <td style="padding:4px 0;text-align:left;font-weight:700;color:#1C1917;direction:ltr;">${currency}${params.subtotal.toFixed(2)}</td>
          </tr>
          <tr>
            <td style="padding:4px 0;color:#57534E;">رسوم التوصيل</td>
            <td style="padding:4px 0;text-align:left;font-weight:700;color:#5C4033;direction:ltr;">${params.shippingFee === 0 ? "مجاني" : `${currency}${params.shippingFee.toFixed(2)}`}</td>
          </tr>
          <tr>
            <td style="padding:10px 0 0 0;border-top:1px solid #EAE4DC;font-size:15px;font-weight:800;color:#1C1917;">الإجمالي النهائي</td>
            <td style="padding:10px 0 0 0;border-top:1px solid #EAE4DC;text-align:left;font-size:17px;font-weight:800;color:#5C4033;direction:ltr;">${currency}${params.total.toFixed(2)}</td>
          </tr>
        </table>
      </div>

      <div style="text-align:center;margin-top:24px;">
        <a href="${escapeHtml(trackUrl)}" style="display:inline-block;background-color:#5C4033;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;padding:12px 26px;border-radius:10px;">
          تتبع حالة طلبك
        </a>
      </div>
    `,
  });

  const textItems = params.items
    .map(
      (i) =>
        `- ${i.nameAr} × ${i.quantity} = ${currency}${(i.unitPriceAtOrder * i.quantity).toFixed(2)}`
    )
    .join("\n");

  const text = [
    `مرحباً ${params.customerName}،`,
    `تم استلام طلبك رقم #${params.orderId} بنجاح في ALNOOR STORE.`,
    "",
    `العنوان: ${params.city} - ${params.fullAddress}`,
    `طريقة الدفع: ${params.paymentMethod === "cod" ? "الدفع عند الاستلام (COD)" : params.paymentMethod}`,
    "",
    "المنتجات:",
    textItems,
    "",
    `المجموع الفرعي: ${currency}${params.subtotal.toFixed(2)}`,
    `رسوم التوصيل: ${params.shippingFee === 0 ? "مجاني" : `${currency}${params.shippingFee.toFixed(2)}`}`,
    `الإجمالي النهائي: ${currency}${params.total.toFixed(2)}`,
    "",
    `تتبع طلبك: ${trackUrl}`,
  ].join("\n");

  return sendEmail({
    to: params.to,
    subject,
    html,
    text,
    devMeta: `ORDER CONFIRMATION #${params.orderId} (${currency}${params.total.toFixed(2)})`,
  });
}

export interface AdminContactAlertParams {
  to: string;
  messageId: number;
  fullName: string;
  phone: string | null;
  email: string | null;
  subject: string | null;
  message: string;
}

/**
 * Sends a branded notification email to store administrators when a new
 * contact message is submitted from the storefront.
 */
export async function sendAdminContactNotificationEmail(
  params: AdminContactAlertParams
): Promise<SendEmailResult> {
  const { appUrl } = getEmailConfig();
  const adminMessagesUrl = `${appUrl}/admin/messages`;
  const subject = `رسالة جديدة من زبون (#${params.messageId}) — ALNOOR STORE`;

  const safeName = escapeHtml(params.fullName);
  const safePhone = params.phone ? escapeHtml(params.phone) : "غير محدد";
  const safeEmail = params.email ? escapeHtml(params.email) : "غير محدد";
  const safeSubject = params.subject ? escapeHtml(params.subject) : "استفسار عام";
  const safeMessage = escapeHtml(params.message).replace(/\n/g, "<br />");

  const html = wrapBrandedEmailLayout({
    title: subject,
    preheader: `رسالة جديدة من ${params.fullName}: ${params.message.slice(0, 80)}`,
    bodyHtml: `
      <div style="display:inline-block;background-color:#FAF6F2;border:1px solid #B87333;color:#5C4033;font-size:12px;font-weight:800;padding:5px 14px;border-radius:999px;margin-bottom:14px;">
        رسالة تواصل #${params.messageId}
      </div>
      <h1 style="margin:0 0 10px 0;font-size:20px;font-weight:800;color:#1C1917;">
        وصلت رسالة جديدة من نموذج التواصل
      </h1>
      <div style="background-color:#FAF6F2;border:1px solid #EAE4DC;border-radius:12px;padding:14px 16px;margin-bottom:18px;font-size:13px;line-height:1.9;color:#1C1917;">
        <div><strong style="color:#5C4033;">المرسل:</strong> ${safeName}</div>
        <div><strong style="color:#5C4033;">الهاتف:</strong> <span dir="ltr">${safePhone}</span></div>
        <div><strong style="color:#5C4033;">البريد الإلكتروني:</strong> <span dir="ltr">${safeEmail}</span></div>
        <div><strong style="color:#5C4033;">الموضوع:</strong> ${safeSubject}</div>
      </div>
      <div style="background-color:#FFFFFF;border:1px solid #EAE4DC;border-radius:12px;padding:16px;font-size:14px;line-height:1.85;color:#1C1917;">
        ${safeMessage}
      </div>
      <div style="text-align:center;margin-top:22px;">
        <a href="${escapeHtml(adminMessagesUrl)}" style="display:inline-block;background-color:#5C4033;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;padding:12px 26px;border-radius:10px;">
          عرض الرسائل في لوحة الإدارة
        </a>
      </div>
    `,
  });

  const text = [
    `رسالة تواصل جديدة #${params.messageId} — ALNOOR STORE`,
    `المرسل: ${params.fullName}`,
    `الهاتف: ${params.phone || "غير محدد"}`,
    `البريد الإلكتروني: ${params.email || "غير محدد"}`,
    `الموضوع: ${params.subject || "استفسار عام"}`,
    "",
    params.message,
    "",
    `لوحة الرسائل: ${adminMessagesUrl}`,
  ].join("\n");

  return sendEmail({
    to: params.to,
    subject,
    html,
    text,
    devMeta: `ADMIN CONTACT ALERT #${params.messageId} from ${params.fullName}`,
  });
}
