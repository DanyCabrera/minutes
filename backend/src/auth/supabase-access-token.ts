import { createRemoteJWKSet, jwtVerify, type JWTPayload } from "jose";

import { isSupabaseNetworkError } from "../common/supabase-network";

export type VerifiedSupabaseClaims = {
  sub: string;
  email?: string;
  aal?: string;
  user_metadata?: Record<string, unknown>;
  app_metadata?: Record<string, unknown>;
};

export type RequestUser = { sub: string; email?: string };

const AUTH_USER_CACHE = new Map<string, { user: RequestUser; expMs: number }>();

let jwks: ReturnType<typeof createRemoteJWKSet> | null = null;
let jwksIssuer: string | null = null;

function supabaseAuthIssuer(): string | null {
  const url = process.env.SUPABASE_URL?.trim();
  if (!url) return null;
  return `${url.replace(/\/$/, "")}/auth/v1`;
}

function getJwks(): { jwks: ReturnType<typeof createRemoteJWKSet>; issuer: string } | null {
  const issuer = supabaseAuthIssuer();
  if (!issuer) return null;
  if (!jwks || jwksIssuer !== issuer) {
    jwks = createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`), {
      timeoutDuration: 15_000,
      cooldownDuration: 30_000,
    });
    jwksIssuer = issuer;
  }
  return { jwks, issuer };
}

function claimsFromPayload(payload: JWTPayload): VerifiedSupabaseClaims | null {
  const sub = typeof payload.sub === "string" ? payload.sub : null;
  if (!sub) return null;
  return {
    sub,
    email: typeof payload.email === "string" ? payload.email : undefined,
    aal: typeof payload.aal === "string" ? payload.aal : undefined,
    user_metadata:
      payload.user_metadata != null && typeof payload.user_metadata === "object"
        ? (payload.user_metadata as Record<string, unknown>)
        : {},
    app_metadata:
      payload.app_metadata != null && typeof payload.app_metadata === "object"
        ? (payload.app_metadata as Record<string, unknown>)
        : {},
  };
}

/** Decodifica claims del JWT (sin verificar firma). Solo usar tras validación previa. */
export function decodeAccessTokenClaims(token: string): VerifiedSupabaseClaims | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const normalized = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const pad = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
    const payload = JSON.parse(Buffer.from(normalized + pad, "base64").toString("utf8")) as JWTPayload;
    const exp = typeof payload.exp === "number" ? payload.exp : null;
    if (exp != null && exp * 1000 <= Date.now()) return null;
    return claimsFromPayload(payload);
  } catch {
    return null;
  }
}

export function getCachedAuthUser(token: string): RequestUser | null {
  const key = token.slice(0, 48);
  const hit = AUTH_USER_CACHE.get(key);
  if (!hit) return null;
  if (hit.expMs <= Date.now()) {
    AUTH_USER_CACHE.delete(key);
    return null;
  }
  return hit.user;
}

export function setCachedAuthUser(token: string, user: RequestUser, ttlMs = 5 * 60_000): void {
  AUTH_USER_CACHE.set(token.slice(0, 48), { user, expMs: Date.now() + ttlMs });
}

/** Verifica firma ES256/RS256 con JWKS de Supabase (sin llamar a auth.getUser). */
export async function verifySupabaseAccessToken(
  token: string,
): Promise<{ claims: VerifiedSupabaseClaims } | { networkError: true } | null> {
  const cfg = getJwks();
  if (!cfg) return null;
  try {
    const { payload } = await jwtVerify(token, cfg.jwks, {
      issuer: cfg.issuer,
    });
    const claims = claimsFromPayload(payload);
    return claims ? { claims } : null;
  } catch (err) {
    if (isSupabaseNetworkError(err)) return { networkError: true };
    return null;
  }
}

/** Precarga JWKS al arrancar el API (best-effort). */
export async function warmSupabaseJwks(): Promise<void> {
  const cfg = getJwks();
  if (!cfg) return;
  const header = Buffer.from(
    JSON.stringify({
      alg: "ES256",
      kid: "23374466-bfb1-42b8-95ec-e7e7adb7d882",
      typ: "JWT",
    }),
  ).toString("base64url");
  const payload = Buffer.from(JSON.stringify({ sub: "jwks-warmup" })).toString("base64url");
  const dummyToken = `${header}.${payload}.warmup`;
  try {
    await jwtVerify(dummyToken, cfg.jwks, { issuer: cfg.issuer });
  } catch {
    // Esperado: firma inválida; JWKS debería quedar en caché.
  }
}
