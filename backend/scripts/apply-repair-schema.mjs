/**
 * Aplica columnas updated_at faltantes y marca migraciones TypeORM como aplicadas.
 * Uso: node scripts/apply-repair-schema.mjs
 */

import { readFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import pg from "pg";
import { config } from "dotenv";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

config({ path: resolve(root, ".env") });

const url = process.env.DATABASE_URL?.trim();
if (!url) {
  console.error("Falta DATABASE_URL en backend/.env");
  process.exit(1);
}

const client = new pg.Client({
  connectionString: url,
  ssl: { rejectUnauthorized: false },
});

await client.connect();

const sqlPath = resolve(root, "supabase/migrations/20260529120000_repair_missing_updated_at.sql");
if (!existsSync(sqlPath)) {
  console.error("No se encontró", sqlPath);
  process.exit(1);
}

await client.query(readFileSync(sqlPath, "utf8"));

const check = await client.query(
  `SELECT column_name FROM information_schema.columns
   WHERE table_schema = 'public' AND table_name = 'meetings' AND column_name = 'updated_at'`,
);
console.log(check.rows.length > 0 ? "[OK] meetings.updated_at existe" : "[FAIL] meetings.updated_at sigue faltando");

const migTable = await client.query(
  `SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'migrations'`,
);
if (migTable.rows.length > 0) {
  for (const [ts, name] of [
    [1778341464265, "InitialSchema1778341464265"],
    [1778341464266, "RepairMissingUpdatedAt1778341464266"],
  ]) {
    await client.query(
      `INSERT INTO migrations (timestamp, name)
       SELECT $1::bigint, $2::varchar
       WHERE NOT EXISTS (SELECT 1 FROM migrations WHERE name = $2)`,
      [ts, name],
    );
  }
  console.log("[OK] Tabla migrations sincronizada (InitialSchema + Repair)");
}

await client.end();
console.log("--- Listo. Reinicia el backend y prueba /meetings ---");
