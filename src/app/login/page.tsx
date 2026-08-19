"use client";

import { FormEvent, Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { apiFetch, errorMessage } from "@/lib/api-client";
import FormField from "@/components/form-field";
import GoogleLoginButton from "@/components/google-login-button";

// Halaman login: email+password (POST /auth/login -> cookie httpOnly diatur
// BE) atau Google OAuth (navigasi penuh, bukan fetch, agar Set-Cookie
// diterapkan untuk origin ini).
export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const registered = searchParams.get("registered") === "1";

  // ?from= dipasang proxy.ts saat pengunjung belum login; hanya path relatif
  // internal yang dihormati (hindari open redirect ke host lain).
  const rawFrom = searchParams.get("from");
  const from = rawFrom?.startsWith("/") && !rawFrom.startsWith("//") ? rawFrom : null;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await apiFetch("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      router.push(from ?? "/dashboard");
      router.refresh();
    } catch (err) {
      setError(errorMessage(err, "Terjadi kesalahan, coba lagi."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-semibold tracking-tight">Masuk</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Lanjutkan ke dashboard TnR Farm Fish.
        </p>

        {/* Banner "registrasi sukses" hanya tampil saat belum ada error baru */}
        {registered && !error ? (
          <p className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
            Akun berhasil dibuat. Silakan masuk.
          </p>
        ) : null}

        <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
          <FormField
            label="Email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <FormField
            label="Password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {error ? (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-500 disabled:opacity-50"
          >
            {submitting ? "Memproses..." : "Masuk"}
          </button>
        </form>

        <GoogleLoginButton />

        <p className="mt-6 text-center text-sm text-zinc-600 dark:text-zinc-400">
          Belum punya akun?{" "}
          <Link href="/register" className="font-medium text-emerald-600 hover:underline dark:text-emerald-400">
            Daftar
          </Link>
        </p>
      </div>
    </main>
  );
}
