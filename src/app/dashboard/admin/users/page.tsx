"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch, errorMessage } from "@/lib/api-client";
import { hasPageAccess, type AuthUser } from "@/lib/auth";
import { useAuthUser } from "@/lib/auth-context";

// Daftar user + assign role (RBAC T5). Proteksi ganda: guard RBAC di BE
// (permission page admin.users) + cek permission di halaman ini (guard FE
// hanya optimasi UX). Dropdown role = role aktif dari GET /admin/roles;
// bila fetch-nya ditolak (role tidak punya admin.roles) fallback ke teks
// biasa supaya halaman ini tidak rusak.
interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: AuthUser["role"];
  isActive: boolean;
  createdAt: string;
}

interface RoleOption {
  id: string;
  name: string;
  isActive: boolean;
}

export default function AdminUsersPage() {
  const { user, loading: authLoading } = useAuthUser();
  const [users, setUsers] = useState<AdminUserRow[] | null>(null);
  const [roles, setRoles] = useState<RoleOption[] | null>(null);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [roleError, setRoleError] = useState<string | null>(null);
  const [assigningId, setAssigningId] = useState<string | null>(null);

  const canAccess = hasPageAccess(user, "admin.users");

  useEffect(() => {
    if (!canAccess) return;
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
  }, [canAccess]);

  // Opsi role untuk dropdown; 403 (tanpa admin.roles) -> tetap null dan
  // tabel memakai teks role biasa (halaman tidak ikut rusak).
  useEffect(() => {
    if (!canAccess) return;
    let cancelled = false;
    apiFetch<RoleOption[]>("/admin/roles")
      .then((rows) => {
        if (!cancelled) setRoles(rows.filter((r) => r.isActive));
      })
      .catch(() => {
        if (!cancelled) setRoles(null);
      });
    return () => {
      cancelled = true;
    };
  }, [canAccess]);

  async function assignRole(userId: string, role: string) {
    setAssigningId(userId);
    setRoleError(null);
    try {
      const updated = await apiFetch<AdminUserRow>(
        `/admin/users/${userId}/role`,
        {
          method: "PATCH",
          body: JSON.stringify({ role }),
        },
      );
      // Perbarui baris; note: role baru di JWT user tsb efektif setelah
      // refresh/login (kontrak stateless BE).
      setUsers(
        (prev) =>
          prev?.map((u) => (u.id === userId ? { ...u, role: updated.role } : u)) ??
          null,
      );
    } catch (err) {
      setRoleError(errorMessage(err, "Gagal mengubah role."));
    } finally {
      setAssigningId(null);
    }
  }

  if (authLoading) {
    return <p className="text-sm text-zinc-400">Memuat...</p>;
  }

  if (!canAccess) {
    return (
      <div className="max-w-xl">
        <h1 className="text-2xl font-semibold tracking-tight">Akses Ditolak</h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Halaman ini memerlukan permission &quot;Kelola User&quot;.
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
        Seluruh akun yang terdaftar. Ubah role dari dropdown - perubahan
        berlaku setelah user bersangkutan login ulang.
      </p>

      {error ? (
        <p role="alert" className="mt-4 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : null}
      {roleError ? (
        <p role="alert" className="mt-4 text-sm text-red-600 dark:text-red-400">
          {roleError}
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
                  <td className="px-4 py-3">
                    {u.role === "SUPERADMIN" ? (
                      <span className="inline-flex items-center gap-2">
                        {u.role}
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800 dark:bg-amber-900 dark:text-amber-200">
                          Terlindungi
                        </span>
                      </span>
                    ) : roles ? (
                      <select
                        value={u.role}
                        onChange={(e) => void assignRole(u.id, e.target.value)}
                        disabled={assigningId === u.id}
                        aria-label={`Ubah role ${u.name}`}
                        className="rounded-lg border border-zinc-300 bg-white px-2 py-1 text-sm disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900"
                      >
                        {!roles.some((r) => r.name === u.role) ? (
                          <option value={u.role}>{u.role}</option>
                        ) : null}
                        {roles.map((r) => (
                          <option key={r.id} value={r.name}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span>{u.role}</span>
                    )}
                  </td>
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
