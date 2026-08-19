"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch, errorMessage } from "@/lib/api-client";
import FormField from "@/components/form-field";
import GoogleLoginButton from "@/components/google-login-button";

// Registrasi manual. Setelah berhasil langsung diarahkan ke halaman login
// (registrasi tidak auto-login; admin/user biasa role USER).
export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== confirm) {
      setError("Konfirmasi password tidak sama.");
      return;
    }
    if (password.length < 8) {
      setError("Password minimal 8 karakter.");
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch("/auth/register", {
        method: "POST",
        body: JSON.stringify({ name, email, password }),
      });
      router.push("/login?registered=1");
    } catch (err) {
      setError(errorMessage(err, "Terjadi kesalahan, coba lagi."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-semibold tracking-tight">Daftar</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Buat akun untuk mulai menggunakan TnR Farm Fish.
        </p>

        <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
          <FormField
            label="Nama"
            type="text"
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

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
            autoComplete="new-password"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {/* Tanpa minLength: kecocokan dengan password (yang sudah minLength 8)
              dijamin oleh cek `password !== confirm` di submit */}
          <FormField
            label="Konfirmasi Password"
            type="password"
            required
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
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
            {submitting ? "Memproses..." : "Daftar"}
          </button>
        </form>

        {/* Google = daftar + langsung masuk (akun dibuat otomatis di BE saat
            login Google pertama kali) */}
        <GoogleLoginButton label="Daftar dengan Google" />

        <p className="mt-6 text-center text-sm text-zinc-600 dark:text-zinc-400">
          Sudah punya akun?{" "}
          <Link
            href="/login"
            className="font-medium text-emerald-600 hover:underline dark:text-emerald-400"
          >
            Masuk
          </Link>
        </p>
      </div>
    </main>
  );
}
