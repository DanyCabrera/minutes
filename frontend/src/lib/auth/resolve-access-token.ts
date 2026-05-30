import type { JWT } from "next-auth/jwt";

import type { TokenResponseDto } from "@/lib/api/generated/models/TokenResponseDto";
import { REFRESH_MARGIN_SECONDS } from "@/lib/constants";

import { isAccessTokenStale } from "./access-token-jwt";
import {
  clearCachedAuth,
  getCachedAuth,
  setCachedAuth,
} from "./server-auth-cache";

function getApiBase(): string {
  return (
    process.env.NEXT_PUBLIC_API_URL?.trim() ??
    process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ??
    "http://localhost:3001"
  );
}

const refreshRequests = new Map<string, Promise<TokenResponseDto | null>>();

export async function refreshTokenResponse(
  refreshToken: string,
): Promise<TokenResponseDto | null> {
  const inFlight = refreshRequests.get(refreshToken);
  if (inFlight) return inFlight;

  const request = (async () => {
    try {
      const res = await fetch(`${getApiBase()}/api/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
        cache: "no-store",
      });
      if (!res.ok) return null;
      return (await res.json()) as TokenResponseDto;
    } catch {
      return null;
    }
  })();

  refreshRequests.set(refreshToken, request);
  try {
    return await request;
  } finally {
    refreshRequests.delete(refreshToken);
  }
}

function applyRefreshToCache(sub: string, refreshed: TokenResponseDto): string | null {
  if (!refreshed.accessToken || !refreshed.refreshToken) return null;
  setCachedAuth(sub, {
    accessToken: refreshed.accessToken,
    refreshToken: refreshed.refreshToken,
    expiresAt: refreshed.expiresAt,
  });
  return refreshed.accessToken;
}

/**
 * Obtiene un access token válido de Supabase para llamar al API Nest.
 * Usa caché en memoria + refresh; el refresh token de la cookie puede quedar
 * desfasado tras rotación — priorizamos el de caché.
 */
export async function resolveAccessToken(token: JWT): Promise<string | null> {
  const sub = typeof token.sub === "string" ? token.sub : null;
  if (!sub) return null;

  const cached = getCachedAuth(sub);
  if (cached?.accessToken && !isAccessTokenStale(cached.accessToken)) {
    return cached.accessToken;
  }

  const refreshToken =
    cached?.refreshToken ??
    (typeof token.refreshToken === "string" ? token.refreshToken : null);
  if (!refreshToken) return null;

  const refreshed = await refreshTokenResponse(refreshToken);
  if (!refreshed) {
    clearCachedAuth(sub);
    return null;
  }
  return applyRefreshToCache(sub, refreshed);
}

/** Tras login exitoso: evita un refresh inmediato. */
export function seedAuthCacheFromLogin(
  userId: string,
  accessToken: string,
  refreshToken: string,
  expiresAt: number,
): void {
  setCachedAuth(userId, { accessToken, refreshToken, expiresAt });
}
