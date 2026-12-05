"use client";

import { useState } from "react";
import { Mail, MailOpen, Phone, Clock, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { normalizeLebaneseCore } from "@/lib/phone";

interface ContactMsg {
  id: number;
  fullName: string;
  phone: string | null;
  email: string | null;
  subject: string | null;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export default function MessagesClient({ initialMessages }: { initialMessages: ContactMsg[] }) {
  const [messages, setMessages] = useState<ContactMsg[]>(initialMessages);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [busyId, setBusyId] = useState<number | null>(null);

  const unreadCount = messages.filter((m) => !m.isRead).length;
  const visibleMessages = filter === "unread" ? messages.filter((m) => !m.isRead) : messages;

  const toggleRead = async (msg: ContactMsg) => {
    setBusyId(msg.id);
    try {
      const res = await fetch(`/api/v1/admin/messages/${msg.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isRead: !msg.isRead }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "فشل تحديث حالة الرسالة");
      }

      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, isRead: data.message.isRead } : m))
      );
      toast.success(data.message.isRead ? "تم تحديد الرسالة كمقروءة" : "تم تحديد الرسالة كغير مقروءة");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "حدث خطأ");
    } finally {
      setBusyId(null);
    }
  };

  const getWaHref = (phone: string | null, name: string): string | null => {
    if (!phone) return null;
    const core = normalizeLebaneseCore(phone);
    const digits = core ? `961${core}` : phone.replace(/\D/g, "");
    if (!digits) return null;
    return `https://wa.me/${digits}?text=${encodeURIComponent(`مرحباً ${name}، نرد على استفسارك في متجر شركة النور (SHOPAY).`)}`;
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-shopay-black">رسائل الزبائن</h2>
        <p className="text-xs text-gray-500 mt-0.5">
          الاستفسارات الواردة من صفحة &quot;اتصل بنا&quot; في المتجر.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200/80 shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden">
        {/* Clean Tabs */}
        <div className="px-4 pt-3 border-b border-gray-200/80 flex items-center gap-1">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`relative px-3.5 py-2.5 text-sm inline-flex items-center gap-2 cursor-pointer transition-colors ${
              filter === "all"
                ? "text-shopay-purple font-bold"
                : "text-gray-600 hover:text-gray-900 font-medium"
            }`}
          >
            <span>الكل</span>
            <span
              className={`text-[11px] px-2 py-0.5 rounded-full font-bold ${
                filter === "all" ? "bg-shopay-purple/10 text-shopay-purple" : "bg-gray-100 text-gray-600"
              }`}
            >
              {messages.length}
            </span>
            {filter === "all" && (
              <span className="absolute bottom-0 right-2 left-2 h-0.5 bg-shopay-purple rounded-full" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setFilter("unread")}
            className={`relative px-3.5 py-2.5 text-sm inline-flex items-center gap-2 cursor-pointer transition-colors ${
              filter === "unread"
                ? "text-shopay-purple font-bold"
                : "text-gray-600 hover:text-gray-900 font-medium"
            }`}
          >
            <span>غير مقروءة</span>
            <span
              className={`text-[11px] px-2 py-0.5 rounded-full font-bold ${
                filter === "unread"
                  ? "bg-shopay-purple/10 text-shopay-purple"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              {unreadCount}
            </span>
            {filter === "unread" && (
              <span className="absolute bottom-0 right-2 left-2 h-0.5 bg-shopay-purple rounded-full" />
            )}
          </button>
        </div>

        {visibleMessages.length === 0 ? (
          <div className="py-14 text-center text-sm text-gray-500">
            لا توجد رسائل في هذا التصنيف حالياً.
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {visibleMessages.map((msg) => {
              const waHref = getWaHref(msg.phone, msg.fullName);
              return (
                <div
                  key={msg.id}
                  className={`p-5 transition-colors ${
                    msg.isRead ? "bg-white" : "bg-shopay-purple/[0.025]"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-sm text-shopay-black">{msg.fullName}</h3>
                        {!msg.isRead && (
                          <span className="bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold px-2 py-0.5 rounded-full">
                            جديدة
                          </span>
                        )}
                      </div>
                      {msg.subject && (
                        <div className="text-xs font-semibold text-shopay-purple mt-1">
                          {msg.subject}
                        </div>
                      )}
                      <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 mt-1.5">
                        {msg.phone && (
                          <span className="inline-flex items-center gap-1 font-mono" dir="ltr">
                            <Phone className="w-3.5 h-3.5 text-gray-400" />
                            {msg.phone}
                          </span>
                        )}
                        {msg.email && <span>{msg.email}</span>}
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-gray-400" />
                          {new Date(msg.createdAt).toLocaleString("ar-LB")}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      {waHref && (
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-600 hover:text-white inline-flex items-center gap-1.5 transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>واتساب</span>
                        </a>
                      )}
                      <button
                        type="button"
                        disabled={busyId === msg.id}
                        onClick={() => toggleRead(msg)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50 ${
                          msg.isRead
                            ? "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
                            : "bg-shopay-purple text-white hover:bg-shopay-black"
                        }`}
                      >
                        {msg.isRead ? <Mail className="w-3.5 h-3.5" /> : <MailOpen className="w-3.5 h-3.5" />}
                        <span>{msg.isRead ? "تحديد كغير مقروءة" : "تحديد كمقروءة"}</span>
                      </button>
                    </div>
                  </div>

                  <div className="bg-gray-50 border border-gray-100 rounded-lg p-3.5 text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                    {msg.message}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
