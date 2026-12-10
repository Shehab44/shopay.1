"use client";

import { useState } from "react";
import { UserPlus, Loader2, KeyRound, Pencil, X, Save, Mail, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { ROLE_LABELS_AR, STAFF_ROLES, StaffRole } from "@/lib/roles";

interface StaffUser {
  id: number;
  fullName: string;
  email: string | null;
  phone: string | null;
  role: StaffRole;
  isActive: boolean;
  createdAt: string;
}

export default function UsersClient({
  initialUsers,
  currentUserId,
}: {
  initialUsers: StaffUser[];
  currentUserId: number;
}) {
  const [users, setUsers] = useState<StaffUser[]>(initialUsers);
  const [isCreating, setIsCreating] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    role: "PHOTOGRAPHER" as StaffRole,
  });
  const [showCreatePassword, setShowCreatePassword] = useState(false);

  const [passwordModalUser, setPasswordModalUser] = useState<StaffUser | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [editModalUser, setEditModalUser] = useState<StaffUser | null>(null);
  const [editForm, setEditForm] = useState({ fullName: "", email: "" });
  const [savingEdit, setSavingEdit] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim()) {
      toast.error("يرجى إدخال الاسم الكامل للموظف");
      return;
    }
    const cleanEmail = form.email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      toast.error("يرجى إدخال بريد إلكتروني صحيح");
      return;
    }
    if (form.password.length < 10) {
      toast.error("يجب أن تتكون كلمة مرور الموظف من 10 خانات على الأقل");
      return;
    }

    setIsCreating(true);
    try {
      const res = await fetch("/api/v1/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: form.fullName.trim(),
          email: form.email.trim().toLowerCase(),
          password: form.password,
          role: form.role,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "فشل إنشاء الحساب");

      setUsers((prev) => [data.user, ...prev]);
      setForm({ fullName: "", email: "", password: "", role: "PHOTOGRAPHER" });
      setShowCreatePassword(false);
      toast.success("تم إنشاء حساب الموظف بنجاح");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "حدث خطأ أثناء إنشاء الحساب");
    } finally {
      setIsCreating(false);
    }
  };

  const handleRoleChange = async (user: StaffUser, nextRole: StaffRole) => {
    if (user.role === nextRole) return;
    setUpdatingId(user.id);
    try {
      const res = await fetch(`/api/v1/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: nextRole }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "فشل تعديل الدور");

      setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, role: data.user.role } : u)));
      toast.success(`تم تحديث دور "${user.fullName}" إلى ${ROLE_LABELS_AR[nextRole]}`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "فشل تحديث الدور");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleToggleActive = async (user: StaffUser) => {
    setUpdatingId(user.id);
    try {
      const res = await fetch(`/api/v1/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "فشل تغيير حالة الحساب");

      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, isActive: data.user.isActive } : u))
      );
      toast.success(data.user.isActive ? "تم تفعيل الحساب" : "تم تعطيل الحساب");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "فشل تغيير حالة الحساب");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordModalUser) return;

    if (newPassword.length < 10) {
      toast.error("يجب أن تتكون كلمة المرور الجديدة من 10 خانات على الأقل");
      return;
    }

    if (newPassword !== confirmNewPassword) {
      toast.error("كلمة المرور وتأكيدها غير متطابقتين");
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch(`/api/v1/admin/users/${passwordModalUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: newPassword }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "فشل تغيير كلمة المرور");

      toast.success(`تم تغيير كلمة المرور لحساب "${passwordModalUser.fullName}"`);
      setPasswordModalUser(null);
      setNewPassword("");
      setConfirmNewPassword("");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "فشل تغيير كلمة المرور");
    } finally {
      setSavingPassword(false);
    }
  };

  const openEditModal = (user: StaffUser) => {
    setEditModalUser(user);
    setEditForm({ fullName: user.fullName, email: user.email || "" });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModalUser) return;
    if (!editForm.fullName.trim()) {
      toast.error("يرجى إدخال الاسم الكامل للموظف");
      return;
    }
    const cleanEmail = editForm.email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      toast.error("يرجى إدخال بريد إلكتروني صحيح");
      return;
    }

    setSavingEdit(true);
    try {
      const res = await fetch(`/api/v1/admin/users/${editModalUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: editForm.fullName.trim(),
          email: editForm.email.trim().toLowerCase(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "فشل تعديل بيانات الموظف");

      setUsers((prev) =>
        prev.map((u) =>
          u.id === editModalUser.id
            ? { ...u, fullName: data.user.fullName, email: data.user.email }
            : u
        )
      );
      toast.success(`تم تحديث بيانات "${data.user.fullName}"`);
      setEditModalUser(null);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "فشل تحديث البيانات");
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Add Staff Card */}
      <div className="bg-white rounded-md border border-[#EAE4DC] p-4">
        <h3 className="text-xs font-bold text-[#1C1917] mb-3.5 flex items-center gap-1.5 pb-2.5 border-b border-[#EAE4DC]">
          <UserPlus className="w-4 h-4 text-[var(--brand-primary)]" />
          <span>إضافة موظف جديد (البريد الإلكتروني + كلمة مرور من 10 خانات على الأقل)</span>
        </h3>

        <form
          onSubmit={handleCreate}
          noValidate
          autoComplete="off"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">الاسم الكامل</label>
            <input
              type="text"
              autoComplete="off"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder="مثال: أحمد المصوّر"
              className="w-full bg-white border border-[#EAE4DC] text-[#1C1917] px-3 py-1.5 rounded-md text-sm focus:outline-none focus:border-[var(--brand-primary)]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">البريد الإلكتروني</label>
            <input
              type="email"
              dir="ltr"
              autoComplete="off"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="staff@company.com"
              className="w-full bg-white border border-[#EAE4DC] text-[#1C1917] px-3 py-1.5 rounded-md text-sm text-left focus:outline-none focus:border-[var(--brand-primary)]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              كلمة المرور (10 خانات+)
            </label>
            <div className="relative">
              <input
                type={showCreatePassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={10}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••••"
                className="w-full bg-white border border-[#EAE4DC] text-[#1C1917] px-3 pl-9 py-1.5 rounded-md text-sm focus:outline-none focus:border-[var(--brand-primary)]"
              />
              <button
                type="button"
                onClick={() => setShowCreatePassword((prev) => !prev)}
                aria-label={showCreatePassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                title={showCreatePassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[var(--brand-primary)] cursor-pointer p-1"
              >
                {showCreatePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">الدور</label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as StaffRole })}
              className="w-full bg-white border border-[#EAE4DC] text-[#1C1917] px-3 py-1.5 rounded-md text-sm focus:outline-none focus:border-[var(--brand-primary)]"
            >
              {STAFF_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS_AR[r]}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={isCreating}
            className="bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white px-4 py-1.5 rounded-md text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 h-[34px]"
          >
            {isCreating && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>إنشاء الحساب</span>
          </button>
        </form>
      </div>

      {/* Staff Table */}
      <div className="bg-white rounded-md border border-[#EAE4DC] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#EAE4DC] bg-[#FAF7F2]">
          <h3 className="text-xs font-bold text-[#1C1917] tabular-nums">
            فريق العمل ({users.length})
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead className="bg-white text-slate-500 text-xs border-b border-[#EAE4DC]">
              <tr>
                <th className="px-4 py-2.5 font-semibold">الاسم</th>
                <th className="px-4 py-2.5 font-semibold">البريد الإلكتروني</th>
                <th className="px-4 py-2.5 font-semibold">الدور</th>
                <th className="px-4 py-2.5 font-semibold">الحالة</th>
                <th className="px-4 py-2.5 font-semibold">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE4DC] text-sm">
              {users.map((user) => {
                const isSelf = user.id === currentUserId;
                const isBusy = updatingId === user.id;

                return (
                  <tr key={user.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-2.5 font-semibold text-[#1C1917] whitespace-nowrap text-[13px]">
                      <span>{user.fullName}</span>
                      {isSelf && (
                        <span className="mr-2 text-[11px] bg-slate-100 border border-[#EAE4DC] text-slate-700 font-semibold px-1.5 py-0.5 rounded-[4px]">
                          أنت
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      {user.email ? (
                        <span dir="ltr" className="font-mono text-xs text-slate-700 inline-flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-slate-400" />
                          {user.email}
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold bg-slate-100 border border-[#EAE4DC] text-slate-500 px-2 py-0.5 rounded-[4px]">
                          بدون بريد
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      <select
                        value={user.role}
                        disabled={isSelf || isBusy}
                        onChange={(e) => handleRoleChange(user, e.target.value as StaffRole)}
                        className="bg-white border border-[#EAE4DC] text-[#1C1917] px-2.5 py-1 rounded-md text-xs font-semibold focus:outline-none focus:border-[var(--brand-primary)] disabled:opacity-50"
                      >
                        {STAFF_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {ROLE_LABELS_AR[r]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-[4px] text-[11px] font-semibold border ${
                          user.isActive
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-slate-100 text-slate-500 border-[#EAE4DC]"
                        }`}
                      >
                        {user.isActive ? "نشط" : "معطّل"}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(user)}
                          className="px-2.5 py-1 rounded-md text-xs font-semibold bg-white border border-[#EAE4DC] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] text-slate-700 transition-colors inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>تعديل</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setPasswordModalUser(user);
                            setNewPassword("");
                            setConfirmNewPassword("");
                            setShowNewPassword(false);
                            setShowConfirmNewPassword(false);
                          }}
                          className="px-2.5 py-1 rounded-md text-xs font-semibold bg-white border border-[#EAE4DC] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] text-slate-700 transition-colors inline-flex items-center gap-1 cursor-pointer"
                        >
                          <KeyRound className="w-3 h-3" />
                          <span>كلمة المرور</span>
                        </button>

                        <button
                          type="button"
                          disabled={isSelf || isBusy}
                          onClick={() => handleToggleActive(user)}
                          className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                            user.isActive
                              ? "bg-white border-[#EAE4DC] text-slate-600 hover:border-red-200 hover:text-red-600"
                              : "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-600 hover:text-white"
                          }`}
                        >
                          {isBusy ? "..." : user.isActive ? "تعطيل" : "تفعيل"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Change Password Modal */}
      {passwordModalUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/35 flex items-center justify-center p-4">
          <div className="bg-white rounded-md border border-[#EAE4DC] w-full max-w-md p-5">
            <div className="flex items-center justify-between border-b border-[#EAE4DC] pb-2.5 mb-4">
              <h3 className="font-bold text-sm text-[#1C1917] flex items-center gap-1.5">
                <KeyRound className="w-4 h-4 text-[var(--brand-primary)]" />
                <span>تغيير كلمة المرور</span>
              </h3>
              <button
                type="button"
                onClick={() => setPasswordModalUser(null)}
                className="p-1 rounded-md hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500 mb-3.5">
              الحساب: <span className="font-bold text-[#1C1917]">{passwordModalUser.fullName}</span>{" "}
              {passwordModalUser.email && (
                <span dir="ltr" className="font-mono text-[var(--brand-primary)]">({passwordModalUser.email})</span>
              )}
            </p>

            <form onSubmit={handleSavePassword} noValidate autoComplete="off" className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  كلمة المرور الجديدة (10 خانات على الأقل)
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={10}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••••"
                    className="w-full bg-white border border-[#EAE4DC] px-3 pl-9 py-1.5 rounded-md text-sm text-[#1C1917] focus:outline-none focus:border-[var(--brand-primary)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-label={showNewPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                    title={showNewPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[var(--brand-primary)] cursor-pointer p-1"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  تأكيد كلمة المرور الجديدة
                </label>
                <div className="relative">
                  <input
                    type={showConfirmNewPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={10}
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="أعد كتابة كلمة المرور"
                    className="w-full bg-white border border-[#EAE4DC] px-3 pl-9 py-1.5 rounded-md text-sm text-[#1C1917] focus:outline-none focus:border-[var(--brand-primary)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmNewPassword((prev) => !prev)}
                    aria-label={showConfirmNewPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                    title={showConfirmNewPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[var(--brand-primary)] cursor-pointer p-1"
                  >
                    {showConfirmNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#EAE4DC]">
                <button
                  type="button"
                  onClick={() => setPasswordModalUser(null)}
                  className="px-3 py-1.5 rounded-md border border-[#EAE4DC] bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white font-semibold text-xs disabled:opacity-60 cursor-pointer"
                >
                  {savingPassword ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  <span>حفظ</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Staff Details Modal */}
      {editModalUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/35 flex items-center justify-center p-4">
          <div className="bg-white rounded-md border border-[#EAE4DC] w-full max-w-md p-5">
            <div className="flex items-center justify-between border-b border-[#EAE4DC] pb-2.5 mb-4">
              <h3 className="font-bold text-sm text-[#1C1917] flex items-center gap-1.5">
                <Pencil className="w-4 h-4 text-[var(--brand-primary)]" />
                <span>تعديل بيانات الموظف</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditModalUser(null)}
                className="p-1 rounded-md hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} noValidate autoComplete="off" className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">الاسم الكامل</label>
                <input
                  type="text"
                  autoComplete="off"
                  required
                  value={editForm.fullName}
                  onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                  className="w-full bg-white border border-[#EAE4DC] px-3 py-1.5 rounded-md text-sm text-[#1C1917] focus:outline-none focus:border-[var(--brand-primary)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">البريد الإلكتروني</label>
                <input
                  type="email"
                  dir="ltr"
                  autoComplete="off"
                  required
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="w-full bg-white border border-[#EAE4DC] px-3 py-1.5 rounded-md text-sm text-left text-[#1C1917] focus:outline-none focus:border-[var(--brand-primary)]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#EAE4DC]">
                <button
                  type="button"
                  onClick={() => setEditModalUser(null)}
                  className="px-3 py-1.5 rounded-md border border-[#EAE4DC] bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white font-semibold text-xs disabled:opacity-60 cursor-pointer"
                >
                  {savingEdit ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  <span>حفظ</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
