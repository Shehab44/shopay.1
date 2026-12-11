'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Loader2,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';

export interface AdminSocialPostItem {
  id: number;
  imageUrl: string;
  postUrl: string | null;
  handle: string;
  caption: string | null;
  isActive: boolean;
  displayOrder: number;
  createdAt: string;
}

interface SocialFormState {
  imageUrl: string;
  postUrl: string;
  handle: string;
  caption: string;
  displayOrder: string;
  isActive: boolean;
}

function sortPosts(list: AdminSocialPostItem[]): AdminSocialPostItem[] {
  return [...list].sort((a, b) => {
    if (a.displayOrder !== b.displayOrder) {
      return a.displayOrder - b.displayOrder;
    }
    return b.id - a.id;
  });
}

function createEmptyForm(nextOrder: number): SocialFormState {
  return {
    imageUrl: '',
    postUrl: '',
    handle: '@alnoor.lb',
    caption: '',
    displayOrder: String(nextOrder),
    isActive: true,
  };
}

export default function SocialClient({
  initialPosts,
}: {
  initialPosts: AdminSocialPostItem[];
}) {
  const [posts, setPosts] = useState<AdminSocialPostItem[]>(() =>
    sortPosts(initialPosts)
  );
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<SocialFormState>(() =>
    createEmptyForm(initialPosts.length)
  );
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminSocialPostItem | null>(null);

  const openCreate = () => {
    setEditingId(null);
    const maxOrder = posts.reduce((max, p) => Math.max(max, p.displayOrder), -1);
    setForm(createEmptyForm(maxOrder + 1));
    setShowCreateForm(true);
  };

  const openEdit = (post: AdminSocialPostItem) => {
    setShowCreateForm(false);
    setEditingId(post.id);
    setForm({
      imageUrl: post.imageUrl,
      postUrl: post.postUrl || '',
      handle: post.handle || '@alnoor.lb',
      caption: post.caption || '',
      displayOrder: String(post.displayOrder),
      isActive: post.isActive,
    });
  };

  const closeForm = () => {
    setShowCreateForm(false);
    setEditingId(null);
  };

  const handleUploadImage = async (file: File) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('preset', 'social');

      const res = await fetch('/api/v1/upload', {
        method: 'POST',
        body: formData,
      });
      const data: { url?: string; error?: string } = await res
        .json()
        .catch(() => ({}));
      if (!res.ok || !data.url) {
        throw new Error(data.error || 'فشل رفع الصورة');
      }

      setForm((prev) => ({ ...prev, imageUrl: data.url! }));
      toast.success('تم رفع صورة المنشور وتحسينها إلى WebP');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'فشل رفع الصورة');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.imageUrl.trim()) {
      toast.error('يرجى رفع صورة المنشور أولاً');
      return;
    }

    const postUrlTrimmed = form.postUrl.trim();
    if (postUrlTrimmed && !/^https?:\/\//i.test(postUrlTrimmed)) {
      toast.error('رابط المنشور يجب أن يبدأ بـ http:// أو https://');
      return;
    }

    const payload = {
      imageUrl: form.imageUrl.trim(),
      postUrl: postUrlTrimmed || null,
      handle: form.handle.trim() || '@alnoor.lb',
      caption: form.caption.trim() || null,
      displayOrder: parseInt(form.displayOrder || '0', 10) || 0,
      isActive: form.isActive,
    };

    setSaving(true);
    try {
      if (editingId !== null) {
        const res = await fetch(`/api/v1/admin/social/${editingId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data: { post?: AdminSocialPostItem; error?: string } = await res
          .json()
          .catch(() => ({}));
        if (!res.ok || !data.post) {
          throw new Error(data.error || 'تعذّر تحديث المنشور');
        }
        setPosts((prev) =>
          sortPosts(prev.map((p) => (p.id === editingId ? data.post! : p)))
        );
        toast.success('تم تحديث المنشور بنجاح');
        closeForm();
      } else {
        const res = await fetch('/api/v1/admin/social', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data: { post?: AdminSocialPostItem; error?: string } = await res
          .json()
          .catch(() => ({}));
        if (!res.ok || !data.post) {
          throw new Error(data.error || 'تعذّر إضافة المنشور');
        }
        setPosts((prev) => sortPosts([...prev, data.post!]));
        toast.success('تمت إضافة المنشور إلى المعرض');
        closeForm();
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'حدث خطأ غير متوقع');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (post: AdminSocialPostItem) => {
    setBusyId(post.id);
    try {
      const res = await fetch(`/api/v1/admin/social/${post.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !post.isActive }),
      });
      const data: { post?: AdminSocialPostItem; error?: string } = await res
        .json()
        .catch(() => ({}));
      if (!res.ok || !data.post) {
        throw new Error(data.error || 'فشل تحديث الحالة');
      }
      setPosts((prev) =>
        sortPosts(prev.map((p) => (p.id === post.id ? data.post! : p)))
      );
      toast.success(data.post.isActive ? 'تم تفعيل المنشور' : 'تم إخفاء المنشور');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'فشل تحديث الحالة');
    } finally {
      setBusyId(null);
    }
  };

  const handleAdjustOrder = async (post: AdminSocialPostItem, delta: number) => {
    setBusyId(post.id);
    const nextOrder = Math.max(0, post.displayOrder + delta);
    try {
      const res = await fetch(`/api/v1/admin/social/${post.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayOrder: nextOrder }),
      });
      const data: { post?: AdminSocialPostItem; error?: string } = await res
        .json()
        .catch(() => ({}));
      if (!res.ok || !data.post) {
        throw new Error(data.error || 'فشل تعديل الترتيب');
      }
      setPosts((prev) =>
        sortPosts(prev.map((p) => (p.id === post.id ? data.post! : p)))
      );
      toast.success(`تم تحديث الترتيب إلى ${nextOrder}`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'فشل تعديل الترتيب');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      const res = await fetch(`/api/v1/admin/social/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      const data: { error?: string } = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'تعذّر حذف المنشور');

      setPosts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      if (editingId === deleteTarget.id) closeForm();
      setDeleteTarget(null);
      toast.success('تم حذف المنشور وصورته بنجاح');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'تعذّر حذف المنشور');
    } finally {
      setBusyId(null);
    }
  };

  const isFormOpen = showCreateForm || editingId !== null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-md border border-[#EAE4DC] p-4">
        <div>
          <h2 className="text-sm font-bold text-[#1C1917]">
            معرض «نحن على السوشيال ميديا»
          </h2>
          <p className="text-xs text-[#57534E] mt-0.5">
            أضف صور ومنشورات إنستغرام وتيك توك لعرضها في معرض السوشيال بالواجهة الأمامية.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 bg-[#5C4033] hover:bg-[#463026] text-white text-xs font-semibold py-2 px-3.5 rounded-md cursor-pointer transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>إضافة منشور جديد</span>
        </button>
      </div>

      {isFormOpen && (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="bg-white rounded-md border border-[#EAE4DC] p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#EAE4DC]">
            <h3 className="text-sm font-bold text-[#1C1917]">
              {editingId !== null ? `تعديل المنشور #${editingId}` : 'إضافة منشور سوشيال جديد'}
            </h3>
            <button
              type="button"
              onClick={closeForm}
              className="p-1 rounded-md text-stone-500 hover:bg-[#FAF6F2] cursor-pointer"
              aria-label="إغلاق النموذج"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {/* Square Preview + Upload */}
            <div className="md:col-span-4 space-y-2">
              <div className="aspect-square rounded-md border border-[#EAE4DC] bg-[#FAF6F2] overflow-hidden flex items-center justify-center">
                {form.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={form.imageUrl}
                    alt="معاينة المنشور"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1.5 text-stone-400">
                    <ImageIcon className="w-7 h-7" />
                    <span className="text-xs">صورة مربعة (1:1)</span>
                  </div>
                )}
              </div>

              <label className="w-full inline-flex items-center justify-center gap-1.5 bg-[#5C4033] hover:bg-[#463026] text-white text-xs font-semibold py-2 px-3 rounded-md cursor-pointer transition-colors">
                {uploading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                <span>{form.imageUrl ? 'تغيير الصورة' : 'رفع صورة المنشور'}</span>
                <input
                  type="file"
                  className="hidden"
                  accept="image/*"
                  disabled={uploading}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleUploadImage(f);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>

            {/* Metadata Fields */}
            <div className="md:col-span-8 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                    اسم الحساب (Handle)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={form.handle}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, handle: e.target.value }))
                    }
                    placeholder="@alnoor.lb"
                    className="w-full rounded-md border border-[#EAE4DC] px-3 py-2 text-xs text-left font-mono bg-white focus:outline-none focus:border-[#5C4033]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                    ترتيب العرض (الأصغر أولاً)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.displayOrder}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, displayOrder: e.target.value }))
                    }
                    className="w-full rounded-md border border-[#EAE4DC] px-3 py-2 text-xs tabular-nums bg-white focus:outline-none focus:border-[#5C4033]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                  رابط المنشور على إنستغرام أو تيك توك (اختياري)
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={form.postUrl}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, postUrl: e.target.value }))
                  }
                  placeholder="https://www.instagram.com/p/..."
                  className="w-full rounded-md border border-[#EAE4DC] px-3 py-2 text-xs text-left font-mono bg-white focus:outline-none focus:border-[#5C4033]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C1917] mb-1">
                  وصف مختصر / تعليق (اختياري)
                </label>
                <textarea
                  rows={3}
                  value={form.caption}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, caption: e.target.value }))
                  }
                  placeholder="وصف قصير يظهر عند التمرير على الصورة..."
                  className="w-full rounded-md border border-[#EAE4DC] px-3 py-2 text-xs bg-white focus:outline-none focus:border-[#5C4033]"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1C1917] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, isActive: e.target.checked }))
                  }
                  className="w-4 h-4 accent-[#5C4033] rounded"
                />
                <span>إظهار المنشور مباشرة في المعرض</span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#EAE4DC]">
            <button
              type="button"
              onClick={closeForm}
              className="px-3.5 py-2 rounded-md border border-[#EAE4DC] bg-white hover:bg-[#FAF6F2] text-xs font-semibold text-[#57534E] cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#5C4033] hover:bg-[#463026] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>{editingId !== null ? 'حفظ التعديلات' : 'نشر المنشور'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Social Posts Grid */}
      <div className="bg-white rounded-md border border-[#EAE4DC] p-4">
        {posts.length === 0 ? (
          <div className="text-center py-12 space-y-2">
            <p className="text-sm font-bold text-[#1C1917]">
              لا توجد منشورات سوشيال مضافة حالياً
            </p>
            <p className="text-xs text-[#57534E]">
              أضف منشورات متجر النور لتظهر في معرض السوشيال ميديا بالصفحة الرئيسية.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {posts.map((post) => {
              const isBusy = busyId === post.id;
              return (
                <div
                  key={post.id}
                  className={`rounded-md border overflow-hidden flex flex-col ${
                    post.isActive
                      ? 'border-[#EAE4DC] bg-white'
                      : 'border-amber-200 bg-[#FAF6F2]/60 opacity-80'
                  }`}
                >
                  <div className="relative aspect-square bg-[#FAF6F2] overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={post.imageUrl}
                      alt={post.caption || post.handle}
                      className="w-full h-full object-cover"
                    />
                    <span
                      className={`absolute top-2 right-2 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        post.isActive
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-stone-100 text-stone-600 border-stone-200'
                      }`}
                    >
                      {post.isActive ? 'ظاهر' : 'مخفي'}
                    </span>
                    <span className="absolute top-2 left-2 text-[10px] font-mono bg-white/90 text-[#5C4033] border border-[#EAE4DC] px-1.5 py-0.5 rounded tabular-nums">
                      #{post.displayOrder}
                    </span>
                  </div>

                  <div className="p-3 flex-1 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span dir="ltr" className="font-mono font-bold text-[#5C4033] truncate">
                        {post.handle}
                      </span>
                      {post.postUrl && (
                        <a
                          href={post.postUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B87333] hover:underline shrink-0"
                        >
                          <span>فتح</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>

                    {post.caption && (
                      <p className="text-xs text-[#57534E] line-clamp-2 leading-relaxed">
                        {post.caption}
                      </p>
                    )}

                    <div className="mt-auto pt-2 border-t border-[#EAE4DC] flex items-center justify-between gap-1">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleAdjustOrder(post, -1)}
                          title="تقديم"
                          className="p-1.5 rounded border border-[#EAE4DC] bg-white hover:bg-[#FAF6F2] text-[#5C4033] disabled:opacity-50 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleAdjustOrder(post, 1)}
                          title="تأخير"
                          className="p-1.5 rounded border border-[#EAE4DC] bg-white hover:bg-[#FAF6F2] text-[#5C4033] disabled:opacity-50 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleActive(post)}
                          title={post.isActive ? 'إخفاء' : 'إظهار'}
                          className="p-1.5 rounded border border-[#EAE4DC] bg-white hover:bg-[#FAF6F2] text-[#1C1917] disabled:opacity-50 cursor-pointer"
                        >
                          {post.isActive ? (
                            <EyeOff className="w-3.5 h-3.5 text-stone-500" />
                          ) : (
                            <Eye className="w-3.5 h-3.5 text-emerald-600" />
                          )}
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => openEdit(post)}
                          className="p-1.5 rounded border border-[#EAE4DC] bg-white hover:border-[#5C4033] text-[#5C4033] cursor-pointer"
                          title="تعديل"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setDeleteTarget(post)}
                          className="p-1.5 rounded border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                          title="حذف"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={deleteTarget !== null}
        title="تأكيد حذف المنشور"
        message="هل أنت متأكد من حذف هذا المنشور وصورته نهائياً من معرض السوشيال ميديا؟"
        confirmLabel="حذف نهائياً"
        cancelLabel="إلغاء"
        variant="danger"
        isLoading={deleteTarget !== null && busyId === deleteTarget.id}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
