// Tipe + helper auth FE, dipakai halaman, sidebar, dan proxy guard.
// Sejak RBAC dinamis (T5) role di BE adalah String (nama role) - bukan union
// enum lagi; otoritas akses halaman = permission page dari /auth/me.

export type UserRole = string;

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  permissions: string[];
}

// Akses halaman = permission page ada di daftar. Page key mirror dari katalog
// BE (src/rbac/page-catalog.ts): admin.users / admin.roles. SUPERADMIN selalu
// full akses. Fail-closed: permissions tidak ada (BE lama) -> ditolak; arah
// aman - UI menyembunyikan akses, BE tetap otoritas akhir.
export function hasPageAccess(user: AuthUser | null, pageKey: string): boolean {
  if (!user) return false;
  if (user.role === "SUPERADMIN") return true;
  return Array.isArray(user.permissions) && user.permissions.includes(pageKey);
}
