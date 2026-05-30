import type { NextRequest, NextResponse } from "next/server";

import { LEGACY_AUTH_COOKIE_NAMES } from "./session-cookie";

/** Elimina cookies de sesión legacy para evitar errores de descifrado en next-auth. */
export function clearLegacyAuthCookies(
  request: NextRequest,
  response: NextResponse,
): boolean {
  let cleared = false;
  for (const name of LEGACY_AUTH_COOKIE_NAMES) {
    if (request.cookies.has(name)) {
      response.cookies.delete(name);
      cleared = true;
    }
  }
  return cleared;
}
