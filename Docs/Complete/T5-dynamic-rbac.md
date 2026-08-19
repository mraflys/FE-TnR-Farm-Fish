# T5 - Dynamic RBAC: Kelola Role + Page Permission (FE) - Selesai

| Field | Nilai |
|---|---|
| Tanggal | 2026-08-19 |
| Status | Selesai |
| Rencana | Perluasan T2 (Docs/Phase 1/tasks/02-auth-dashboard-rbac.md seksi 2.8) |

## Ringkasan

Halaman manajemen role baru (`/dashboard/admin/roles`) + integrasi RBAC dinamis di seluruh FE: sidebar, proxy guard, halaman Kelola User (assign role), sinkron dengan permission page yang dikirim BE via `/auth/me`.

- `src/lib/auth.ts`: `UserRole = string` (role bukan enum lagi); `AuthUser` + `permissions: string[]`; helper `hasPageAccess(user, pageKey)` - SUPERADMIN selalu true, fail-closed bila permissions tidak ada (arah aman saat FE/BE tidak sinkron versi).
- `src/proxy.ts`: guard per-path - `ADMIN_PAGE_KEYS` map path -> page key (mirror katalog BE `src/rbac/page-catalog.ts`); path admin baru WAJIB didaftarkan dulu (fail-closed). Halaman admin tanpa permission -> redirect /dashboard.
- `src/components/dashboard-sidebar.tsx`: 2 menu kondisional per permission page (Kelola User / Kelola Role) - bukan lagi by role.
- `src/app/dashboard/admin/users/page.tsx`: dropdown assign role per baris (opsi = role AKTIF dari GET /admin/roles) -> PATCH `/admin/users/:id/role`; bila fetch roles ditolak (user tidak punya admin.roles) fallback ke teks role biasa (halaman tidak rusak); baris SUPERADMIN read-only + badge "Terlindungi".
- BARU `src/app/dashboard/admin/roles/page.tsx`: gate `hasPageAccess(user, "admin.roles")` + "Akses Ditolak"; form tambah role (nama uppercase + deskripsi + checkbox halaman dari GET /admin/roles/pages); tabel role (nama/deskripsi/userCount/status); checkbox permission per role + Simpan (PATCH pageKeys); toggle Aktif/Nonaktif; SUPERADMIN read-only ("Full akses, tidak dapat dinonaktifkan"); semua error via `errorMessage(err, fallback)`; refetch setelah mutasi.

## Keputusan Desain (penting)

1. Satu sumber kebenaran akses FE = `permissions` dari GET /auth/me (ditarik AuthProvider di auth-context). `hasPageAccess()` dipakai seragam di proxy, sidebar, dan halaman - tanpa duplikasi literal page key.
2. Fail-closed: FE lama (tanpa permissions) menyembunyikan semua menu admin; guard BE tetap otoritas akhir.
3. Perubahan role user berlaku setelah login ulang user bersangkutan (kontrak JWT stateless BE) - ditampilkan sebagai catatan di halaman Kelola User.
4. Perubahan permission role berlaku langsung (tanpa refresh) - halaman memakai refetch setelah mutasi.

## File yang Disentuh

- src/lib/auth.ts (UserRole=string, AuthUser+permissions, hasPageAccess)
- src/proxy.ts (ADMIN_PAGE_KEYS + hasPageAccess per path)
- src/components/dashboard-sidebar.tsx (2 menu kondisional)
- src/app/dashboard/admin/users/page.tsx (dropdown assign role + fallback)
- src/app/dashboard/admin/roles/page.tsx (BARU - halaman Kelola Role)

## Cara Menjalankan

```bash
npm run dev        # instance FE (proxy.ts aktif di Next 16)
npm run build      # gate produksi
```

## Hasil Verifikasi

- [x] `npm run build` pass (semua route ter-generate termasuk /dashboard/admin/roles)
- [x] Proxy smoke: /dashboard/admin/roles dan /dashboard/admin/users tanpa cookie -> 307 ke /login?from=...; /login 200
- [x] Backend e2e RBAC 9 test pass (sumber otorisasi akhir)
- [ ] Smoke visual 3 akun (SUPERADMIN 2 menu / ADMIN 1 menu / USER 0 menu) - manual di browser

## Gotcha yang Ditemukan

1. Next 16: proxy.ts (bukan middleware.ts) - pola file existing diikuti.
2. `React.FormEvent` tanpa import React error TS - pakai `import { type FormEvent }` (pola repo).
3. PowerShell 5.1 Invoke-WebRequest tidak punya -SkipHttpErrorCheck - smoke redirect pakai curl.
