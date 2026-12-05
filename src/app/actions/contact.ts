"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/lib/db";

export async function submitContactForm(data: {
  fullName: string;
  phone?: string;
  email?: string;
  subject?: string;
  orderNumber?: string;
  message: string;
}) {
  const fullName = typeof data.fullName === "string" ? data.fullName.trim() : "";
  const phone = typeof data.phone === "string" && data.phone.trim() ? data.phone.trim() : null;
  const email = typeof data.email === "string" && data.email.trim() ? data.email.trim() : null;
  const rawSubject = typeof data.subject === "string" && data.subject.trim()
    ? data.subject.trim()
    : typeof data.orderNumber === "string" && data.orderNumber.trim()
    ? `استفسار حول الطلب #${data.orderNumber.trim()}`
    : null;
  const message = typeof data.message === "string" ? data.message.trim() : "";

  if (!fullName) {
    return { success: false, error: "الاسم الكامل مطلوب" };
  }

  if (!phone && !email) {
    return { success: false, error: "يرجى إدخال رقم الهاتف أو البريد الإلكتروني للتواصل معك" };
  }

  if (!message) {
    return { success: false, error: "نص الرسالة مطلوب" };
  }

  await prisma.contactMessage.create({
    data: {
      fullName,
      phone,
      email,
      subject: rawSubject,
      message,
      isRead: false,
    },
  });

  revalidatePath("/admin/messages");

  return {
    success: true,
    message: "تم استلام رسالتك بنجاح وحفظها لدى فريق خدمة العملاء. سنرد عليك في أقرب وقت ممكن.",
  };
}
