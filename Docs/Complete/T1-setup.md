# T1 - Setup Next.js (FE) - Selesai

| Field | Nilai |
|---|---|
| Tanggal | 2026-08-18 |
| Status | Selesai (committed: 22a6d48 di branch main) |
| Rencana | Docs/Phase 1/tasks/01-setup-nestjs-nextjs.md (subtask 1.4) |

## Ringkasan

- Next.js 16.3 (App Router + TypeScript + Tailwind 4 + Turbopack) di-scaffold ke folder repo yang sudah ada (.git dipertahankan).
- Konfigurasi: metadata title "TnR Farm Fish", lang id.
- next.config.ts: rewrites `/api/:path*` -> BE (`BACKEND_URL`, default http://localhost:4000).
- API client: src/lib/api-client.ts (fetch wrapper, error ternormalisasi ApiError, credentials include).
- Halaman placeholder (final di T2): / (landing sederhana dengan CTA), /login, /register, /dashboard.
- Script `typecheck` (tsc --noEmit) ditambahkan.
- CI: GitHub Actions (lint, typecheck, build) di .github/workflows/ci.yml.
- Folder Docs/ + Docs/Complete/ sesuai konvensi.

## Catatan Git History

- Repo awal: `99c8ff8` (README saja, = origin/main). Scaffold create-next-app jadi commit terpisah di branch `master` (riwayat tidak terhubung).
- T1 di-commit di master (`da43217`), lalu `git merge --allow-unrelated-histories -X theirs` ke `main` (merge `22a6d48`), branch master dihapus. `origin/main` tetap bisa fast-forward saat push.
- Working tree sempat kacau karena checkout antar branch dengan stash: file scaffold hilang dari disk, tsconfig disk (strict:false, tanpa paths @/*) tidak sama dengan yang di-commit (strict:true + paths). Resolusi: restore dari commit master, verifikasi typecheck+build ulang.
- Pelajaran: jangan checkout antar branch dengan uncommitted changes + dev server jalan; commit dulu atau pakai `git stash -u`.

## Catatan Next.js 16 (breaking changes)

- `middleware.ts` deprecated, diganti `proxy.ts` (export function `proxy`) - dipakai T2 untuk auth guard.
- Scaffold menyertakan AGENTS.md/CLAUDE.md dari create-next-app yang mengingatkan API baru - tetap dibaca saat menulis kode.

## Perbaikan Hasil /simplify (4 agent: reuse, simplification, efficiency, altitude)

1. Komponen `src/components/placeholder-page.tsx` dibuat - login/register/dashboard pakai komponen bersama (sebelumnya skeleton duplikat di 3 file).
2. api-client: envelope di-enforce (JSON non-envelope -> throw ApiError `INVALID_RESPONSE`, tidak diserap diam-diam); knob `NEXT_PUBLIC_API_URL` dihapus - jalur kanonik hanya rewrite next.config.ts (`BACKEND_URL`); komentar dikoreksi (dipakai mulai T2).
3. `.env.local.example` disederhanakan (hanya BACKEND_URL).

## File yang Disentuh

- Scaffold Next.js (seluruh folder), next.config.ts, src/lib/api-client.ts
- src/app/layout.tsx, src/app/page.tsx, src/app/login/page.tsx, src/app/register/page.tsx, src/app/dashboard/page.tsx
- .env.local, .env.local.example, package.json
- .github/workflows/ci.yml

## Cara Menjalankan

```bash
# Dev server (port 3000)
npm run dev

# Build produksi
npm run build
```

## Hasil Verifikasi

- [x] `npm run typecheck` pass
- [x] `npm run build` pass (4 route statis)
- [x] GET / -> 200, berisi "TnR Farm Fish"
- [x] GET /login, /register, /dashboard -> 200
- [x] Proxy: GET localhost:3000/api/health -> `{"status":"ok","db":"up","redis":"up"}` (tembus ke BE)
