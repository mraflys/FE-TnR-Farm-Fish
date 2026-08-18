# T2 - Auth, Dashboard & RBAC (FE) - Selesai

| Field | Nilai |
|---|---|
| Tanggal | 2026-08-19 |
| Status | Selesai (commit menyusul di bawah) |
| Rencana | Docs/Phase 1/tasks/02-auth-dashboard-rbac.md (subtask 2.3, 2.4, 2.5, 2.6) |

## Ringkasan

- Landing final (server component): header (Masuk/Daftar), hero, 3 fitur, CTA, footer.
- /login: form email+password -> POST /auth/login -> redirect ke `?from` (dari proxy guard, divalidasi anti open-redirect) atau /dashboard; banner "registrasi sukses" hanya saat tidak ada error; tombol Google hanya tampil bila `NEXT_PUBLIC_GOOGLE_ENABLED=true` (navigasi penuh agar Set-Cookie berlaku).
- /register: nama/email/password/konfirmasi; validasi match + min 8; sukses -> /login?registered=1.
- /dashboard: layout sidebar kiri + konten; Beranda (sapaan + ringkasan akun), Profil (dl rows), Kelola User (admin only, tabel + loading/empty state).
- Sidebar: menu by role (`canManageUsers`), active link exact match + aria-current, footer user info, logout dengan error handling + disabled state (gagal revoke = tampilkan peringatan, jangan logout palsu).
- AuthProvider (context): satu fetch /auth/me untuk seluruh dashboard (dedup); 401 (silent refresh sudah gagal) -> redirect /login dari satu tempat.
- Silent refresh di api-client: 401 sekali -> POST /auth/refresh -> retry request asli; satu promise global (request bersamaan tidak memicu refresh ganda); endpoint /auth/refresh sendiri dikecualikan (anti-loop).
- proxy.ts guard (Next 16, wajib di src/): /auth/me server-side, cookie diteruskan; 401 -> 307 /login?from=path; area admin -> role check -> 307 /dashboard; BE down -> render biasa (hindari redirect loop); parse JSON defensif.
- RBAC FE tiga lapis: proxy.ts (server) + AuthProvider (client) + role check per halaman; otorisasi final tetap di BE.

## File yang Disentuh

- src/lib/api-client.ts (silent refresh + retry), src/lib/auth.ts (AuthUser, canManageUsers), src/lib/auth-context.tsx (baru, pengganti use-auth-user.ts)
- src/proxy.ts (baru, di src/ karena project pakai src dir)
- src/components/dashboard-sidebar.tsx (baru)
- src/app/page.tsx (rewrite landing), src/app/login/page.tsx, src/app/register/page.tsx (rewrite)
- src/app/dashboard/layout.tsx (baru: AuthProvider + sidebar), src/app/dashboard/page.tsx, src/app/dashboard/profile/page.tsx, src/app/dashboard/admin/users/page.tsx (baru)
- .env.local.example (+ NEXT_PUBLIC_GOOGLE_ENABLED), .gitignore (+ .next-dev*.log)

## Cara Menjalankan

```bash
# Dev server (port 3000) - butuh BE jalan di 4000
npm run dev

# Build produksi
npm run build
```

Untuk mengaktifkan tombol Google: set `NEXT_PUBLIC_GOOGLE_ENABLED=true` di .env.local (hanya bila credential OAuth BE aktif).

## Hasil Verifikasi

- [x] `npm run typecheck` pass
- [x] `npm run build` pass (9 route, "Proxy (Middleware)" terdeteksi)
- [x] Smoke end-to-end (8 langkah via curl):
  - [x] Tanpa cookie: /dashboard -> 307 /login?from=%2Fdashboard
  - [x] Register 201, login 201 (cookie httpOnly), /auth/me 200 (role USER)
  - [x] /dashboard dengan sesi -> 200
  - [x] /dashboard/admin/users role USER -> 307 /dashboard
  - [x] API /admin/users role USER -> 403
  - [x] Logout 201 -> /auth/me 401

