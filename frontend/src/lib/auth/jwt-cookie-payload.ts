import type { JWT } from "next-auth/jwt";

/** Campos que se guardan en la cookie (sin accessToken: los JWT de Supabase exceden 4KB). */
export type JwtCookiePayload = Pick<
  JWT,
  "sub" | "email" | "role" | "refreshToken" | "expiresAt" | "error"
>;

export function toJwtCookiePayload(
  data: {
    sub?: string;
    email?: string | null;
    role?: string;
    refreshToken?: string;
    expiresAt?: number;
    error?: JWT["error"];
  },
  base: JWT = {},
): JWT {
  return {
    ...base,
    sub: data.sub ?? base.sub,
    email: data.email ?? base.email,
    role: data.role ?? (base as { role?: string }).role,
    refreshToken: data.refreshToken ?? base.refreshToken,
    expiresAt: data.expiresAt ?? base.expiresAt,
    error: data.error,
    accessToken: undefined,
  };
}
