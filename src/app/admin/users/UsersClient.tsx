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
      if (!res.ok || !data.success) {
        throw new Error(data.error || "فشل إنشاء الحساب");
      }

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
      if (!res.ok || !data.success) {
        throw new Error(data.error || "فشل تعديل الدور");
      }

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
      if (!res.ok || !data.success) {
        throw new Error(data.error || "فشل تغيير حالة الحساب");
      }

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
      if (!res.ok || !data.success) {
        throw new Error(data.error || "فشل تغيير كلمة المرور");
      }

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
    setEditForm({
      fullName: user.fullName,
      email: user.email || "",
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModalUser) return;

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
      if (!res.ok || !data.success) {
        throw new Error(data.error || "فشل تعديل بيانات الموظف");
      }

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
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-shopay-black">الموظفون والصلاحيات</h2>
        <p className="text-xs text-gray-500 mt-0.5">
          إدارة حسابات الفريق عبر البريد الإلكتروني الرسمي مع كلمة مرور من 10 خانات على الأقل.
        </p>
      </div>

      {/* Add Staff Card */}
      <div className="bg-white rounded-xl border border-gray-200/80 shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-5">
        <h3 className="text-sm font-bold text-shopay-black mb-4 flex items-center gap-2 pb-3 border-b border-gray-100">
          <UserPlus className="w-4 h-4 text-shopay-purple" />
          <span>إضافة موظف جديد</span>
        </h3>

        <form onSubmit={handleCreate} autoComplete="off" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 items-end">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">الاسم الكامل</label>
            <input
              type="text"
              autoComplete="off"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder="مثال: أحمد المصوّر"
              className="w-full bg-white border border-gray-200 text-shopay-black px-3 py-2 rounded-lg text-sm focus:outline-none focus:border-shopay-purple focus:ring-2 focus:ring-shopay-purple/15"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">البريد الإلكتروني</label>
            <input
              type="email"
              dir="ltr"
              autoComplete="off"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="staff@company.com"
              className="w-full bg-white border border-gray-200 text-shopay-black px-3 py-2 rounded-lg text-sm text-left focus:outline-none focus:border-shopay-purple focus:ring-2 focus:ring-shopay-purple/15"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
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
                className="w-full bg-white border border-gray-200 text-shopay-black px-3 pl-10 py-2 rounded-lg text-sm focus:outline-none focus:border-shopay-purple focus:ring-2 focus:ring-shopay-purple/15"
              />
              <button
                type="button"
                onClick={() => setShowCreatePassword((prev) => !prev)}
                aria-label={showCreatePassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                title={showCreatePassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-shopay-purple transition-colors cursor-pointer p-1"
              >
                {showCreatePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">الدور</label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as StaffRole })}
              className="w-full bg-white border border-gray-200 text-shopay-black px-3 py-2 rounded-lg text-sm focus:outline-none focus:border-shopay-purple focus:ring-2 focus:ring-shopay-purple/15"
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
            className="bg-shopay-purple hover:bg-shopay-black text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 h-[38px]"
          >
            {isCreating && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>إنشاء الحساب</span>
          </button>
        </form>
      </div>

      {/* Staff List Table */}
      <div className="bg-white rounded-xl border border-gray-200/80 shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-shopay-black">فريق العمل ({users.length})</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead className="bg-gray-50/80 text-gray-500 text-xs border-b border-gray-100">
              <tr>
                <th className="px-5 py-3 font-semibold">الاسم</th>
                <th className="px-5 py-3 font-semibold">البريد الإلكتروني</th>
                <th className="px-5 py-3 font-semibold">الدور</th>
                <th className="px-5 py-3 font-semibold">الحالة</th>
                <th className="px-5 py-3 font-semibold">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {users.map((user) => {
                const isSelf = user.id === currentUserId;
                const isBusy = updatingId === user.id;

                return (
                  <tr key={user.id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="px-5 py-3.5 font-semibold text-shopay-black whitespace-nowrap">
                      <span>{user.fullName}</span>
                      {isSelf && (
                        <span className="mr-2 text-[11px] bg-shopay-purple/10 text-shopay-purple font-bold px-2 py-0.5 rounded-full">
                          أنت
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      {user.email ? (
                        <span dir="ltr" className="font-mono text-xs text-gray-700 inline-flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-gray-400" />
                          {user.email}
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold bg-gray-100 text-gray-500 px-2.5 py-0.5 rounded-full">
                          بدون بريد إلكتروني
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <select
                        value={user.role}
                        disabled={isSelf || isBusy}
                        onChange={(e) => handleRoleChange(user, e.target.value as StaffRole)}
                        className="bg-white border border-gray-200 text-shopay-black px-2.5 py-1 rounded-lg text-xs font-semibold focus:outline-none focus:border-shopay-purple disabled:opacity-50"
                      >
                        {STAFF_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {ROLE_LABELS_AR[r]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                          user.isActive
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-gray-100 text-gray-500 border-gray-200"
                        }`}
                      >
                        {user.isActive ? "نشط" : "معطّل"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(user)}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white border border-gray-200 hover:border-shopay-purple hover:text-shopay-purple text-gray-700 transition-colors inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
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
                          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-shopay-purple/10 hover:bg-shopay-purple text-shopay-purple hover:text-white transition-colors inline-flex items-center gap-1 cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>كلمة المرور</span>
                        </button>

                        <button
                          type="button"
                          disabled={isSelf || isBusy}
                          onClick={() => handleToggleActive(user)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                            user.isActive
                              ? "bg-white border-gray-200 text-gray-600 hover:border-red-200 hover:text-red-600"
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
        <div className="fixed inset-0 z-50 bg-shopay-black/40 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border border-gray-200 w-full max-w-md p-6">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-4">
              <h3 className="font-bold text-base text-shopay-black flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-shopay-purple" />
                <span>تغيير كلمة المرور</span>
              </h3>
              <button
                type="button"
                onClick={() => setPasswordModalUser(null)}
                className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-gray-500 mb-4">
              الحساب: <span className="font-bold text-shopay-black">{passwordModalUser.fullName}</span>{" "}
              {passwordModalUser.email && (
                <span dir="ltr" className="font-mono text-shopay-purple">({passwordModalUser.email})</span>
              )}
            </p>

            <form onSubmit={handleSavePassword} autoComplete="off" className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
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
                    className="w-full bg-white border border-gray-200 px-3.5 pl-11 py-2 rounded-lg text-sm text-shopay-black focus:outline-none focus:border-shopay-purple focus:ring-2 focus:ring-shopay-purple/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-label={showNewPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                    title={showNewPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-shopay-purple transition-colors cursor-pointer p-1"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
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
                    className="w-full bg-white border border-gray-200 px-3.5 pl-11 py-2 rounded-lg text-sm text-shopay-black focus:outline-none focus:border-shopay-purple focus:ring-2 focus:ring-shopay-purple/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmNewPassword((prev) => !prev)}
                    aria-label={showConfirmNewPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                    title={showConfirmNewPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-shopay-purple transition-colors cursor-pointer p-1"
                  >
                    {showConfirmNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setPasswordModalUser(null)}
                  className="px-3.5 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-xs cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-shopay-purple hover:bg-shopay-black text-white font-semibold text-xs disabled:opacity-60 cursor-pointer"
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
        <div className="fixed inset-0 z-50 bg-shopay-black/40 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl border border-gray-200 w-full max-w-md p-6">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-4">
              <h3 className="font-bold text-base text-shopay-black flex items-center gap-2">
                <Pencil className="w-4 h-4 text-shopay-purple" />
                <span>تعديل بيانات الموظف</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditModalUser(null)}
                className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} autoComplete="off" className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">الاسم الكامل</label>
                <input
                  type="text"
                  autoComplete="off"
                  required
                  value={editForm.fullName}
                  onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                  className="w-full bg-white border border-gray-200 px-3.5 py-2 rounded-lg text-sm text-shopay-black focus:outline-none focus:border-shopay-purple focus:ring-2 focus:ring-shopay-purple/15"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">البريد الإلكتروني</label>
                <input
                  type="email"
                  dir="ltr"
                  autoComplete="off"
                  required
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="w-full bg-white border border-gray-200 px-3.5 py-2 rounded-lg text-sm text-left text-shopay-black focus:outline-none focus:border-shopay-purple focus:ring-2 focus:ring-shopay-purple/15"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setEditModalUser(null)}
                  className="px-3.5 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-xs cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-shopay-purple hover:bg-shopay-black text-white font-semibold text-xs disabled:opacity-60 cursor-pointer"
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
