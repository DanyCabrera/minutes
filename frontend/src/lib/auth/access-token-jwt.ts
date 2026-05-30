import { REFRESH_MARGIN_SECONDS } from "@/lib/constants";

/** Lee `exp` del JWT de Supabase (segundos unix). */
export function getAccessTokenExp(accessToken: string): number | null {
  try {
    const parts = accessToken.split(".");
    if (parts.length < 2) return null;
    const payload = JSON.parse(
      Buffer.from(parts[1], "base64url").toString("utf8"),
    ) as { exp?: number };
    return typeof payload.exp === "number" ? payload.exp : null;
  } catch {
    return null;
  }
}

/** true si el access token falta, está mal formado o expira dentro del margen. */
export function isAccessTokenStale(accessToken: string | undefined | null): boolean {
  if (!accessToken?.trim()) return true;
  const exp = getAccessTokenExp(accessToken);
  if (exp == null) return true;
  const nowSec = Date.now() / 1000;
  return nowSec >= exp - REFRESH_MARGIN_SECONDS;
}
