import type { InputHTMLAttributes } from "react";

// Input berlabel dengan styling konsisten (dipakai form login/register).
// Meneruskan semua atribut input biasa (type, required, autoComplete, ...).
const inputClass =
  "rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-900";

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

export default function FormField({ label, ...inputProps }: FormFieldProps) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {label}
      <input className={inputClass} {...inputProps} />
    </label>
  );
}
