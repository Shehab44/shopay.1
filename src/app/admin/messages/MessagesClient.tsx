"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Mail,
  MailOpen,
  Phone,
  Clock,
  MessageCircle,
  Search,
  Trash2,
  X,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { normalizeLebaneseCore } from "@/lib/phone";
import Pagination from "@/components/ui/Pagination";

export interface ContactMsg {
  id: number;
  fullName: string;
  phone: string | null;
  email: string | null;
  subject: string | null;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export type MessageFilterTabId = "all" | "unread" | "read";

export default function MessagesClient({
  messages: initialMessages,
  counts: initialCounts,
  activeFilter,
  searchQuery,
  currentPage,
  totalPages,
  totalFiltered,
}: {
  messages: ContactMsg[];
  counts: Record<MessageFilterTabId, number>;
  activeFilter: MessageFilterTabId;
  searchQuery: string;
  currentPage: number;
  totalPages: number;
  totalFiltered: number;
}) {
  const router = useRouter();
  const [messages, setMessages] = useState<ContactMsg[]>(initialMessages);
  const [counts, setCounts] = useState(initialCounts);
  const [prevMessages, setPrevMessages] = useState(initialMessages);
  const [prevCounts, setPrevCounts] = useState(initialCounts);
  const [searchInput, setSearchInput] = useState(searchQuery);
  const [prevSearchQuery, setPrevSearchQuery] = useState(searchQuery);

  const [busyId, setBusyId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  if (initialMessages !== prevMessages) {
    setPrevMessages(initialMessages);
    setMessages(initialMessages);
  }
  if (initialCounts !== prevCounts) {
    setPrevCounts(initialCounts);
    setCounts(initialCounts);
  }
  if (searchQuery !== prevSearchQuery) {
    setPrevSearchQuery(searchQuery);
    setSearchInput(searchQuery);
  }

  const buildMessagesUrl = ({
    filter = activeFilter,
    q = searchQuery,
    page = 1,
  }: {
    filter?: MessageFilterTabId;
    q?: string;
    page?: number | string;
  }) => {
    const params = new URLSearchParams();
    if (filter && filter !== "all") params.set("filter", filter);
    if (q.trim()) params.set("q", q.trim());
    if (Number(page) > 1) params.set("page", String(page));
    const qs = params.toString();
    return qs ? `/admin/messages?${qs}` : "/admin/messages";
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(
      buildMessagesUrl({ filter: activeFilter, q: searchInput, page: 1 })
    );
  };

  const handleClearSearch = () => {
    setSearchInput("");
    router.push(buildMessagesUrl({ filter: activeFilter, q: "", page: 1 }));
  };

  const toggleRead = async (msg: ContactMsg) => {
    setBusyId(msg.id);
    try {
      const res = await fetch(`/api/v1/admin/messages/${msg.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isRead: !msg.isRead }),
      });
      const data: {
        success?: boolean;
        message?: { isRead: boolean };
        error?: string;
      } = await res.json();
      if (!res.ok || !data.success || !data.message) {
        throw new Error(data.error || "فشل تحديث حالة الرسالة");
      }

      const nextIsRead = data.message.isRead;
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, isRead: nextIsRead } : m))
      );
      setCounts((prev) => ({
        ...prev,
        unread: Math.max(0, prev.unread + (nextIsRead ? -1 : 1)),
        read: Math.max(0, prev.read + (nextIsRead ? 1 : -1)),
      }));
      toast.success(
        nextIsRead ? "تم تحديد الرسالة كمقروءة" : "تم تحديد الرسالة كغير مقروءة"
      );
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "حدث خطأ");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (msg: ContactMsg) => {
    setBusyId(msg.id);
    try {
      const res = await fetch(`/api/v1/admin/messages/${msg.id}`, {
        method: "DELETE",
      });
      const data: { success?: boolean; error?: string } = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "تعذّر حذف الرسالة");
      }

      setMessages((prev) => prev.filter((m) => m.id !== msg.id));
      setCounts((prev) => ({
        all: Math.max(0, prev.all - 1),
        unread: msg.isRead ? prev.unread : Math.max(0, prev.unread - 1),
        read: msg.isRead ? Math.max(0, prev.read - 1) : prev.read,
      }));
      setConfirmDeleteId(null);
      toast.success("تم حذف الرسالة بنجاح");
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "تعذّر حذف الرسالة");
    } finally {
      setBusyId(null);
    }
  };

  const getWaHref = (phone: string | null, name: string): string | null => {
    if (!phone) return null;
    const core = normalizeLebaneseCore(phone);
    const digits = core ? `961${core}` : phone.replace(/\D/g, "");
    if (!digits) return null;
    return `https://wa.me/${digits}?text=${encodeURIComponent(
      `مرحباً ${name}، نرد على استفسارك في متجر النور (ALNOOR STORE).`
    )}`;
  };

  const tabs: { id: MessageFilterTabId; label: string; count: number }[] = [
    { id: "all", label: "الكل", count: counts.all },
    { id: "unread", label: "غير مقروءة", count: counts.unread },
    { id: "read", label: "مقروءة", count: counts.read },
  ];

  return (
    <div className="space-y-4">
      {/* Filter Tabs + Filtered Count */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="تصفية الرسائل"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 border border-[#EAE4DC] rounded-md"
        >
          {tabs.map((tab) => {
            const isActive = activeFilter === tab.id;
            return (
              <Link
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                href={buildMessagesUrl({
                  filter: tab.id,
                  q: searchQuery,
                  page: 1,
                })}
                className={`px-3 py-1.5 rounded-[4px] text-xs inline-flex items-center gap-2 transition-colors ${
                  isActive
                    ? "bg-[var(--brand-primary)] text-white font-semibold"
                    : "text-slate-700 hover:bg-white font-medium"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`tabular-nums text-[11px] px-1.5 py-0.5 rounded-[4px] leading-none ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-white text-slate-600 border border-[#EAE4DC]"
                  }`}
                >
                  {tab.count.toLocaleString("en-US")}
                </span>
              </Link>
            );
          })}
        </div>

        <div className="text-xs text-slate-500 tabular-nums">
          المطابق للعرض:{" "}
          <span className="font-bold text-[#1C1917]">
            {totalFiltered.toLocaleString("en-US")}
          </span>
          {totalPages > 1 && (
            <span className="mr-2 text-slate-400">
              (صفحة {currentPage} من {totalPages})
            </span>
          )}
        </div>
      </div>

      {/* Main Messages Card */}
      <div className="bg-white rounded-md border border-[#EAE4DC] overflow-hidden">
        {/* Server-Side Search Bar */}
        <div className="p-3 border-b border-[#EAE4DC] bg-[#FAF7F2]">
          <form
            onSubmit={handleSearchSubmit}
            noValidate
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 max-w-xl"
          >
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="ابحث بالاسم، رقم الهاتف، البريد الإلكتروني، أو الموضوع..."
                className="w-full bg-white border border-[#EAE4DC] text-[#1C1917] pr-9 pl-3 py-1.5 rounded-md text-sm focus:outline-none focus:border-[var(--brand-primary)]"
              />
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="submit"
                className="bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white px-4 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer"
              >
                بحث
              </button>
              {searchQuery && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-[#EAE4DC] bg-white text-xs font-semibold text-slate-600 hover:text-slate-950 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>مسح</span>
                </button>
              )}
            </div>
          </form>
        </div>

        {messages.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            لا توجد رسائل مطابقة في هذا التصنيف حالياً.
          </div>
        ) : (
          <div className="divide-y divide-[#EAE4DC]">
            {messages.map((msg) => {
              const waHref = getWaHref(msg.phone, msg.fullName);
              const isBusy = busyId === msg.id;
              const isConfirmingDelete = confirmDeleteId === msg.id;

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
                        <h3 className="font-bold text-sm text-[#1C1917]">
                          {msg.fullName}
                        </h3>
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
                          <span
                            className="inline-flex items-center gap-1 font-mono tabular-nums"
                            dir="ltr"
                          >
                            <Phone className="w-3 h-3 text-slate-400" />
                            {msg.phone}
                          </span>
                        )}
                        {msg.email && (
                          <a
                            href={`mailto:${msg.email}`}
                            className="hover:text-[var(--brand-primary)] hover:underline"
                            dir="ltr"
                          >
                            {msg.email}
                          </a>
                        )}
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {new Date(msg.createdAt).toLocaleString("ar-LB", {
                            calendar: "gregory",
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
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
                        disabled={isBusy}
                        onClick={() => toggleRead(msg)}
                        className={`px-2.5 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50 ${
                          msg.isRead
                            ? "bg-white border border-[#EAE4DC] text-slate-700 hover:bg-slate-50"
                            : "bg-[var(--brand-primary)] text-white hover:bg-[var(--brand-primary-hover)]"
                        }`}
                      >
                        {msg.isRead ? (
                          <Mail className="w-3.5 h-3.5" />
                        ) : (
                          <MailOpen className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {msg.isRead ? "تحديد كغير مقروءة" : "تحديد كمقروءة"}
                        </span>
                      </button>

                      {isConfirmingDelete ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(msg)}
                            className="px-2.5 py-1.5 rounded-md text-xs font-semibold bg-red-600 hover:bg-red-700 text-white inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            {isBusy && (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            )}
                            <span>تأكيد الحذف</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1.5 rounded-md text-xs font-semibold bg-white border border-[#EAE4DC] text-slate-600 hover:bg-slate-50 cursor-pointer"
                          >
                            إلغاء
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(msg.id)}
                          title="حذف الرسالة"
                          className="px-2.5 py-1.5 rounded-md text-xs font-semibold bg-white border border-red-200 text-red-600 hover:bg-red-600 hover:text-white inline-flex items-center gap-1 cursor-pointer transition-colors disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>حذف</span>
                        </button>
                      )}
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

        {totalPages > 1 && (
          <div className="px-4 py-4 border-t border-[#EAE4DC] bg-[#FAF7F2]/60">
            <Pagination
              totalPages={totalPages}
              currentPage={currentPage}
              createPageURL={(pageNumber) =>
                buildMessagesUrl({
                  filter: activeFilter,
                  q: searchQuery,
                  page: pageNumber,
                })
              }
            />
          </div>
        )}
      </div>
    </div>
  );
}
