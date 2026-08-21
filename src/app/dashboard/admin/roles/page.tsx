"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { apiFetch, errorMessage } from "@/lib/api-client";
import { ACTION_LABELS, hasPageAccess, hasPageAction } from "@/lib/auth";
import { useAuthUser } from "@/lib/auth-context";

// Kelola Role + permission per-action (RBAC T5.1): matriks halaman x aksi
// (CREATE/READ/UPDATE/DELETE). Gate: permission "admin.roles" (guard BE +
// cek di halaman, FE hanya optimasi UX); form buat butuh CREATE, edit butuh
// UPDATE. Role tidak bisa dihapus - hanya dinonaktifkan; SUPERADMIN read-only
// (full akses by design, tidak bisa dinonaktifkan). Perubahan permission
// berlaku langsung tanpa refresh (invalidasi cache RBAC di BE).
interface RoleRow {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  isSystem: boolean;
  userCount: number;
  permissions: Array<{ pageKey: string; actions: string[] }>;
  createdAt: string;
}

interface PageOption {
  key: string;
  label: string;
  actions: string[];
}

// Matriks checkbox halaman x aksi, dipakai form tambah role dan draft edit
// per role (satu implementasi, dua konteks).
function ActionMatrix({
  pages,
  value,
  onToggle,
  disabled,
}: {
  pages: PageOption[];
  value: Record<string, string[]>;
  onToggle: (pageKey: string, action: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-2">
      {pages.map((p) => (
        <div key={p.key}>
          <p className="text-sm font-medium">{p.label}</p>
          <div className="mt-1 flex flex-wrap gap-4">
            {p.actions.map((action) => (
              <label
                key={action}
                className="flex items-center gap-2 text-sm"
              >
                <input
                  type="checkbox"
                  checked={(value[p.key] ?? []).includes(action)}
                  onChange={() => onToggle(p.key, action)}
                  disabled={disabled}
                  className="rounded border-zinc-300"
                />
                {ACTION_LABELS[action] ?? action}
              </label>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// Ringkasan akses role -> "Kelola User (Baca, Ubah)"
function accessSummary(
  permissions: RoleRow["permissions"],
  pageLabel: (key: string) => string,
): string {
  if (permissions.length === 0) return "Tanpa akses halaman";
  return `Akses: ${permissions
    .map(
      (perm) =>
        `${pageLabel(perm.pageKey)} (${perm.actions
          .map((a) => ACTION_LABELS[a] ?? a)
          .join(", ")})`,
    )
    .join("; ")}`;
}

// permissions grouped (dari BE) -> peta pageKey -> actions untuk draft matrix
function actionsOf(role: RoleRow): Record<string, string[]> {
  return Object.fromEntries(
    role.permissions.map((perm) => [perm.pageKey, perm.actions]),
  );
}

export default function AdminRolesPage() {
  const { user, loading: authLoading } = useAuthUser();
  const [roles, setRoles] = useState<RoleRow[] | null>(null);
  const [pages, setPages] = useState<PageOption[]>([]);
  // Awal true agar fetch pertama menampilkan "Memuat data..." tanpa perlu
  // setState sinkron di dalam effect (react-hooks/set-state-in-effect).
  const [loading, setLoading] = useState(true);
  // Katalog halaman: state terpisah agar pesan error tidak tampil saat masih
  // loading (form create di-disable sampai katalog siap - mencegah role
  // tersimpan tanpa permission).
  const [pagesLoading, setPagesLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form tambah role (draft pageKey -> aksi)
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [createActions, setCreateActions] = useState<Record<string, string[]>>(
    {},
  );
  const [saving, setSaving] = useState(false);

  // Draft permission per role (checkbox lalu Simpan)
  const [draftActions, setDraftActions] = useState<
    Record<string, Record<string, string[]>>
  >({});
  const [savingKeys, setSavingKeys] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const canAccess = hasPageAccess(user, "admin.roles");
  const canRead = hasPageAction(user, "admin.roles", "read");
  const canCreate = hasPageAction(user, "admin.roles", "create");
  const canUpdate = hasPageAction(user, "admin.roles", "update");

  function refreshRoles(cancelled: () => boolean) {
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
    // hasPageAction("read") sudah mengimplikasikan hasPageAccess - gate ganda
    // redundant (canAccess tetap dipakai untuk blok "Akses Ditolak").
    if (!canRead) return;
    let cancelled = false;
    refreshRoles(() => cancelled);
    apiFetch<PageOption[]>("/admin/roles/pages")
      .then((rows) => {
        if (!cancelled) {
          setPages(rows);
          setPagesLoading(false);
        }
      })
      .catch(() => {
        // Katalog statis BE; gagal -> pesan error + form create di-disable
        // (mencegah role tersimpan tanpa permission).
        if (!cancelled) setPagesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [canRead]);

  // Draft di-seed dari permission role yang sedang dirender (actionsOf) saat
  // pertama kali diedit - kalau di-seed kosong, satu klik checkbox lalu Simpan
  // mengirim PATCH replace-all yang menghapus seluruh permission lain (wipe).
  // Toggle murni satu checkbox pada record pageKey -> actions (dipakai draft
  // edit dan form create).
  function toggleAction(
    current: Record<string, string[]>,
    pageKey: string,
    action: string,
  ): Record<string, string[]> {
    const list = current[pageKey] ?? [];
    return {
      ...current,
      [pageKey]: list.includes(action)
        ? list.filter((a) => a !== action)
        : [...list, action],
    };
  }

  // Draft di-seed dari permission role yang sedang dirender (actionsOf) saat
  // pertama kali diedit - kalau di-seed kosong, satu klik checkbox lalu Simpan
  // mengirim PATCH replace-all yang menghapus seluruh permission lain (wipe).
  function toggleDraftAction(role: RoleRow, pageKey: string, action: string) {
    setDraftActions((prev) => ({
      ...prev,
      [role.id]: toggleAction(
        prev[role.id] ?? actionsOf(role),
        pageKey,
        action,
      ),
    }));
  }

  function toggleCreateAction(pageKey: string, action: string) {
    setCreateActions((prev) => toggleAction(prev, pageKey, action));
  }

  // Draft -> body PATCH: item kosong dibuang (aksi tidak dicentang = tidak
  // diberikan). BE menerima [] untuk mencabut semua permission.
  function draftToPermissions(
    draft: Record<string, string[]> | undefined,
  ): Array<{ pageKey: string; actions: string[] }> {
    return Object.entries(draft ?? {})
      .filter(([, actions]) => actions.length > 0)
      .map(([pageKey, actions]) => ({ pageKey, actions }));
  }

  async function savePermissions(role: RoleRow) {
    setSavingKeys(role.id);
    setError(null);
    try {
      await apiFetch<RoleRow>(`/admin/roles/${role.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          permissions: draftToPermissions(draftActions[role.id]),
        }),
      });
      setDraftActions((prev) => {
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
          permissions: draftToPermissions(createActions),
        }),
      });
      setName("");
      setDescription("");
      setCreateActions({});
      refreshRoles(() => false);
    } catch (err) {
      setError(errorMessage(err, "Gagal membuat role."));
    } finally {
      setSaving(false);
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
        Buat role baru dan atur permission tiap halaman (Buat/Baca/Ubah/Hapus).
        Perubahan berlaku langsung; role tidak bisa dihapus, hanya
        dinonaktifkan.
      </p>

      {error ? (
        <p role="alert" className="mt-4 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : null}

      {/* Form tambah role (butuh permission CREATE) */}
      {canCreate ? (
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
                Permission (halaman x aksi)
              </legend>
              <div className="mt-2">
                <ActionMatrix
                  pages={rolePages}
                  value={createActions}
                  onToggle={toggleCreateAction}
                  disabled={saving}
                />
              </div>
            </fieldset>
          ) : pagesLoading ? null : (
            <p className="mt-3 text-xs text-amber-600 dark:text-amber-400">
              Katalog halaman gagal dimuat - muat ulang halaman untuk mengatur
              permission. Role yang dibuat sekarang akan tersimpan tanpa
              permission.
            </p>
          )}
          <button
            type="submit"
            disabled={saving || rolePages.length === 0}
            className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
          >
            {saving ? "Menyimpan..." : "Buat Role"}
          </button>
        </form>
      ) : (
        <p className="mt-4 text-sm text-zinc-500 dark:text-zinc-400">
          Anda tidak memiliki izin membuat role.
        </p>
      )}

      {/* Punya permission lain di halaman ini tapi bukan Baca: daftar tidak
          bisa dimuat (BE butuh admin.roles:READ untuk GET) - notice pengganti
          seluruh chain (loading tidak pernah selesai untuk user tsb). */}
      {!canRead ? (
        <p className="mt-6 text-sm text-zinc-500 dark:text-zinc-400">
          Anda memiliki permission lain di halaman ini, tetapi tidak
          &quot;Baca&quot; - daftar role tidak dapat ditampilkan.
        </p>
      ) : loading ? (
        <p className="mt-6 text-sm text-zinc-400">Memuat data...</p>
      ) : roles && roles.length === 0 ? (
        <p className="mt-6 text-sm text-zinc-500 dark:text-zinc-400">
          Belum ada role.
        </p>
      ) : roles ? (
        <div className="mt-6 space-y-3">
          {roles.map((r) => {
            const editing = draftActions[r.id] !== undefined;
            const draftValue = editing
              ? draftActions[r.id]
              : actionsOf(r);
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
                  {!r.isSystem && canUpdate ? (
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
                    <div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        Permission role ini informatif saja - SUPERADMIN selalu
                        dapat mengakses semua halaman.
                      </p>
                      <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-300">
                        {rolePages.length > 0
                          ? accessSummary(
                              rolePages.map((p) => ({
                                pageKey: p.key,
                                actions: p.actions,
                              })),
                              pageLabel,
                            )
                          : "Akses penuh ke semua halaman (katalog tidak dimuat)"}
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
                      <ActionMatrix
                        pages={rolePages}
                        value={draftValue}
                        onToggle={(pk, a) => toggleDraftAction(r, pk, a)}
                        disabled={!canUpdate || savingKeys === r.id}
                      />
                      {editing && canUpdate ? (
                        <button
                          type="button"
                          onClick={() => void savePermissions(r)}
                          disabled={savingKeys === r.id}
                          className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
                        >
                          {savingKeys === r.id ? "Menyimpan..." : "Simpan"}
                        </button>
                      ) : (
                        <span className="text-xs text-zinc-500 dark:text-zinc-400">
                          {accessSummary(r.permissions, pageLabel)}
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
