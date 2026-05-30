import { getSession } from "@/lib/auth/get-session";
import { isAccessTokenStale } from "@/lib/auth/access-token-jwt";
import { getApiClient } from "@/lib/api/get-api-client";

export async function getServerApiClient(additionalHeaders?: Record<string, string>) {
  const session = await getSession();
  if (!session?.accessToken || isAccessTokenStale(session.accessToken)) {
    throw new Error("Sesión expirada o token inválido. Cierra sesión y vuelve a entrar.");
  }
  return getApiClient(session, undefined, additionalHeaders);
}
