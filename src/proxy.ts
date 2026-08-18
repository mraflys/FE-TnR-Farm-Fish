import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { canManageUsers, type AuthUser } from "@/lib/auth";
import { unwrapEnvelope } from "@/lib/api-client";
import { BACKEND_URL } from "@/lib/constants";

// Guard route dashboard (pengganti middleware, Next 16).
// Optimistic check: tanya BE /auth/me dengan cookie diteruskan apa adanya.
// Bukan otorisasi utama - source of truth tetap RolesGuard di BE.

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAdminArea = pathname.startsWith("/dashboard/admin");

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

  if (isAdminArea && res.ok) {
    try {
      const role = unwrapEnvelope<AuthUser>(await res.json()).role;
      // Kebijakan role satu sumber: canManageUsers() (dipakai juga oleh
      // sidebar/halaman admin) - jangan duplikasi literal role di sini.
      if (!canManageUsers(role)) {
        return NextResponse.redirect(new URL("/dashboard", request.url));
      }
    } catch {
      // Respons tidak dapat diparsing / kontrak envelope menyimpang:
      // lanjutkan render - RolesGuard di BE tetap otoritas akhir
      // (optimistic check, bukan source of truth).
      return NextResponse.next();
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
