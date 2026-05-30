import { type NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

import { clearLegacyAuthCookies } from "@/lib/auth/clear-legacy-auth-cookies";
import { getNextAuthSecret, SESSION_COOKIE_NAME } from "@/lib/auth/session-cookie";
import { isInviteOnlyMode } from "@/lib/env";

const PROTECTED_PREFIXES = [
  "/api/minutes",
  "/dashboard",
  "/meetings",
  "/minutes",
  "/commitments",
  "/my-commitments",
  "/reports",
  "/users",
  "/audit",
  "/settings",
  "/account",
];

export async function middleware(request: NextRequest) {
  const secret = getNextAuthSecret();
  const token = secret
    ? await getToken({
        req: request,
        secret,
        cookieName: SESSION_COOKIE_NAME,
      })
    : null;
  const isAuthed =
    !!token?.sub &&
    typeof token.refreshToken === "string" &&
    token.error !== "RefreshAccessTokenError";

  const path = request.nextUrl.pathname;

  if (path === "/register" && isInviteOnlyMode()) {
    const target = request.nextUrl.clone();
    if (isAuthed) {
      target.pathname = "/dashboard";
    } else {
      target.pathname = "/login";
      target.searchParams.set("notice", "invite_only");
    }
    const response = NextResponse.redirect(target);
    clearLegacyAuthCookies(request, response);
    return response;
  }

  if (path === "/") {
    const target = request.nextUrl.clone();
    target.pathname = isAuthed ? "/dashboard" : "/login";
    target.search = "";
    const response = NextResponse.redirect(target);
    clearLegacyAuthCookies(request, response);
    return response;
  }

  const isProtected = PROTECTED_PREFIXES.some((p) => path.startsWith(p));

  if (!isAuthed && isProtected) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", path);
    const response = NextResponse.redirect(url);
    clearLegacyAuthCookies(request, response);
    return response;
  }

  if (isAuthed && path === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.searchParams.delete("next");
    const response = NextResponse.redirect(url);
    clearLegacyAuthCookies(request, response);
    return response;
  }

  const response = NextResponse.next();
  clearLegacyAuthCookies(request, response);
  return response;
}

export const config = {
  matcher: [
    "/((?!api/auth|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
