"use client";

import { useState } from "react";
import {
  MapPin,
  Plus,
  Pencil,
  Trash2,
  Star,
  Loader2,
  X,
  Check,
} from "lucide-react";
import { toast } from "sonner";

export interface SavedAddressItem {
  id: number;
  label: string | null;
  city: string | null;
  area: string | null;
  fullAddress: string | null;
  isDefault: boolean;
}

interface AddressFormState {
  label: string;
  city: string;
  area: string;
  fullAddress: string;
  isDefault: boolean;
}

const EMPTY_FORM: AddressFormState = {
  label: "",
  city: "",
  area: "",
  fullAddress: "",
  isDefault: false,
};

export default function AddressesClient({
  initialAddresses,
}: {
  initialAddresses: SavedAddressItem[];
}) {
  const [addresses, setAddresses] =
    useState<SavedAddressItem[]>(initialAddresses);
  const [showForm, setShowForm] = useState(initialAddresses.length === 0);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<AddressFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const openCreateForm = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, isDefault: addresses.length === 0 });
    setShowForm(true);
  };

  const openEditForm = (addr: SavedAddressItem) => {
    setEditingId(addr.id);
    setForm({
      label: addr.label || "",
      city: addr.city || "",
      area: addr.area || "",
      fullAddress: addr.fullAddress || "",
      isDefault: addr.isDefault,
    });
    setShowForm(true);
  };

  const sortAddresses = (list: SavedAddressItem[]) =>
    [...list].sort(
      (a, b) => Number(b.isDefault) - Number(a.isDefault) || b.id - a.id
    );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.city.trim() || !form.fullAddress.trim()) {
      toast.error("يرجى إدخال المدينة والعنوان التفصيلي");
      return;
    }

    setSaving(true);
    try {
      const url = editingId
        ? `/api/v1/account/addresses/${editingId}`
        : "/api/v1/account/addresses";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: form.label.trim() || null,
          city: form.city.trim(),
          area: form.area.trim() || null,
          fullAddress: form.fullAddress.trim(),
          isDefault: form.isDefault,
        }),
      });

      const data: {
        success?: boolean;
        address?: SavedAddressItem;
        error?: string;
      } = await res.json();

      if (!res.ok || !data.address) {
        throw new Error(data.error || "تعذّر حفظ العنوان");
      }

      const savedAddr = data.address;
      setAddresses((prev) => {
        const cleared = savedAddr.isDefault
          ? prev.map((item) => ({ ...item, isDefault: false }))
          : prev;
        const nextList = editingId
          ? cleared.map((item) => (item.id === savedAddr.id ? savedAddr : item))
          : [...cleared, savedAddr];
        return sortAddresses(nextList);
      });

      toast.success(
        editingId ? "تم تحديث العنوان بنجاح" : "تم إضافة العنوان الجديد بنجاح"
      );
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "حدث خطأ غير متوقع");
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefault = async (addressId: number) => {
    setBusyId(addressId);
    try {
      const res = await fetch(`/api/v1/account/addresses/${addressId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isDefault: true }),
      });

      const data: {
        success?: boolean;
        address?: SavedAddressItem;
        error?: string;
      } = await res.json();

      if (!res.ok || !data.address) {
        throw new Error(data.error || "تعذّر تعيين العنوان الافتراضي");
      }

      setAddresses((prev) =>
        sortAddresses(
          prev.map((item) => ({
            ...item,
            isDefault: item.id === addressId,
          }))
        )
      );
      toast.success("تم تعيين العنوان كعنوان توصيل افتراضي");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "حدث خطأ");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (addressId: number) => {
    setBusyId(addressId);
    try {
      const res = await fetch(`/api/v1/account/addresses/${addressId}`, {
        method: "DELETE",
      });

      const data: { success?: boolean; error?: string } = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "تعذّر حذف العنوان");
      }

      setAddresses((prev) => {
        const remaining = prev.filter((item) => item.id !== addressId);
        if (remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
          remaining[0] = { ...remaining[0], isDefault: true };
        }
        return sortAddresses(remaining);
      });
      setConfirmDeleteId(null);
      toast.success("تم حذف العنوان بنجاح");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "حدث خطأ");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-white border border-stone-200/80 shadow-[0_2px_12px_rgba(28,25,23,0.03)] overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#1C1917]">
              العناوين المحفوظة
            </h2>
            <p className="text-xs sm:text-sm text-[#57534E] mt-0.5">
              يُملأ عنوانك الافتراضي تلقائياً في صفحة إتمام الشراء لتسريع طلباتك.
            </p>
          </div>

          <button
            type="button"
            onClick={() => (showForm ? setShowForm(false) : openCreateForm())}
            className="alnoor-btn-primary px-4 py-2.5 text-xs sm:text-sm self-start sm:self-auto"
          >
            {showForm ? (
              <>
                <X className="w-4 h-4" />
                <span>إغلاق النموذج</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                <span>إضافة عنوان جديد</span>
              </>
            )}
          </button>
        </div>

        {/* Create / Edit Address Form */}
        {showForm && (
          <form
            onSubmit={handleSave}
            noValidate
            className="p-5 sm:p-6 bg-[#FAF6F2] border-b border-stone-200/80 space-y-4"
          >
            <div className="text-sm font-extrabold text-[#1C1917]">
              {editingId ? "تعديل العنوان" : "إضافة عنوان توصيل جديد"}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#1C1917] mb-1.5">
                  تسمية العنوان (اختياري)
                </label>
                <input
                  type="text"
                  value={form.label}
                  onChange={(e) => setForm({ ...form, label: e.target.value })}
                  placeholder="مثال: المنزل، المحل، المستودع"
                  className="alnoor-input"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1C1917] mb-1.5">
                  المدينة / المحافظة <span className="text-[#B87333]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="البقاع / عنجر / بيروت"
                  className="alnoor-input"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1C1917] mb-1.5">
                  المنطقة / البلدة (اختياري)
                </label>
                <input
                  type="text"
                  value={form.area}
                  onChange={(e) => setForm({ ...form, area: e.target.value })}
                  placeholder="مثال: الطريق العام / الحمرا"
                  className="alnoor-input"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1C1917] mb-1.5">
                العنوان بالتفصيل <span className="text-[#B87333]">*</span>
              </label>
              <input
                type="text"
                required
                value={form.fullAddress}
                onChange={(e) =>
                  setForm({ ...form, fullAddress: e.target.value })
                }
                placeholder="الشارع، البناية، الطابق، وأقرب نقطة دالة..."
                className="alnoor-input"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
              <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#1C1917] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isDefault}
                  onChange={(e) =>
                    setForm({ ...form, isDefault: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#5C4033] rounded"
                />
                <span>تعيين كعنوان توصيل افتراضي</span>
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingId(null);
                  }}
                  className="alnoor-btn-secondary px-4 py-2 text-xs sm:text-sm"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="alnoor-btn-primary px-5 py-2 text-xs sm:text-sm"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  <span>{editingId ? "حفظ التعديلات" : "حفظ العنوان"}</span>
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Saved Addresses List */}
        <div className="p-5 sm:p-6">
          {addresses.length === 0 ? (
            <div className="py-12 text-center text-[#57534E]">
              <div className="w-14 h-14 rounded-2xl bg-[#FAF6F2] border border-stone-200/80 flex items-center justify-center mx-auto mb-3 text-[#B87333]">
                <MapPin className="w-7 h-7" />
              </div>
              <p className="font-bold text-[#1C1917] mb-1">
                لا توجد عناوين محفوظة بعد
              </p>
              <p className="text-xs sm:text-sm">
                أضف عنوانك الآن لتسريع إتمام الطلبات القادمة.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {addresses.map((addr) => {
                const isBusy = busyId === addr.id;
                const isConfirmingDelete = confirmDeleteId === addr.id;

                return (
                  <div
                    key={addr.id}
                    className={`rounded-2xl border p-4 sm:p-5 flex flex-col gap-3 transition-colors ${
                      addr.isDefault
                        ? "bg-[#FAF6F2] border-[#B87333]/60"
                        : "bg-white border-stone-200/80"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <MapPin className="w-4 h-4 text-[#B87333] shrink-0" />
                        <span className="font-extrabold text-sm text-[#1C1917]">
                          {addr.label || addr.city || "عنوان التوصيل"}
                        </span>
                        {addr.isDefault && (
                          <span className="inline-flex items-center gap-1 bg-[#5C4033] text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                            <Star className="w-3 h-3 fill-[#E5B887] text-[#E5B887]" />
                            <span>افتراضي</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-xs sm:text-sm text-[#57534E] leading-relaxed space-y-1">
                      <div className="font-bold text-[#1C1917]">
                        {[addr.city, addr.area].filter(Boolean).join(" — ")}
                      </div>
                      <div>{addr.fullAddress}</div>
                    </div>

                    <div className="mt-auto pt-3 border-t border-stone-200/70 flex flex-wrap items-center gap-2">
                      {!addr.isDefault && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleSetDefault(addr.id)}
                          className="text-xs font-bold px-3 py-1.5 rounded-lg bg-white border border-stone-200 hover:border-[#B87333] text-[#5C4033] transition-colors cursor-pointer disabled:opacity-50"
                        >
                          تعيين كافتراضي
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => openEditForm(addr)}
                        className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-lg bg-white border border-stone-200 hover:border-[#5C4033] text-[#1C1917] transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>تعديل</span>
                      </button>

                      {isConfirmingDelete ? (
                        <div className="flex items-center gap-1.5 mr-auto">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(addr.id)}
                            className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700 cursor-pointer disabled:opacity-50"
                          >
                            {isBusy ? "..." : "تأكيد الحذف"}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 text-[#57534E] cursor-pointer"
                          >
                            تراجع
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(addr.id)}
                          className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-lg bg-white border border-red-200 text-red-600 hover:bg-red-50 transition-colors cursor-pointer mr-auto disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>حذف</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
