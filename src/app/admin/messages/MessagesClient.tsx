"use client";

import { useState } from "react";
import { Mail, MailOpen, Phone, Clock } from "lucide-react";
import { toast } from "sonner";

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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-shopay-black flex items-center gap-2">
            <Mail className="w-6 h-6 text-shopay-purple" />
            <span>رسائل الزبائن</span>
          </h2>
          <p className="text-sm text-shopay-black/60 mt-1">
            جميع الرسائل الواردة من صفحة &quot;اتصل بنا&quot; محفوظة هنا للمتابعة.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`px-4 py-2 rounded-xl text-sm font-bold border transition-colors cursor-pointer ${
              filter === "all"
                ? "bg-shopay-purple text-shopay-white border-shopay-purple"
                : "bg-shopay-white text-shopay-black border-shopay-gray-light"
            }`}
          >
            الكل ({messages.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter("unread")}
            className={`px-4 py-2 rounded-xl text-sm font-bold border transition-colors cursor-pointer flex items-center gap-2 ${
              filter === "unread"
                ? "bg-amber-400 text-shopay-black border-amber-400"
                : "bg-shopay-white text-shopay-black border-shopay-gray-light"
            }`}
          >
            <span>غير مقروءة</span>
            <span className="px-2 py-0.5 rounded-full text-xs bg-shopay-black text-shopay-white">
              {unreadCount}
            </span>
          </button>
        </div>
      </div>

      {visibleMessages.length === 0 ? (
        <div className="bg-shopay-white rounded-2xl border border-shopay-gray-light p-12 text-center text-shopay-black/50">
          لا توجد رسائل في هذا التصنيف حالياً.
        </div>
      ) : (
        <div className="space-y-4">
          {visibleMessages.map((msg) => (
            <div
              key={msg.id}
              className={`bg-shopay-white rounded-2xl border p-6 shadow-sm transition-colors ${
                msg.isRead ? "border-shopay-gray-light" : "border-shopay-purple/50 bg-shopay-purple/[0.02]"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-4">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-lg text-shopay-black">{msg.fullName}</h3>
                    {!msg.isRead && (
                      <span className="bg-amber-400 text-shopay-black text-xs font-extrabold px-2.5 py-0.5 rounded-full">
                        جديدة
                      </span>
                    )}
                  </div>
                  {msg.subject && (
                    <div className="text-sm font-semibold text-shopay-purple mt-1">
                      الموضوع: {msg.subject}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-4 text-xs text-shopay-black/60 mt-2">
                    {msg.phone && (
                      <span className="inline-flex items-center gap-1" dir="ltr">
                        <Phone className="w-3.5 h-3.5 text-shopay-purple" />
                        {msg.phone}
                      </span>
                    )}
                    {msg.email && <span>{msg.email}</span>}
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {new Date(msg.createdAt).toLocaleString("ar-LB")}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={busyId === msg.id}
                  onClick={() => toggleRead(msg)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors disabled:opacity-50 ${
                    msg.isRead
                      ? "bg-shopay-gray-light text-shopay-black hover:bg-shopay-black/10"
                      : "bg-shopay-purple text-shopay-white hover:bg-shopay-black"
                  }`}
                >
                  {msg.isRead ? <Mail className="w-4 h-4" /> : <MailOpen className="w-4 h-4" />}
                  <span>{msg.isRead ? "تحديد كغير مقروءة" : "تحديد كمقروءة"}</span>
                </button>
              </div>

              <div className="bg-shopay-gray-light/50 rounded-xl p-4 text-sm text-shopay-black/80 whitespace-pre-wrap leading-relaxed">
                {msg.message}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
