import Link from "next/link";

// Landing page - placeholder T1, versi final di T2
export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-24 text-center">
      <h1 className="max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">
        TnR Farm Fish
      </h1>
      <p className="max-w-md text-lg text-zinc-600 dark:text-zinc-400">
        Manajemen bisnis farm & fish dalam satu platform. (Landing page final
        akan diisi di T2)
      </p>
      <div className="flex gap-4">
        <Link
          href="/login"
          className="rounded-full bg-zinc-900 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          Masuk
        </Link>
        <Link
          href="/register"
          className="rounded-full border border-zinc-300 px-6 py-3 text-sm font-medium transition-colors hover:border-zinc-500 dark:border-zinc-700 dark:hover:border-zinc-400"
        >
          Daftar
        </Link>
      </div>
    </main>
  );
}
