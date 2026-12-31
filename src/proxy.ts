import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifyAnySessionToken } from "@/lib/auth/token";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/books",
  "/members",
  "/loans",
  "/reports",
  "/settings",
];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const any = await verifyAnySessionToken(token);
  const session = any?.kind === "staff" ? any.staff : null;
  const member = any?.kind === "member" ? any.member : null;
  const home = member ? "/my" : "/dashboard";

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  const isMemberArea = pathname === "/my" || pathname.startsWith("/my/");

  if (pathname === "/") {
    return NextResponse.redirect(
      new URL(any ? home : "/login", request.nextUrl)
    );
  }

  if (isMemberArea && !member) {
    // Staff have their own desk; everyone else signs in first.
    return NextResponse.redirect(
      new URL(session ? "/dashboard" : "/login?next=/my", request.nextUrl)
    );
  }

  if (isProtected && member) {
    return NextResponse.redirect(new URL("/my", request.nextUrl));
  }

  if (isProtected && !session) {
    const loginUrl = new URL("/login", request.nextUrl);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname === "/login" && any) {
    return NextResponse.redirect(new URL(home, request.nextUrl));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.png$).*)"],
};
