import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/kelola-pesanan",
  "/pembayaran",
  "/riwayat-transaksi",
  "/info-promo",
  "/layanan-harga",
  "/notifikasi",
  "/profil-admin",
];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (!isProtected) {
    return NextResponse.next();
  }

  const sessionCookie = request.cookies.get("sca_session");
  if (!sessionCookie || !sessionCookie.value) {
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/kelola-pesanan/:path*",
    "/pembayaran/:path*",
    "/riwayat-transaksi/:path*",
    "/info-promo/:path*",
    "/layanan-harga/:path*",
    "/notifikasi/:path*",
    "/profil-admin/:path*",
  ],
};
