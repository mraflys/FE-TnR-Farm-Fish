"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { apiFetch, errorMessage } from "@/lib/api-client";
import { hasPageAccess, hasPageAction, type AuthUser } from "@/lib/auth";
import { useAuthUser } from "@/lib/auth-context";

// Kelola User + assign role (RBAC T5.1 per-action). Gate per aksi:
// baca daftar (READ), buat user (CREATE, form "Tambah User"), ubah role
// (UPDATE, dropdown), hapus (DELETE, tombol per baris). SUPERADMIN dan akun
// sendiri tidak bisa dihapus (proteksi BE + disembunyikan di UI). Guard FE
// hanya optimasi UX - otoritas akhir tetap BE.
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

// Penghitung request daftar user: fetch yang lebih baru menang. Mencegah
// fetch mount yang lambat menimpa daftar segar hasil create/delete.
let fetchSeq = 0;

export default function AdminUsersPage() {
  const { user, loading: authLoading } = useAuthUser();
  const [users, setUsers] = useState<AdminUserRow[] | null>(null);
  const [roles, setRoles] = useState<RoleOption[] | null>(null);
  // Awal true agar fetch pertama menampilkan "Memuat data..." tanpa perlu
  // setState sinkron di dalam effect (react-hooks/set-state-in-effect).
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [roleError, setRoleError] = useState<string | null>(null);
  const [assigningId, setAssigningId] = useState<string | null>(null);

  // Form tambah user (permission CREATE)
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Hapus user (permission DELETE)
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const canAccess = hasPageAccess(user, "admin.users");
  const canRead = hasPageAction(user, "admin.users", "read");
  const canCreate = hasPageAction(user, "admin.users", "create");
  const canUpdate = hasPageAction(user, "admin.users", "update");
  const canDelete = hasPageAction(user, "admin.users", "delete");

  function fetchUsers(cancelled?: () => boolean) {
    const seq = ++fetchSeq;
    // `!cancelled?.()`: true saat tidak ada cancel callback (pemanggil
    // event-handler) atau komponen masih mounted.
    apiFetch<AdminUserRow[]>("/admin/users")
      .then((rows) => {
        if (seq === fetchSeq && !cancelled?.()) setUsers(rows);
      })
      .catch((err) => {
        if (seq === fetchSeq && !cancelled?.())
          setError(errorMessage(err, "Gagal memuat data."));
      })
      .finally(() => {
        if (seq === fetchSeq && !cancelled?.()) setLoadingUsers(false);
      });
  }

  useEffect(() => {
    // hasPageAction("read") sudah mengimplikasikan hasPageAccess - gate ganda
    // redundant (canAccess tetap dipakai untuk blok "Akses Ditolak").
    if (!canRead) return;
    let cancelled = false;
    fetchUsers(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [canRead]);

  // Opsi role untuk dropdown; 403 (tanpa admin.roles) -> tetap null dan
  // tabel memakai teks role biasa (halaman tidak ikut rusak).
  useEffect(() => {
    if (!canRead) return;
    let cancelled = false;
    apiFetch<RoleOption[]>("/admin/roles")
      .then((rows) => {
        // SUPERADMIN tidak bisa di-assign lewat API (PROTECTED_ROLE) - jangan
        // tampilkan opsi yang dijamin ditolak BE.
        if (!cancelled)
          setRoles(rows.filter((r) => r.isActive && r.name !== "SUPERADMIN"));
      })
      .catch(() => {
        if (!cancelled) setRoles(null);
      });
    return () => {
      cancelled = true;
    };
  }, [canRead]);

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

  // Buat user oleh admin (role default USER; assign role tetap via dropdown).
  async function createUser(e: FormEvent) {
    e.preventDefault();
    setCreating(true);
    setFormError(null);
    try {
      await apiFetch<AdminUserRow>("/admin/users", {
        method: "POST",
        body: JSON.stringify({
          name: newName,
          email: newEmail,
          password: newPassword,
        }),
      });
      setNewName("");
      setNewEmail("");
      setNewPassword("");
      setShowCreateForm(false);
      fetchUsers();
    } catch (err) {
      setFormError(errorMessage(err, "Gagal membuat user."));
    } finally {
      setCreating(false);
    }
  }

  async function deleteUser(target: AdminUserRow) {
    if (
      !window.confirm(
        `Hapus user ${target.name} (${target.email})? Tindakan ini tidak dapat dibatalkan.`,
      )
    ) {
      return;
    }
    setDeletingId(target.id);
    setError(null);
    try {
      await apiFetch<AdminUserRow>(`/admin/users/${target.id}`, {
        method: "DELETE",
      });
      setUsers((prev) => prev?.filter((u) => u.id !== target.id) ?? null);
    } catch (err) {
      setError(errorMessage(err, "Gagal menghapus user."));
    } finally {
      setDeletingId(null);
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
    <div className="max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Kelola User</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Seluruh akun yang terdaftar. Ubah role dari dropdown - perubahan
            berlaku setelah user bersangkutan login ulang.
          </p>
        </div>
        {canCreate ? (
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
          >
            {showCreateForm ? "Tutup" : "Tambah User"}
          </button>
        ) : null}
      </div>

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

      {/* Form tambah user (hanya dengan permission CREATE) */}
      {showCreateForm ? (
        <form
          onSubmit={createUser}
          className="mt-4 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800"
        >
          <h2 className="text-sm font-semibold">Tambah User Baru</h2>
          {formError ? (
            <p
              role="alert"
              className="mt-2 text-sm text-red-600 dark:text-red-400"
            >
              {formError}
            </p>
          ) : null}
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="text-zinc-600 dark:text-zinc-400">Nama</span>
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                maxLength={100}
                required
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
              />
            </label>
            <label className="block text-sm">
              <span className="text-zinc-600 dark:text-zinc-400">Email</span>
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                maxLength={255}
                required
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
              />
            </label>
          </div>
          <label className="mt-3 block text-sm">
            <span className="text-zinc-600 dark:text-zinc-400">Password</span>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={8}
              maxLength={128}
              required
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
            />
            <span className="mt-1 block text-xs text-zinc-500 dark:text-zinc-400">
              Minimal 8 karakter, kombinasi huruf kecil, huruf besar, dan
              angka.
            </span>
          </label>
          <button
            type="submit"
            disabled={creating}
            className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
          >
            {creating ? "Menyimpan..." : "Buat User"}
          </button>
        </form>
      ) : null}

      {/* Punya permission lain di halaman ini tapi bukan Baca: daftar tidak
          bisa dimuat (BE butuh admin.users:READ untuk GET) - notice pengganti
          seluruh chain (loading tidak pernah selesai untuk user tsb). */}
      {!canRead ? (
        <p className="mt-6 text-sm text-zinc-500 dark:text-zinc-400">
          Anda memiliki permission lain di halaman ini, tetapi tidak
          &quot;Baca&quot; - daftar user tidak dapat ditampilkan.
        </p>
      ) : loadingUsers ? (
        <p className="mt-6 text-sm text-zinc-400">Memuat data...</p>
      ) : users && users.length === 0 ? (
        <p className="mt-6 text-sm text-zinc-500 dark:text-zinc-400">
          Belum ada user terdaftar.
        </p>
      ) : users ? (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-zinc-200 dark:border-zinc-800">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
              <tr>
                <th className="px-4 py-3 font-medium">Nama</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Status</th>
                {canDelete ? (
                  <th className="px-4 py-3 font-medium">Aksi</th>
                ) : null}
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
                    ) : canUpdate && roles ? (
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
                    ) : canUpdate ? (
                      // roles null = gagal dimuat atau tanpa admin.roles:READ
                      // (ditelan 403) - beri tahu pengguna kenapa dropdown
                      // hilang, jangan senyap.
                      <span title="Dropdown role memerlukan permission &quot;Kelola Role&quot; (Baca)">
                        {u.role}
                      </span>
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
                  {canDelete ? (
                    <td className="px-4 py-3">
                      {u.role !== "SUPERADMIN" && u.id !== user?.id ? (
                        <button
                          type="button"
                          onClick={() => void deleteUser(u)}
                          disabled={deletingId === u.id}
                          aria-label={`Hapus user ${u.name}`}
                          className="rounded-lg border border-red-300 px-2.5 py-1 text-xs font-medium text-red-600 transition-colors hover:bg-red-600 hover:text-white disabled:opacity-50 dark:border-red-800 dark:text-red-400"
                        >
                          {deletingId === u.id ? "Menghapus..." : "Hapus"}
                        </button>
                      ) : (
                        <span className="text-xs text-zinc-400">
                          {u.id === user?.id ? "Akun sendiri" : "Terlindungi"}
                        </span>
                      )}
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
