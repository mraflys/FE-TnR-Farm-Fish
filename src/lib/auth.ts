// Tipe + helper auth FE, dipakai halaman, sidebar, dan proxy guard.
// Sejak RBAC dinamis (T5) role di BE adalah String (nama role) - bukan union
// enum lagi; otoritas akses = permission per-action dari /auth/me berbentuk
// "pageKey:ACTION" (mis. "admin.users:CREATE").

export type UserRole = string;

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  permissions: string[];
}

// Label aksi untuk UI (matriks permission). Kunci mirror enum PermissionAction
// BE; fallback aksi tak dikenal ditampilkan apa adanya.
export const ACTION_LABELS: Record<string, string> = {
  CREATE: "Buat",
  READ: "Baca",
  UPDATE: "Ubah",
  DELETE: "Hapus",
};

// Akses halaman = ada permission yang cocok dengan page key. Prefix-match:
// "admin.users" cocok dengan "admin.users" maupun "admin.users:CREATE" (bentuk
// per-action T5) - halaman lama dengan permission polos tetap tampil.
// SUPERADMIN selalu full akses. Fail-closed: permissions tidak ada (BE lama)
// -> ditolak; arah aman - UI menyembunyikan akses, BE tetap otoritas akhir.
export function hasPageAccess(user: AuthUser | null, pageKey: string): boolean {
  if (!user) return false;
  if (user.role === "SUPERADMIN") return true;
  return (
    Array.isArray(user.permissions) &&
    user.permissions.some(
      (p) => p === pageKey || p.startsWith(pageKey + ":"),
    )
  );
}

// Akses per-action (RBAC granular): permission eksplisit "pageKey:ACTION".
// SUPERADMIN full akses; fail-closed bila data permissions tidak ada.
export function hasPageAction(
  user: AuthUser | null,
  pageKey: string,
  action: string,
): boolean {
  if (!user) return false;
  if (user.role === "SUPERADMIN") return true;
  return (
    Array.isArray(user.permissions) &&
    user.permissions.includes(`${pageKey}:${action.toUpperCase()}`)
  );
}
