const isProd = process.env.NODE_ENV === "production";

/** Cookie activa (cambiar versión si hubo rotación de NEXTAUTH_SECRET). */
export const SESSION_COOKIE_NAME = isProd
  ? "__Secure-app-minutes.session.v3"
  : "app-minutes.session.v3";

/** Cookies antiguas que provocan JWT_SESSION_ERROR si quedan en el navegador. */
export const LEGACY_AUTH_COOKIE_NAMES = [
  "next-auth.session-token",
  "__Secure-next-auth.session-token",
  "app-minutes.session",
  "__Secure-app-minutes.session",
  "app-minutes.session.v2",
  "__Secure-app-minutes.session.v2",
] as const;

export function getNextAuthSecret(): string | undefined {
  return process.env.NEXTAUTH_SECRET?.trim() || undefined;
}

export function assertNextAuthSecret(): string {
  const secret = getNextAuthSecret();
  if (!secret) {
    throw new Error(
      "Falta NEXTAUTH_SECRET en frontend/.env.local. Genera uno con: openssl rand -base64 32",
    );
  }
  if (secret.length < 32) {
    throw new Error("NEXTAUTH_SECRET debe tener al menos 32 caracteres.");
  }
  return secret;
}
