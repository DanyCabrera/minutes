import { DataSource } from "typeorm";
import { config } from "dotenv";
import { join } from "path";

import { assertValidDatabaseUrl, databaseSslFromUrl } from "../src/database-url";

config({ path: ".env", override: true });

const url = assertValidDatabaseUrl(process.env.DATABASE_URL);

export default new DataSource({
  type: "postgres",
  url,
  ssl: databaseSslFromUrl(url),
  entities: [join(__dirname, "..", "src", "models", "**", "*.entity.{ts,js}")],
  migrations: [join(__dirname, "migrations", "*.{ts,js}")],
  migrationsTableName: "migrations",
  synchronize: false,
});
