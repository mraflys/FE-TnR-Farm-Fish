"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { apiFetch, errorMessage } from "@/lib/api-client";
import { hasPageAccess, type AuthUser } from "@/lib/auth";
import { useAuthUser } from "@/lib/auth-context";

// Kelola Role + permission page (RBAC T5). Gate: permission "admin.roles"
// (guard BE + cek di halaman, FE hanya optimasi UX). Role tidak bisa
// dihapus - hanya dinonaktifkan; SUPERADMIN read-only (full akses by design,
// tidak bisa dinonaktifkan). Perubahan permission berlaku langsung tanpa
// refresh (invalidasi cache RBAC di BE).
interface RoleRow {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  isSystem: boolean;
  userCount: number;
  pageKeys: string[];
  createdAt: string;
}

interface PageOption {
  key: string;
  label: string;
}

export default function AdminRolesPage() {
  const { user, loading: authLoading } = useAuthUser();
  const [roles, setRoles] = useState<RoleRow[] | null>(null);
  const [pages, setPages] = useState<PageOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form tambah role
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  // Draft permission per role (checkbox lalu Simpan)
  const [draftKeys, setDraftKeys] = useState<Record<string, string[]>>({});
  const [savingKeys, setSavingKeys] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const canAccess = hasPageAccess(user, "admin.roles");

  function refreshRoles(cancelled: () => boolean) {
    setLoading(true);
    apiFetch<RoleRow[]>("/admin/roles")
      .then((rows) => {
        if (!cancelled()) setRoles(rows);
      })
      .catch((err) => {
        if (!cancelled()) setError(errorMessage(err, "Gagal memuat role."));
      })
      .finally(() => {
        if (!cancelled()) setLoading(false);
      });
  }

  useEffect(() => {
    if (!canAccess) return;
    let cancelled = false;
    refreshRoles(() => cancelled);
    apiFetch<PageOption[]>("/admin/roles/pages")
      .then((rows) => {
        if (!cancelled) setPages(rows);
      })
      .catch(() => {
        // Katalog statis BE; gagal -> form tanpa checkbox (tetap bisa create)
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canAccess]);

  function toggleDraft(roleId: string, pageKey: string) {
    setDraftKeys((prev) => {
      const current = prev[roleId] ?? [];
      const next = current.includes(pageKey)
        ? current.filter((k) => k !== pageKey)
        : [...current, pageKey];
      return { ...prev, [roleId]: next };
    });
  }

  async function savePageKeys(role: RoleRow) {
    setSavingKeys(role.id);
    setError(null);
    try {
      await apiFetch<RoleRow>(`/admin/roles/${role.id}`, {
        method: "PATCH",
        body: JSON.stringify({ pageKeys: draftKeys[role.id] ?? role.pageKeys }),
      });
      setDraftKeys((prev) => {
        const next = { ...prev };
        delete next[role.id];
        return next;
      });
      refreshRoles(() => false);
    } catch (err) {
      setError(errorMessage(err, "Gagal menyimpan permission."));
    } finally {
      setSavingKeys(null);
    }
  }

  async function toggleActive(role: RoleRow) {
    setTogglingId(role.id);
    setError(null);
    try {
      await apiFetch<RoleRow>(`/admin/roles/${role.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !role.isActive }),
      });
      refreshRoles(() => false);
    } catch (err) {
      setError(errorMessage(err, "Gagal mengubah status role."));
    } finally {
      setTogglingId(null);
    }
  }

  async function createRole(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await apiFetch<RoleRow>("/admin/roles", {
        method: "POST",
        body: JSON.stringify({
          name,
          description: description || undefined,
          pageKeys: selectedKeys,
        }),
      });
      setName("");
      setDescription("");
      setSelectedKeys([]);
      refreshRoles(() => false);
    } catch (err) {
      setError(errorMessage(err, "Gagal membuat role."));
    } finally {
      setSaving(false);
    }
  }

  function toggleCreateKey(pageKey: string) {
    setSelectedKeys((prev) =>
      prev.includes(pageKey)
        ? prev.filter((k) => k !== pageKey)
        : [...prev, pageKey],
    );
  }

  if (authLoading) {
    return <p className="text-sm text-zinc-400">Memuat...</p>;
  }

  if (!canAccess) {
    return (
      <div className="max-w-xl">
        <h1 className="text-2xl font-semibold tracking-tight">Akses Ditolak</h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Halaman ini memerlukan permission &quot;Kelola Role&quot;.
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

  const rolePages = pages.length > 0 ? pages : [];
  const pageLabel = (key: string) =>
    pages.find((p) => p.key === key)?.label ?? key;

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-semibold tracking-tight">Kelola Role</h1>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        Buat role baru dan atur halaman yang boleh diakses. Perubahan
        permission berlaku langsung; role tidak bisa dihapus, hanya
        dinonaktifkan.
      </p>

      {error ? (
        <p role="alert" className="mt-4 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : null}

      {/* Form tambah role */}
      <form
        onSubmit={createRole}
        className="mt-6 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800"
      >
        <h2 className="text-sm font-semibold">Tambah Role Baru</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="text-zinc-600 dark:text-zinc-400">
              Nama role (huruf besar)
            </span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value.toUpperCase())}
              placeholder="CONTOH: MANAJER"
              required
              pattern="[A-Z][A-Z0-9_]{1,31}"
              title="2-32 karakter huruf besar, angka, atau underscore"
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
            />
          </label>
          <label className="block text-sm">
            <span className="text-zinc-600 dark:text-zinc-400">Deskripsi</span>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={200}
              placeholder="Opsional"
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
            />
          </label>
        </div>
        {rolePages.length > 0 ? (
          <fieldset className="mt-3">
            <legend className="text-sm text-zinc-600 dark:text-zinc-400">
              Akses halaman
            </legend>
            <div className="mt-1 flex flex-wrap gap-3">
              {rolePages.map((p) => (
                <label
                  key={p.key}
                  className="flex items-center gap-2 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={selectedKeys.includes(p.key)}
                    onChange={() => toggleCreateKey(p.key)}
                    className="rounded border-zinc-300"
                  />
                  {p.label}
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}
        <button
          type="submit"
          disabled={saving}
          className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
        >
          {saving ? "Menyimpan..." : "Buat Role"}
        </button>
      </form>

      {/* Daftar role */}
      {loading ? (
        <p className="mt-6 text-sm text-zinc-400">Memuat data...</p>
      ) : roles && roles.length === 0 ? (
        <p className="mt-6 text-sm text-zinc-500 dark:text-zinc-400">
          Belum ada role.
        </p>
      ) : roles ? (
        <div className="mt-6 space-y-3">
          {roles.map((r) => {
            const editing = draftKeys[r.id] !== undefined;
            const currentKeys = editing ? draftKeys[r.id] : r.pageKeys;
            return (
              <div
                key={r.id}
                className="rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800"
              >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <h2 className="text-sm font-semibold">{r.name}</h2>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      r.isActive
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200"
                        : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                    }`}
                  >
                    {r.isActive ? "Aktif" : "Nonaktif"}
                  </span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    {r.userCount} user
                  </span>
                  {r.isSystem ? (
                    <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                      Bawaan
                    </span>
                  ) : null}
                  {r.name === "SUPERADMIN" ? (
                    <span className="text-xs text-amber-600 dark:text-amber-400">
                      Full akses, tidak dapat dinonaktifkan
                    </span>
                  ) : null}
                  {r.name !== "SUPERADMIN" ? (
                    <button
                      type="button"
                      onClick={() => void toggleActive(r)}
                      disabled={togglingId === r.id}
                      className="ml-auto rounded-lg border border-zinc-300 px-2.5 py-1 text-xs font-medium transition-colors hover:border-emerald-500 hover:text-emerald-600 disabled:opacity-50 dark:border-zinc-700"
                    >
                      {togglingId === r.id
                        ? "Menyimpan..."
                        : r.isActive
                          ? "Nonaktifkan"
                          : "Aktifkan"}
                    </button>
                  ) : null}
                </div>
                {r.description ? (
                  <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                    {r.description}
                  </p>
                ) : null}
                <div className="mt-3 border-t border-zinc-100 pt-3 dark:border-zinc-900">
                  {r.name === "SUPERADMIN" ? (
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Permission role ini informatif saja - SUPERADMIN selalu
                      dapat mengakses semua halaman.
                    </p>
                  ) : (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                      <div className="flex flex-wrap gap-3">
                        {rolePages.map((p) => (
                          <label
                            key={p.key}
                            className="flex items-center gap-2 text-sm"
                          >
                            <input
                              type="checkbox"
                              checked={currentKeys.includes(p.key)}
                              onChange={() => toggleDraft(r.id, p.key)}
                              disabled={savingKeys === r.id}
                              className="rounded border-zinc-300"
                            />
                            {p.label}
                          </label>
                        ))}
                      </div>
                      {editing ? (
                        <button
                          type="button"
                          onClick={() => void savePageKeys(r)}
                          disabled={savingKeys === r.id}
                          className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
                        >
                          {savingKeys === r.id ? "Menyimpan..." : "Simpan"}
                        </button>
                      ) : (
                        <span className="text-xs text-zinc-400">
                          {r.pageKeys.length === 0
                            ? "Tanpa akses halaman"
                            : `Akses: ${r.pageKeys.map(pageLabel).join(", ")}`}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
