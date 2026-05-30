/** Si es true, muestra ayuda extra en la UI (pasos en dashboard). */
export function isSupabaseAuthRateLimitError(message: string): boolean {
  const m = message.toLowerCase().trim();
  return (
    m.includes("email rate limit exceeded") ||
    m.includes("over_email_send_rate_limit") ||
    (m.includes("rate limit") && (m.includes("email") || m.includes("signup")))
  );
}

function isNetworkError(message: string): boolean {
  const m = message.toLowerCase().trim();
  return (
    m.includes("fetch failed") ||
    m.includes("econnrefused") ||
    m.includes("networkerror") ||
    m.includes("network request failed") ||
    m.includes("failed to fetch") ||
    m.includes("servicio de autenticación no disponible")
  );
}

function isAccessDenied(message: string): boolean {
  const m = message.toLowerCase().trim();
  return (
    m.includes("accessdenied") ||
    m.includes("acceso denegado") ||
    m.includes("sessionrequired")
  );
}

/**
 * Reduce cualquier error de auth a una sola palabra para la UI.
 * No revela detalles (credenciales, red, configuración, etc.).
 */
export function compactAuthError(message: string): string {
  const raw = message.trim();
  if (!raw) return "Inválido";

  if (isNetworkError(raw)) return "Desconectado";
  if (isSupabaseAuthRateLimitError(raw)) return "Limitado";
  if (isAccessDenied(raw)) return "Denegado";

  return "Inválido";
}

/** @deprecated Usar compactAuthError. Mantenido por compatibilidad interna. */
export function humanizeSupabaseAuthError(message: string): string {
  return compactAuthError(message);
}
