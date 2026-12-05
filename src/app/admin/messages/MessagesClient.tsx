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
      if (!res.ok || !data.success) throw new Error(data.error || "فشل تحديث حالة الرسالة");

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
    return `https://wa.me/${digits}?text=${encodeURIComponent(`مرحباً ${name}، نرد على استفسارك في متجر النور (ALNOOR STORE).`)}`;
  };

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        className="inline-flex items-center gap-1 p-1 bg-slate-100 border border-[#EAE4DC] rounded-md"
      >
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={`px-3 py-1.5 rounded-[4px] text-xs inline-flex items-center gap-2 cursor-pointer transition-colors ${
            filter === "all"
              ? "bg-[var(--brand-primary)] text-white font-semibold"
              : "text-slate-700 hover:bg-white font-medium"
          }`}
        >
          <span>الكل</span>
          <span
            className={`tabular-nums text-[11px] px-1.5 py-0.5 rounded-[4px] leading-none ${
              filter === "all"
                ? "bg-white/20 text-white"
                : "bg-white text-slate-600 border border-[#EAE4DC]"
            }`}
          >
            {messages.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setFilter("unread")}
          className={`px-3 py-1.5 rounded-[4px] text-xs inline-flex items-center gap-2 cursor-pointer transition-colors ${
            filter === "unread"
              ? "bg-[var(--brand-primary)] text-white font-semibold"
              : "text-slate-700 hover:bg-white font-medium"
          }`}
        >
          <span>غير مقروءة</span>
          <span
            className={`tabular-nums text-[11px] px-1.5 py-0.5 rounded-[4px] leading-none ${
              filter === "unread"
                ? "bg-white/20 text-white"
                : "bg-white text-slate-600 border border-[#EAE4DC]"
            }`}
          >
            {unreadCount}
          </span>
        </button>
      </div>

      <div className="bg-white rounded-md border border-[#EAE4DC] overflow-hidden">
        {visibleMessages.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            لا توجد رسائل في هذا التصنيف حالياً.
          </div>
        ) : (
          <div className="divide-y divide-[#EAE4DC]">
            {visibleMessages.map((msg) => {
              const waHref = getWaHref(msg.phone, msg.fullName);
              return (
                <div
                  key={msg.id}
                  className={`p-4 transition-colors ${
                    msg.isRead ? "bg-white" : "bg-[#FAF7F2]"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-2.5">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-sm text-[#1C1917]">{msg.fullName}</h3>
                        {!msg.isRead && (
                          <span className="bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold px-1.5 py-0.5 rounded-[4px]">
                            جديدة
                          </span>
                        )}
                      </div>
                      {msg.subject && (
                        <div className="text-xs font-semibold text-[var(--brand-primary)] mt-0.5">
                          {msg.subject}
                        </div>
                      )}
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                        {msg.phone && (
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums" dir="ltr">
                            <Phone className="w-3 h-3 text-slate-400" />
                            {msg.phone}
                          </span>
                        )}
                        {msg.email && <span>{msg.email}</span>}
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {new Date(msg.createdAt).toLocaleString("ar-LB")}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                      {waHref && (
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded-md text-xs font-semibold bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-600 hover:text-white inline-flex items-center gap-1.5 transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>واتساب</span>
                        </a>
                      )}
                      <button
                        type="button"
                        disabled={busyId === msg.id}
                        onClick={() => toggleRead(msg)}
                        className={`px-2.5 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50 ${
                          msg.isRead
                            ? "bg-white border border-[#EAE4DC] text-slate-700 hover:bg-slate-50"
                            : "bg-[var(--brand-primary)] text-white hover:bg-[var(--brand-primary-hover)]"
                        }`}
                      >
                        {msg.isRead ? <Mail className="w-3.5 h-3.5" /> : <MailOpen className="w-3.5 h-3.5" />}
                        <span>{msg.isRead ? "تحديد كغير مقروءة" : "تحديد كمقروءة"}</span>
                      </button>
                    </div>
                  </div>

                  <div className="bg-[#FAF7F2] border border-[#EAE4DC] rounded-md p-3 text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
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
