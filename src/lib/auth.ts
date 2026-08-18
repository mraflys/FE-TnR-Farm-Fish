// Tipe + helper auth FE, dipakai halaman, sidebar, dan proxy guard.
// Nilai role harus sinkron dengan enum Role di BE (prisma/schema.prisma).

export type UserRole = "SUPERADMIN" | "ADMIN" | "USER";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export function canManageUsers(role: UserRole): boolean {
  return role === "SUPERADMIN" || role === "ADMIN";
}
