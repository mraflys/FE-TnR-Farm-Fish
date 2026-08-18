"use client";

import { useAuthUser } from "@/lib/auth-context";

// Profil akun: data dibaca dari /auth/me (single source of truth = BE).
export default function ProfilePage() {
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

  const rows: Array<{ label: string; value: string }> = [
    { label: "Nama", value: user.name },
    { label: "Email", value: user.email },
    { label: "Role", value: user.role },
    { label: "ID Akun", value: user.id },
  ];

  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-semibold tracking-tight">Profil</h1>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        Informasi akun Anda.
      </p>

      <dl className="mt-8 divide-y divide-zinc-200 rounded-2xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-4 px-5 py-4"
          >
            <dt className="text-sm text-zinc-500 dark:text-zinc-400">
              {row.label}
            </dt>
            <dd className="break-all text-sm font-medium">{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
