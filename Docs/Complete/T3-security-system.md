# T3 - Security System (FE) - Selesai

| Field | Nilai |
|---|---|
| Tanggal | 2026-08-19 |
| Status | Selesai |
| Rencana | Docs/Phase 1/tasks/03-security-system.md (audit FE) |
| Repo | FE-TnR-Farm-Fish (branch feature/phase-1) |

## Ringkasan

Audit keamanan sisi FE sebagai bagian T3 (hardening anti-pentest-checklist). Kontrol utama di BE (helmet, CORS, rate limit, audit trail) sudah di kerjakan di BE; sisi FE menutup celah browser-side.

1. **Security headers** (`next.config.ts` - `headers()` di semua path `/:path*`):
   - `X-Content-Type-Options: nosniff` (anti MIME-sniffing)
   - `X-Frame-Options: DENY` (anti clickjacking - kontrol sementara sampai CSP aktif)
   - `Referrer-Policy: no-referrer` (tidak bocorkan URL dengan token ke pihak ketiga)
   - `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()` (fitur browser yang tidak dipakai dimatikan)
   - `Strict-Transport-Security` HANYA production (HTTP dev di localhost; HSTS dev mengunci browser ke https dan merusak dev) - konsisten dengan helmet BE
   - Diverifikasi live: curl ke halaman dashboard - 4 header terkirim, HSTS tidak muncul di dev (benar)
2. **CSP**: ditunda (deferred). Next menginjeksi inline script sendiri; CSP ketat butuh nonce infra (`useNonce` + `proxy.ts`). Dicatat sebagai deferred item dengan kontrol sementara X-Frame-Options.
3. **npm audit**: `found 0 vulnerabilities` (Next 16.3.1 + deps).
4. **XSS**: tidak ada `dangerouslySetInnerHTML` (grep); semua teks user (termasuk nama dari BE) di-render escaped React. Stored XSS payload yang tersimpan di DB (fuzz BE #4) tidak pernah dieksekusi.

## Checklist Subtask (3.1 audit FE)

| Item | Status | Evidence |
|---|---|---|
| Security headers FE | [x] | next.config.ts `headers()`; curl verifikasi |
| HSTS prod-only | [x] | conditional `NODE_ENV === 'production'`; diverifikasi tidak muncul di dev |
| CSP | [ ] deferred | butuh nonce infra (item terpisah, lihat Ringkasan) |
| npm audit bersih | [x] | 0 vulnerabilities |
| Tidak ada dangerous HTML render | [x] | grep `dangerouslySetInnerHTML` = 0 |

## File yang Disentuh

- next.config.ts (security headers - satu-satunya perubahan kode T3 FE)

## Cara Menjalankan

```bash
npm run dev          # cek headers: curl -sI http://localhost:3000/ | grep -iE "x-content|x-frame|referrer|permissions"
npm audit            # 0 vulnerabilities
npx tsc --noEmit     # pass
```
