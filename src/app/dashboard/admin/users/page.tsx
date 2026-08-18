"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch, errorMessage } from "@/lib/api-client";
import { canManageUsers, type AuthUser } from "@/lib/auth";
import { useAuthUser } from "@/lib/auth-context";

// Daftar user untuk SUPERADMIN/ADMIN. Proteksi ganda: route guard di BE
// (RolesGuard) + cek role di halaman ini (guard FE hanya optimasi UX).
interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: AuthUser["role"];
  isActive: boolean;
  createdAt: string;
}

export default function AdminUsersPage() {
  const { user, loading: authLoading } = useAuthUser();
  const [users, setUsers] = useState<AdminUserRow[] | null>(null);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = user ? canManageUsers(user.role) : false;

  useEffect(() => {
    if (!isAdmin) return;
    let cancelled = false;
    setLoadingUsers(true);
    apiFetch<AdminUserRow[]>("/admin/users")
      .then((rows) => {
        if (!cancelled) setUsers(rows);
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err, "Gagal memuat data."));
      })
      .finally(() => {
        if (!cancelled) setLoadingUsers(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isAdmin]);

  if (authLoading) {
    return <p className="text-sm text-zinc-400">Memuat...</p>;
  }

  if (!isAdmin) {
    return (
      <div className="max-w-xl">
        <h1 className="text-2xl font-semibold tracking-tight">Akses Ditolak</h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Halaman ini khusus SUPERADMIN/ADMIN.
        </p>
        <Link
          href="/dashboard"
          className="mt-4 inline-block text-sm font-medium text-emerald-600 hover:underline dark:text-emerald-400"
        >
          Kembali ke dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight">Kelola User</h1>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        Seluruh akun yang terdaftar.
      </p>

      {error ? (
        <p role="alert" className="mt-4 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : null}

      {loadingUsers ? (
        <p className="mt-6 text-sm text-zinc-400">Memuat data...</p>
      ) : users && users.length === 0 ? (
        <p className="mt-6 text-sm text-zinc-500 dark:text-zinc-400">
          Belum ada user terdaftar.
        </p>
      ) : users ? (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-zinc-200 dark:border-zinc-800">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
              <tr>
                <th className="px-4 py-3 font-medium">Nama</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-medium">{u.name}</td>
                  <td className="break-all px-4 py-3">{u.email}</td>
                  <td className="px-4 py-3">{u.role}</td>
                  <td className="px-4 py-3">
                    {u.isActive ? (
                      <span className="text-emerald-600 dark:text-emerald-400">
                        Aktif
                      </span>
                    ) : (
                      <span className="text-red-600 dark:text-red-400">
                        Nonaktif
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
