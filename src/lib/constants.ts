// Satu-satunya knob "backend ada di mana". Dipakai next.config.ts (rewrite
// /api/:path* -> BE) dan proxy.ts (guard server). Jangan hardcode port BE
// di file lain - ganti di sini dan .env.
export const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:4000";