## Perbaikan Hasil Code Review (3 agent: security, integrasi, UX)

1. [MEDIUM] FE tidak pernah memanggil /auth/refresh -> user dipaksa login tiap 15 menit. Fix: silent refresh di api-client (retry 401 sekali, dedup promise global).
2. [MEDIUM] proxy.ts `res.json()` di luar try/catch: respons non-JSON bisa menggagalkan seluruh guard. Fix: parse defensif -> fallback NextResponse.next().
3. [MEDIUM] Fetch /auth/me duplikat (sidebar + halaman). Fix: AuthProvider context (satu fetch, dedup).
4. [LOW] `?from` tidak dikonsumsi setelah login. Fix: redirect ke from (validasi startsWith("/") && !startsWith("//")).
5. [LOW] Logout menelan error -> logout palsu (sesi server hidup). Fix: error ditampilkan + tombol disabled selama proses.
6. [LOW] Banner "registrasi sukses" persist saat error login. Fix: hanya render saat `registered && !error`.
7. [LOW] Active link exact match + aria-current; tombol Google tanpa env flag; loading/empty state tabel admin; role="alert" pada pesan error; minLength berlebihan di input konfirmasi; footer sidebar melompat saat profil dimuat (min-height).

## Perbaikan Hasil /simplify (4 agent: reuse, simplification, efficiency, altitude)

1. api-client: helper `errorMessage(err, fallback)` + `unwrapEnvelope()` diekspor. Pola `err instanceof ApiError ? err.message : fallback` yang drif (5 varian pesan di 5 tempat) -> satu helper; parsing envelope satu sumber, dipakai juga proxy.ts.
2. api-client: timer dibuat per attempt - attempt pertama yang lambat tidak lagi menghabiskan jatah waktu attempt retry setelah silent refresh (clearTimeout sebelum refresh).
3. `src/lib/constants.ts`: BACKEND_URL satu sumber (next.config.ts + proxy.ts); fallback localhost:4000 tidak lagi di-hardcode di dua file.
4. proxy.ts: cek role admin memakai `canManageUsers()` (kebijakan role satu sumber dengan sidebar/halaman admin - literal role dihapus); parsing envelope via unwrapEnvelope (kontrak menyimpang -> lanjut render, RolesGuard BE otoritas akhir).
5. `src/components/form-field.tsx`: input berlabel bersama (class string duplikat 6x di login/register -> 1 komponen).

### Di-skip (dengan alasan)
- Komponen AuthGate untuk guard loading/error/auth: tiap halaman punya variasi render; untuk 3 pemakai saat ini YAGNI.
- Persempit matcher proxy ke /dashboard/admin saja: navigasi client-side (Link) tidak melewati proxy, jadi biaya hanya 1 round trip per FULL page load; manfaatnya redirect server instan (tanpa flash halaman kosong) untuk semua halaman dashboard - trade-off UX yang disengaja.

## Gotcha yang Ditemukan

1. Next 16: middleware.ts deprecated -> `proxy.ts` wajib di `src/` (setingkat app/) bila project pakai src dir; diletakkan di root tidak aktif.
2. Silent refresh: jangan trigger untuk path /auth/refresh sendiri (loop tak berujung); retry hanya sekali (flag retried).
3. `?from` dari query string harus divalidasi (open redirect); hanya path relatif internal.
4. Sidebar login state: cookie bisa berubah setelah render awal (logout tab lain) -> AuthProvider akan redirect.
5. Google button: navigasi penuh `<a href="/api/auth/google">`, bukan fetch (Set-Cookie harus untuk origin ini).
6. Build di CI (tanpa .env.local) tetap hijau: BACKEND_URL dan NEXT_PUBLIC_GOOGLE_ENABLED punya default/dijaga.
