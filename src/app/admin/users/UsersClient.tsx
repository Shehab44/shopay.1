"use client";

import { useState } from "react";
import { UserPlus, Shield, Loader2, KeyRound, Pencil, X, Save, Mail, Eye, EyeOff } from "lucide-react";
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

  // Create form state (Email + Name + Password >= 10 chars + Role; NO phone required)
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    role: "PHOTOGRAPHER" as StaffRole,
  });
  const [showCreatePassword, setShowCreatePassword] = useState(false);

  // Password Change Modal state
  const [passwordModalUser, setPasswordModalUser] = useState<StaffUser | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  // Edit Profile Modal state (Name & Email)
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

      toast.success(`تم تغيير كلمة المرور لحساب "${passwordModalUser.fullName}" بنجاح`);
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
      toast.success(`تم تحديث بيانات "${data.user.fullName}" بنجاح`);
      setEditModalUser(null);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "فشل تحديث البيانات");
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-shopay-black flex items-center gap-2">
            <Shield className="w-6 h-6 text-shopay-purple" />
            <span>إدارة الموظفين والصلاحيات</span>
          </h2>
          <p className="text-sm text-shopay-black/60 mt-1">
            إنشاء وتعديل حسابات الموظفين عبر البريد الإلكتروني فقط (دون الحاجة لرقم هاتف) مع كلمة مرور قوية من 10 خانات على الأقل.
          </p>
        </div>
      </div>

      {/* Add Staff Form */}
      <div className="bg-shopay-white rounded-2xl border border-shopay-gray-light shadow-sm p-6">
        <h3 className="text-lg font-bold text-shopay-black mb-4 flex items-center gap-2">
          <UserPlus className="w-5 h-5 text-shopay-purple" />
          <span>إضافة موظف جديد</span>
        </h3>

        <form onSubmit={handleCreate} autoComplete="off" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
          <div>
            <label className="block text-xs font-bold text-shopay-black/70 mb-1.5">الاسم الكامل</label>
            <input
              type="text"
              autoComplete="off"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder="مثال: أحمد المصوّر"
              className="w-full bg-shopay-gray-light text-shopay-black px-3 py-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-shopay-purple/50"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-shopay-black/70 mb-1.5">
              البريد الإلكتروني (لتسجيل الدخول)
            </label>
            <input
              type="email"
              dir="ltr"
              autoComplete="off"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="staff@alnoor-shopay.com"
              className="w-full bg-shopay-gray-light text-shopay-black px-3 py-2.5 rounded-lg text-sm text-left focus:outline-none focus:ring-2 focus:ring-shopay-purple/50"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-shopay-black/70 mb-1.5">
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
                className="w-full bg-shopay-gray-light text-shopay-black px-3 pl-10 py-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-shopay-purple/50"
              />
              <button
                type="button"
                onClick={() => setShowCreatePassword((prev) => !prev)}
                aria-label={showCreatePassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                title={showCreatePassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-shopay-black/50 hover:text-shopay-purple transition-colors cursor-pointer p-1"
              >
                {showCreatePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-shopay-black/70 mb-1.5">الدور والصلاحية</label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as StaffRole })}
              className="w-full bg-shopay-gray-light text-shopay-black px-3 py-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-shopay-purple/50"
            >
              {STAFF_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS_AR[r]} ({r})
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={isCreating}
            className="bg-shopay-purple hover:bg-shopay-black text-shopay-white px-5 py-2.5 rounded-lg text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {isCreating && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>إنشاء الحساب</span>
          </button>
        </form>
      </div>

      {/* Staff List Table */}
      <div className="bg-shopay-white rounded-2xl border border-shopay-gray-light shadow-sm overflow-hidden">
        <div className="p-4 border-b border-shopay-gray-light flex items-center justify-between">
          <h3 className="font-bold text-shopay-black">قائمة الموظفين ({users.length})</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead className="bg-shopay-gray-light/50 text-shopay-black/70 text-sm">
              <tr>
                <th className="px-6 py-3 font-semibold">الاسم</th>
                <th className="px-6 py-3 font-semibold">البريد الإلكتروني</th>
                <th className="px-6 py-3 font-semibold">الدور</th>
                <th className="px-6 py-3 font-semibold">الحالة</th>
                <th className="px-6 py-3 font-semibold">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-shopay-gray-light text-sm">
              {users.map((user) => {
                const isSelf = user.id === currentUserId;
                const isBusy = updatingId === user.id;

                return (
                  <tr key={user.id} className="hover:bg-shopay-gray-light/30">
                    <td className="px-6 py-4 font-bold text-shopay-black">
                      <span>{user.fullName}</span>
                      {isSelf && (
                        <span className="mr-2 text-xs bg-amber-400 text-shopay-black font-extrabold px-2 py-0.5 rounded-full">
                          أنت
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {user.email ? (
                        <span dir="ltr" className="font-mono text-shopay-black/80 inline-flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-shopay-purple" />
                          {user.email}
                        </span>
                      ) : (
                        <span className="text-xs font-bold bg-amber-400/20 text-shopay-black px-2.5 py-1 rounded-full">
                          بدون بريد إلكتروني (لا يمكنه الدخول)
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <select
                        value={user.role}
                        disabled={isSelf || isBusy}
                        onChange={(e) => handleRoleChange(user, e.target.value as StaffRole)}
                        className="bg-shopay-gray-light text-shopay-black px-3 py-1.5 rounded-lg text-xs font-bold focus:outline-none focus:ring-2 focus:ring-shopay-purple/50 disabled:opacity-60"
                      >
                        {STAFF_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {ROLE_LABELS_AR[r]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold ${
                          user.isActive
                            ? "bg-shopay-purple/10 text-shopay-purple"
                            : "bg-shopay-black/10 text-shopay-black/60"
                        }`}
                      >
                        {user.isActive ? "نشط" : "معطّل"}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => openEditModal(user)}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold bg-shopay-gray-light hover:bg-amber-400/30 text-shopay-black transition-colors inline-flex items-center gap-1 cursor-pointer"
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
                          className="px-3 py-1.5 rounded-lg text-xs font-bold bg-shopay-purple/10 hover:bg-shopay-purple text-shopay-purple hover:text-white transition-colors inline-flex items-center gap-1 cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>تغيير كلمة المرور</span>
                        </button>

                        <button
                          type="button"
                          disabled={isSelf || isBusy}
                          onClick={() => handleToggleActive(user)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                            user.isActive
                              ? "bg-shopay-black text-amber-400 hover:bg-shopay-black/80"
                              : "bg-shopay-purple text-shopay-white hover:bg-shopay-purple/90"
                          }`}
                        >
                          {isBusy ? "..." : user.isActive ? "تعطيل الحساب" : "تفعيل الحساب"}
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
        <div className="fixed inset-0 z-50 bg-shopay-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-shopay-gray-light w-full max-w-md p-6">
            <div className="flex items-center justify-between border-b border-shopay-gray-light pb-3 mb-4">
              <h3 className="font-black text-lg text-shopay-black flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-shopay-purple" />
                <span>تغيير كلمة المرور</span>
              </h3>
              <button
                type="button"
                onClick={() => setPasswordModalUser(null)}
                className="p-1.5 rounded-lg hover:bg-shopay-gray-light text-shopay-black/60 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-shopay-black/70 mb-4">
              الحساب: <span className="font-bold text-shopay-black">{passwordModalUser.fullName}</span>{" "}
              {passwordModalUser.email && (
                <span dir="ltr" className="font-mono text-shopay-purple">({passwordModalUser.email})</span>
              )}
            </p>

            <form onSubmit={handleSavePassword} autoComplete="off" className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-shopay-black mb-1.5">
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
                    className="w-full bg-shopay-gray-light px-3.5 pl-11 py-2.5 rounded-xl text-sm text-shopay-black focus:outline-none focus:ring-2 focus:ring-shopay-purple/50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-label={showNewPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                    title={showNewPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-shopay-black/50 hover:text-shopay-purple transition-colors cursor-pointer p-1"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-shopay-black mb-1.5">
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
                    className="w-full bg-shopay-gray-light px-3.5 pl-11 py-2.5 rounded-xl text-sm text-shopay-black focus:outline-none focus:ring-2 focus:ring-shopay-purple/50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmNewPassword((prev) => !prev)}
                    aria-label={showConfirmNewPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                    title={showConfirmNewPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-shopay-black/50 hover:text-shopay-purple transition-colors cursor-pointer p-1"
                  >
                    {showConfirmNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPasswordModalUser(null)}
                  className="px-4 py-2 rounded-xl bg-shopay-gray-light text-shopay-black font-bold text-sm cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-shopay-purple hover:bg-shopay-black text-white font-bold text-sm disabled:opacity-60 cursor-pointer"
                >
                  {savingPassword ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>حفظ كلمة المرور</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Staff Details Modal */}
      {editModalUser && (
        <div className="fixed inset-0 z-50 bg-shopay-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-shopay-gray-light w-full max-w-md p-6">
            <div className="flex items-center justify-between border-b border-shopay-gray-light pb-3 mb-4">
              <h3 className="font-black text-lg text-shopay-black flex items-center gap-2">
                <Pencil className="w-5 h-5 text-shopay-purple" />
                <span>تعديل بيانات الموظف</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditModalUser(null)}
                className="p-1.5 rounded-lg hover:bg-shopay-gray-light text-shopay-black/60 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} autoComplete="off" className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-shopay-black mb-1.5">الاسم الكامل</label>
                <input
                  type="text"
                  autoComplete="off"
                  required
                  value={editForm.fullName}
                  onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                  className="w-full bg-shopay-gray-light px-3.5 py-2.5 rounded-xl text-sm text-shopay-black focus:outline-none focus:ring-2 focus:ring-shopay-purple/50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-shopay-black mb-1.5">البريد الإلكتروني</label>
                <input
                  type="email"
                  dir="ltr"
                  autoComplete="off"
                  required
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="w-full bg-shopay-gray-light px-3.5 py-2.5 rounded-xl text-sm text-left text-shopay-black focus:outline-none focus:ring-2 focus:ring-shopay-purple/50"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditModalUser(null)}
                  className="px-4 py-2 rounded-xl bg-shopay-gray-light text-shopay-black font-bold text-sm cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-shopay-purple hover:bg-shopay-black text-white font-bold text-sm disabled:opacity-60 cursor-pointer"
                >
                  {savingEdit ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>حفظ التعديلات</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
