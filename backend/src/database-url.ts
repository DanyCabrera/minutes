/** Valida DATABASE_URL antes de que TypeORM intente conectar. */
export function assertValidDatabaseUrl(url: string | undefined): string {
  const trimmed = url?.trim() ?? "";
  if (!trimmed) {
    throw new Error(
      "Falta DATABASE_URL en backend/.env. En Supabase: Connect → Session pooler → copia la URI. " +
        "Debe empezar con postgresql:// (no la URL https del API).",
    );
  }
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    throw new Error(
      "DATABASE_URL no puede ser la URL del API (https://….supabase.co). " +
        "Usa la connection string de Postgres, por ejemplo: " +
        "postgresql://postgres.<ref>:TU_PASSWORD@aws-1-us-east-1.pooler.supabase.com:5432/postgres",
    );
  }
  if (!trimmed.startsWith("postgresql://") && !trimmed.startsWith("postgres://")) {
    throw new Error(
      "DATABASE_URL debe ser una URI de Postgres (postgresql://usuario:password@host:puerto/base).",
    );
  }
  return trimmed;
}

/** Host db.*.supabase.co suele ser solo IPv6; en Windows muchas redes devuelven ENOTFOUND. */
export function warnIfDirectSupabaseDbHost(url: string): void {
  try {
    const host = new URL(url).hostname;
    if (/^db\.[a-z0-9]+\.supabase\.co$/i.test(host)) {
      console.warn(
        "[backend] DATABASE_URL usa el host directo db.* (IPv6). Si falla con ENOTFOUND, " +
          "cambia a la URI del Session pooler en Supabase → Connect.",
      );
    }
  } catch {
    /* ignore */
  }
}

export function databaseSslFromUrl(url: string): false | { rejectUnauthorized: boolean } {
  try {
    const host = new URL(url).hostname;
    if (host === "localhost" || host === "127.0.0.1") return false;
  } catch {
    return { rejectUnauthorized: false };
  }
  return { rejectUnauthorized: false };
}
