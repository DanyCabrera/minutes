import type { Session } from "next-auth";
import { getServerSession } from "next-auth";

import { nextAuthOptions } from "./auth.config";

/**
 * Usa getServerSession para ejecutar callbacks jwt/session (actualiza refresh en cookie).
 * Devuelve null si no hay sesión o la cookie es inválida.
 */
export async function getSession(): Promise<Session | null> {
  try {
    const session = await getServerSession(nextAuthOptions);
    if (!session?.user?.id) return null;
    if (session.error === "RefreshAccessTokenError") return null;
    if (!session.accessToken) return null;
    return session;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (/decryption|jwt|jwe|invalid/i.test(msg)) {
      return null;
    }
    throw e;
  }
}
