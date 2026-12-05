"use client";

import { useState } from "react";
import { UserPlus, Shield, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { ROLE_LABELS_AR, STAFF_ROLES, StaffRole } from "@/lib/roles";

interface StaffUser {
  id: number;
  fullName: string;
  phone: string;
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
    phone: "",
    password: "",
    role: "PHOTOGRAPHER" as StaffRole,
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    try {
      const res = await fetch("/api/v1/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "فشل إنشاء الحساب");
      }

      setUsers((prev) => [data.user, ...prev]);
      setForm({ fullName: "", phone: "", password: "", role: "PHOTOGRAPHER" });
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

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-shopay-black flex items-center gap-2">
            <Shield className="w-6 h-6 text-shopay-purple" />
            <span>إدارة الموظفين والصلاحيات</span>
          </h2>
          <p className="text-sm text-shopay-black/60 mt-1">
            إنشاء حسابات الموظفين وتعيين صلاحياتهم (مدير عام، محاسب، مصوّر) أو تعطيلها فورياً.
          </p>
        </div>
      </div>

      {/* Add Staff Form */}
      <div className="bg-shopay-white rounded-2xl border border-shopay-gray-light shadow-sm p-6">
        <h3 className="text-lg font-bold text-shopay-black mb-4 flex items-center gap-2">
          <UserPlus className="w-5 h-5 text-shopay-purple" />
          <span>إضافة موظف جديد</span>
        </h3>

        <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
          <div>
            <label className="block text-xs font-bold text-shopay-black/70 mb-1.5">الاسم الكامل</label>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder="مثال: أحمد المصوّر"
              className="w-full bg-shopay-gray-light text-shopay-black px-3 py-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-shopay-purple/50"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-shopay-black/70 mb-1.5">رقم الهاتف (لتسجيل الدخول)</label>
            <input
              type="text"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="09xxxxxxxx"
              className="w-full bg-shopay-gray-light text-shopay-black px-3 py-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-shopay-purple/50"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-shopay-black/70 mb-1.5">كلمة المرور (6 أحرف+)</label>
            <input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••"
              className="w-full bg-shopay-gray-light text-shopay-black px-3 py-2.5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-shopay-purple/50"
            />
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
                <th className="px-6 py-3 font-semibold">رقم الهاتف</th>
                <th className="px-6 py-3 font-semibold">الدور</th>
                <th className="px-6 py-3 font-semibold">الحالة</th>
                <th className="px-6 py-3 font-semibold">إجراء</th>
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
                    <td className="px-6 py-4 font-mono text-shopay-black/70">{user.phone}</td>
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
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
