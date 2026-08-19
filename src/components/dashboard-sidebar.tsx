"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { apiFetch, errorMessage } from "@/lib/api-client";
import { hasPageAccess } from "@/lib/auth";
import { useAuthUser } from "@/lib/auth-context";

// Sidebar dashboard: menu dikelompokkan by permission page (RBAC dinamis T5,
// lihat hasPageAccess) - menu admin muncul hanya bila user punya permission
// halaman itu. Logout memanggil BE (revoke refresh token) lalu kembali ke
// login; bila panggilan gagal ditampilkan peringatan - menelan error =
// logout palsu (sesi server masih hidup).
export default function DashboardSidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading } = useAuthUser();
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  async function logout() {
    setLoggingOut(true);
    setLogoutError(null);
    try {
      await apiFetch("/auth/logout", { method: "POST" });
      router.replace("/login");
      router.refresh();
    } catch (err) {
      setLogoutError(errorMessage(err, "Gagal memutus sesi. Coba lagi."));
    } finally {
      setLoggingOut(false);
    }
  }

  const linkClass = (href: string) =>
    `block rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      pathname === href
        ? "bg-emerald-600 text-white"
        : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
    }`;

  // Menu admin per permission page (bukan role) - konsisten dengan proxy dan
  // halaman admin (satu sumber: hasPageAccess).
  const canUsers = hasPageAccess(user, "admin.users");
  const canRoles = hasPageAccess(user, "admin.roles");

  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950">
      <div className="border-b border-zinc-200 px-4 py-4 dark:border-zinc-800">
        <span className="font-semibold tracking-tight">TnR Farm Fish</span>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        <Link
          href="/dashboard"
          aria-current={pathname === "/dashboard" ? "page" : undefined}
          className={linkClass("/dashboard")}
        >
          Beranda
        </Link>
        <Link
          href="/dashboard/profile"
          aria-current={pathname === "/dashboard/profile" ? "page" : undefined}
          className={linkClass("/dashboard/profile")}
        >
          Profil
        </Link>
        {canUsers ? (
          <Link
            href="/dashboard/admin/users"
            aria-current={
              pathname === "/dashboard/admin/users" ? "page" : undefined
            }
            className={linkClass("/dashboard/admin/users")}
          >
            Kelola User
          </Link>
        ) : null}
        {canRoles ? (
          <Link
            href="/dashboard/admin/roles"
            aria-current={
              pathname === "/dashboard/admin/roles" ? "page" : undefined
            }
            className={linkClass("/dashboard/admin/roles")}
          >
            Kelola Role
          </Link>
        ) : null}
      </nav>

      {/* min-height tetap supaya footer tidak melompat saat profil dimuat */}
      <div className="flex min-h-[92px] flex-col justify-center gap-2 border-t border-zinc-200 px-4 py-4 dark:border-zinc-800">
        {logoutError ? (
          <p role="alert" className="text-xs text-red-600 dark:text-red-400">
            {logoutError}
          </p>
        ) : null}
        {loading ? (
          <p className="text-sm text-zinc-400">Memuat profil...</p>
        ) : user ? (
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{user.name}</p>
              <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                {user.role}
              </p>
            </div>
            <button
              type="button"
              onClick={logout}
              disabled={loggingOut}
              className="shrink-0 rounded-lg border border-zinc-300 px-2.5 py-1 text-xs font-medium transition-colors hover:border-red-400 hover:text-red-600 disabled:opacity-50 dark:border-zinc-700"
            >
              {loggingOut ? "Memutus..." : "Keluar"}
            </button>
          </div>
        ) : null}
      </div>
    </aside>
  );
}
