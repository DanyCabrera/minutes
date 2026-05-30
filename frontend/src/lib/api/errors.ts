import { ApiError } from "@/lib/api/generated/core/ApiError";

export const API_CONNECTION_FAILED_MESSAGE =
  "No hay conexión con el servidor. Comprueba que la aplicación esté disponible e intenta otra vez.";

function isLikelyNetworkFailure(error: unknown): boolean {
  if (error instanceof TypeError) return true;
  if (error instanceof Error && error.name === "AbortError") return true;
  const cause =
    typeof (error as { cause?: { message?: string } })?.cause?.message === "string"
      ? (error as { cause: { message: string } }).cause.message
      : "";
  if (/ECONNREFUSED|ENOTFOUND|fetch failed/i.test(String(error))) return true;
  if (/ECONNREFUSED|ENOTFOUND|fetch failed/i.test(cause)) return true;
  return false;
}

export class MinuteNotFoundError extends Error {
  constructor(message = "Minuta no encontrada") {
    super(message);
    this.name = "MinuteNotFoundError";
  }
}

/** Convierte ApiError u otro error en mensaje legible (sin lanzar). */
export function mapApiError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      const body = error.body;
      if (body && typeof body === "object" && "message" in body) {
        const msg = (body as { message: unknown }).message;
        if (typeof msg === "string" && msg.trim()) {
          if (/fetch failed|supabase auth|timeout|red bloqueada/i.test(msg)) {
            return (
              "No se pudo conectar con Supabase Auth (red lenta o bloqueada). " +
              "Comprueba internet, VPN o firewall e inténtalo de nuevo."
            );
          }
          return msg;
        }
      }
      return "Sesión expirada o token inválido. Cierra sesión y vuelve a entrar.";
    }
    if (error.status === 503) {
      const body = error.body;
      if (body && typeof body === "object" && "message" in body) {
        const msg = (body as { message: unknown }).message;
        if (typeof msg === "string" && msg.trim()) return msg;
      }
      return API_CONNECTION_FAILED_MESSAGE;
    }
    const body = error.body;
    if (body && typeof body === "object" && "message" in body) {
      const msg = (body as { message: unknown }).message;
      if (Array.isArray(msg)) return msg.join(", ");
      if (typeof msg === "string" && msg.trim()) return msg;
    }
    return error.message || `HTTP ${error.status}`;
  }
  if (isLikelyNetworkFailure(error)) {
    if (error instanceof Error && error.name === "AbortError") {
      return (
        "La solicitud tardó demasiado (timeout). El servidor o Supabase pueden estar lentos; " +
        "espera unos segundos e inténtalo de nuevo."
      );
    }
    return API_CONNECTION_FAILED_MESSAGE;
  }
  if (error instanceof Error) return error.message;
  return "Error inesperado";
}

/** Lanza con mensaje mapeado: úsalo en server actions para que Next muestre el detalle al cliente. */
export function rethrowApiError(error: unknown): never {
  throw new Error(mapApiError(error));
}
