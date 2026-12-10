"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/db";
import { checkRateLimit, contactMessageCache } from "@/lib/rateLimit";
import { sendAdminContactNotificationEmail } from "@/lib/email";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_NAME_LENGTH = 100;
const MAX_EMAIL_LENGTH = 150;
const MAX_PHONE_LENGTH = 30;
const MAX_SUBJECT_LENGTH = 150;
const MAX_MESSAGE_LENGTH = 2000;
const CONTACT_RATE_LIMIT_MAX = 5;

function isValidContactPhone(raw: string): boolean {
  const ascii = raw.replace(/[٠-٩]/g, (d) =>
    String("٠١٢٣٤٥٦٧٨٩".indexOf(d))
  );
  if (!/^[+\d\s().-]+$/.test(ascii)) return false;
  const digits = ascii.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 16;
}

export async function submitContactForm(data: {
  fullName: string;
  phone?: string;
  email?: string;
  subject?: string;
  orderNumber?: string;
  message: string;
  website?: string;
}) {
  // 1. Honeypot Anti-Spam Trap: silently return fake success without DB write or email
  if (typeof data.website === "string" && data.website.trim().length > 0) {
    return {
      success: true,
      message:
        "تم استلام رسالتك بنجاح وحفظها لدى فريق خدمة العملاء. سنرد عليك في أقرب وقت ممكن.",
    };
  }

  // 2. Per-IP Rate Limit (Max 5 messages per 15 minutes)
  const hdrs = await headers();
  const rawFwd =
    hdrs.get("x-forwarded-for") || hdrs.get("x-real-ip") || "unknown-ip";
  const ip = rawFwd.split(",")[0].trim() || "unknown-ip";
  const rate = checkRateLimit(
    contactMessageCache,
    `contact_ip_${ip}`,
    CONTACT_RATE_LIMIT_MAX
  );

  if (!rate.success) {
    return {
      success: false,
      error:
        "تم إرسال عدد كبير من الرسائل خلال فترة قصيرة. يرجى الانتظار 15 دقيقة قبل المحاولة مجدداً.",
    };
  }

  // 3. Strict Server-Side Validation & Length Bounds
  const fullName =
    typeof data.fullName === "string" ? data.fullName.trim() : "";
  const phone =
    typeof data.phone === "string" && data.phone.trim()
      ? data.phone.trim()
      : null;
  const email =
    typeof data.email === "string" && data.email.trim()
      ? data.email.trim().toLowerCase()
      : null;
  const rawSubject =
    typeof data.subject === "string" && data.subject.trim()
      ? data.subject.trim()
      : typeof data.orderNumber === "string" && data.orderNumber.trim()
      ? `استفسار حول الطلب #${data.orderNumber.trim()}`
      : null;
  const message = typeof data.message === "string" ? data.message.trim() : "";

  if (!fullName || fullName.length < 2) {
    return { success: false, error: "الاسم الكامل مطلوب (حرفان على الأقل)" };
  }
  if (fullName.length > MAX_NAME_LENGTH) {
    return {
      success: false,
      error: `الاسم الكامل يجب ألا يتجاوز ${MAX_NAME_LENGTH} حرفاً`,
    };
  }

  if (!phone && !email) {
    return {
      success: false,
      error: "يرجى إدخال رقم الهاتف أو البريد الإلكتروني للتواصل معك",
    };
  }

  if (phone) {
    if (phone.length > MAX_PHONE_LENGTH || !isValidContactPhone(phone)) {
      return {
        success: false,
        error: "صيغة رقم الهاتف غير صحيحة، يرجى إدخال رقم هاتف صالح",
      };
    }
  }

  if (email) {
    if (email.length > MAX_EMAIL_LENGTH || !EMAIL_REGEX.test(email)) {
      return {
        success: false,
        error: "صيغة البريد الإلكتروني غير صحيحة",
      };
    }
  }

  if (rawSubject && rawSubject.length > MAX_SUBJECT_LENGTH) {
    return {
      success: false,
      error: `الموضوع يجب ألا يتجاوز ${MAX_SUBJECT_LENGTH} حرفاً`,
    };
  }

  if (!message || message.length < 5) {
    return {
      success: false,
      error: "نص الرسالة مطلوب (5 أحرف على الأقل)",
    };
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return {
      success: false,
      error: `نص الرسالة يجب ألا يتجاوز ${MAX_MESSAGE_LENGTH} حرفاً`,
    };
  }

  // 4. Persist to DB & revalidate admin views
  const created = await prisma.contactMessage.create({
    data: {
      fullName,
      phone,
      email,
      subject: rawSubject,
      message,
      isRead: false,
    },
    select: { id: true },
  });

  revalidatePath("/admin/messages");
  revalidatePath("/admin");

  // 5. Non-blocking Admin Email Notification (never fails customer submission)
  try {
    let adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL?.trim() || "";
    if (!adminEmail) {
      const adminUser = await prisma.user.findFirst({
        where: {
          role: { in: ["ADMIN", "admin"] },
          isActive: true,
          email: { not: null },
        },
        select: { email: true },
        orderBy: { id: "asc" },
      });
      adminEmail = adminUser?.email?.trim() || "";
    }

    if (adminEmail && EMAIL_REGEX.test(adminEmail)) {
      await sendAdminContactNotificationEmail({
        to: adminEmail,
        messageId: created.id,
        fullName,
        phone,
        email,
        subject: rawSubject,
        message,
      });
    }
  } catch (emailErr: unknown) {
    console.error(
      `[Contact Message #${created.id} Admin Alert Error]`,
      emailErr instanceof Error ? emailErr.message : String(emailErr)
    );
  }

  return {
    success: true,
    message:
      "تم استلام رسالتك بنجاح وحفظها لدى فريق خدمة العملاء. سنرد عليك في أقرب وقت ممكن.",
  };
}
