import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { hasPageAccess, type AuthUser } from "@/lib/auth";
import { unwrapEnvelope } from "@/lib/api-client";
import { BACKEND_URL } from "@/lib/constants";

// Guard route dashboard (pengganti middleware, Next 16).
// Optimistic check: tanya BE /auth/me dengan cookie diteruskan apa adanya.
// Bukan otorisasi utama - source of truth tetap guard RBAC di BE.

// Path admin -> page key (mirror katalog page BE: src/rbac/page-catalog.ts).
// Halaman admin baru WAJIB didaftarkan di sini dulu; path admin tanpa key
// di-tolak (fail-closed).
const ADMIN_PAGE_KEYS: Record<string, string> = {
  "/dashboard/admin/users": "admin.users",
  "/dashboard/admin/roles": "admin.roles",
};

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const adminPageKey = ADMIN_PAGE_KEYS[pathname];

  let res: Response;
  try {
    res = await fetch(`${BACKEND_URL}/api/auth/me`, {
      headers: { cookie: request.headers.get("cookie") ?? "" },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    // BE tidak terjangkau: biarkan halaman render, komponen client yang
    // menampilkan status koneksi (hindari redirect loop saat BE mati).
    return NextResponse.next();
  }

  if (res.status === 401) {
    const url = new URL("/login", request.url);
    url.searchParams.set("from", pathname);
    return NextResponse.redirect(url);
  }

  if (adminPageKey && res.ok) {
    try {
      const user = unwrapEnvelope<AuthUser>(await res.json());
      // Kebijakan akses satu sumber: hasPageAccess() (dipakai juga sidebar dan
      // halaman admin) - jangan duplikasi logika page key di sini.
      if (!hasPageAccess(user, adminPageKey)) {
        return NextResponse.redirect(new URL("/dashboard", request.url));
      }
    } catch {
      // Respons tidak dapat diparsing / kontrak envelope menyimpang:
      // lanjutkan render - guard RBAC di BE tetap otoritas akhir
      // (optimistic check, bukan source of truth).
      return NextResponse.next();
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
