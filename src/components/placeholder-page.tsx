import Link from "next/link";

// Skeleton halaman placeholder seragam (T1); halaman final di T2
interface PlaceholderPageProps {
  title: string;
  description: string;
  backHref?: string;
}

export default function PlaceholderPage({
  title,
  description,
  backHref,
}: PlaceholderPageProps) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="text-zinc-600 dark:text-zinc-400">{description}</p>
      {backHref ? (
        <Link href={backHref} className="text-sm underline">
          Kembali ke beranda
        </Link>
      ) : null}
    </main>
  );
}
