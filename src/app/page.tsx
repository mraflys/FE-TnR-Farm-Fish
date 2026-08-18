import Link from "next/link";

// Landing page - halaman publik pertama pengunjung.
// Server component murni: tidak ada data dinamis.
const FEATURES = [
  {
    title: "Manajemen Budidaya",
    description:
      "Catat kolam, tambak, dan kandang dalam satu tempat. Pantau siklus budidaya dari tebar hingga panen.",
  },
  {
    title: "Keuangan Usaha",
    description:
      "Lacak pemasukan dan pengeluaran harian, modal, dan keuntungan tiap komoditas tanpa spreadsheet rumit.",
  },
  {
    title: "Laporan Otomatis",
    description:
      "Ringkasan performa usaha disusun otomatis: produksi, stok, penjualan, dan laba dalam sekejap.",
  },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-5">
        <span className="text-lg font-semibold tracking-tight">
          TnR Farm Fish
        </span>
        <nav className="flex items-center gap-3">
          <Link
            href="/login"
            className="rounded-full px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
          >
            Masuk
          </Link>
          <Link
            href="/register"
            className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-500"
          >
            Daftar
          </Link>
        </nav>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-4xl px-6 pb-20 pt-16 text-center sm:pt-24">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            Kelola usaha farm &amp; fish{" "}
            <span className="text-emerald-600 dark:text-emerald-400">
              dalam satu platform
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-zinc-600 dark:text-zinc-400">
            TnR Farm Fish membantu Anda mencatat budidaya, keuangan, dan
            laporan usaha secara rapi dan terpusat.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              href="/register"
              className="rounded-full bg-emerald-600 px-7 py-3 text-sm font-medium text-white transition-colors hover:bg-emerald-500"
            >
              Mulai Sekarang
            </Link>
            <Link
              href="/login"
              className="rounded-full border border-zinc-300 px-7 py-3 text-sm font-medium transition-colors hover:border-zinc-500 dark:border-zinc-700 dark:hover:border-zinc-400"
            >
              Sudah Punya Akun
            </Link>
          </div>
        </section>

        {/* Fitur */}
        <section className="mx-auto max-w-5xl px-6 pb-24">
          <h2 className="text-center text-2xl font-semibold tracking-tight">
            Kenapa TnR Farm Fish?
          </h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-3">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="rounded-2xl border border-zinc-200 p-6 dark:border-zinc-800"
              >
                <h3 className="font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                  {f.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-3xl px-6 pb-24 text-center">
          <p className="text-xl font-medium">
            Siap mengelola usaha dengan lebih tertata?
          </p>
          <Link
            href="/register"
            className="mt-5 inline-block rounded-full bg-emerald-600 px-7 py-3 text-sm font-medium text-white transition-colors hover:bg-emerald-500"
          >
            Buat Akun Gratis
          </Link>
        </section>
      </main>

      <footer className="border-t border-zinc-200 py-6 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
        TnR Farm Fish - Manajemen usaha farm &amp; fish
      </footer>
    </div>
  );
}
