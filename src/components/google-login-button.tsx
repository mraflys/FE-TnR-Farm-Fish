"use client";

// Tombol login/daftar Google. Navigasi PENUH (bukan fetch) ke /api/auth/google
// (rewrite ke BE) supaya Set-Cookie httpOnly dari BE diterapkan untuk origin
// ini. Dipakai di halaman login dan register.
//
// Hanya dirender bila NEXT_PUBLIC_GOOGLE_ENABLED=true - tanpa credential OAuth
// terdaftar di BE, tombol ini mati (endpoint error "unknown strategy").
export default function GoogleLoginButton({ label }: { label?: string }) {
  if (process.env.NEXT_PUBLIC_GOOGLE_ENABLED !== "true") return null;

  return (
    <>
      <div className="my-5 flex items-center gap-3 text-xs text-zinc-400">
        <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
        atau
        <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
      </div>

      <a
        href="/api/auth/google"
        className="block rounded-lg border border-zinc-300 px-4 py-2 text-center text-sm font-medium transition-colors hover:border-zinc-500 dark:border-zinc-700 dark:hover:border-zinc-400"
      >
        {label ?? "Masuk dengan Google"}
      </a>
    </>
  );
}
