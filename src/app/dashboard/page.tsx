"use client";

import { useAuthUser } from "@/lib/auth-context";

// Beranda dashboard: sapaan + ringkasan akun. Modul bisnis (kolam, keuangan,
// laporan) menyusul di fase berikutnya.
export default function DashboardPage() {
  const { user, loading, error } = useAuthUser();

  if (loading) {
    return <p className="text-sm text-zinc-400">Memuat...</p>;
  }

  if (error) {
    return (
      <p role="alert" className="text-sm text-red-600 dark:text-red-400">
        {error}
      </p>
    );
  }

  if (!user) return null;

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-semibold tracking-tight">
        Selamat datang, {user.name}
      </h1>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        Modul manajemen bisnis akan tersedia di fase berikutnya.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
            Nama
          </p>
          <p className="mt-1 font-medium">{user.name}</p>
        </div>
        <div className="rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
            Email
          </p>
          <p className="mt-1 break-all font-medium">{user.email}</p>
        </div>
        <div className="rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
            Role
          </p>
          <p className="mt-1 font-medium">{user.role}</p>
        </div>
      </div>
    </div>
  );
}
