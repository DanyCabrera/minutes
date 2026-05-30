import { ServiceUnavailableException } from "@nestjs/common";

const SUPABASE_FETCH_TIMEOUT_MS = Number(process.env.SUPABASE_FETCH_TIMEOUT_MS ?? 12_000);
const SUPABASE_FETCH_RETRIES = Number(process.env.SUPABASE_FETCH_RETRIES ?? 0);
const nativeFetch = globalThis.fetch.bind(globalThis);

function causeCode(err: unknown): string | undefined {
  if (err == null || typeof err !== "object") return undefined;
  if ("code" in err && typeof (err as { code: unknown }).code === "string") {
    return (err as { code: string }).code;
  }
  if ("cause" in err) return causeCode((err as { cause: unknown }).cause);
  return undefined;
}

export function isSupabaseNetworkError(err: unknown): boolean {
  const code = causeCode(err);
  if (
    code === "UND_ERR_CONNECT_TIMEOUT" ||
    code === "ETIMEDOUT" ||
    code === "ECONNREFUSED" ||
    code === "ENOTFOUND" ||
    code === "ECONNRESET" ||
    code === "EAI_AGAIN"
  ) {
    return true;
  }
  const msg = err instanceof Error ? err.message : String(err);
  return /fetch failed|connect timeout|network|aborted|socket hang up/i.test(msg);
}

/** Supabase devuelve `{ error: { message: "fetch failed" } }` sin lanzar excepción. */
export function isSupabaseAuthNetworkMessage(message: string | undefined | null): boolean {
  if (!message?.trim()) return false;
  return isSupabaseNetworkError(new Error(message.trim()));
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Fetch con timeout más largo y reintentos ante fallos de red transitorios. */
export function createSupabaseFetch(): typeof fetch {
  return async (input, init) => {
    let lastError: unknown;
    for (let attempt = 0; attempt <= SUPABASE_FETCH_RETRIES; attempt++) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), SUPABASE_FETCH_TIMEOUT_MS);
      try {
        const res = await nativeFetch(input, {
          ...init,
          signal: controller.signal,
        });
        clearTimeout(timeout);
        return res;
      } catch (err) {
        clearTimeout(timeout);
        lastError = err;
        if (attempt < SUPABASE_FETCH_RETRIES && isSupabaseNetworkError(err)) {
          await sleep(400 * (attempt + 1));
          continue;
        }
        throw err;
      }
    }
    throw lastError;
  };
}

export function rethrowSupabaseNetworkError(err: unknown, context: string): never {
  if (isSupabaseNetworkError(err)) {
    throw new ServiceUnavailableException(
      `${context}: no se pudo conectar con Supabase Auth (timeout o red bloqueada). ` +
        "Comprueba internet, VPN o firewall.",
    );
  }
  throw err;
}
