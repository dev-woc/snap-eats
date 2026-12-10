import fs from "node:fs";
import path from "node:path";
import type { Db } from "./db";

export const MIGRATIONS_DIR = path.resolve(process.cwd(), "db/migrations");

/**
 * Apply db/migrations/*.sql in filename order, recording each in schema_migrations.
 * `exec` runs a multi-statement SQL string with no parameters.
 * Returns the names of migrations applied in this run.
 */
export async function applyMigrations(
  db: Db,
  exec: (sql: string) => Promise<unknown>,
  dir: string = MIGRATIONS_DIR,
): Promise<string[]> {
  await db.query(
    "CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())",
  );
  const done = new Set(
    (await db.query("SELECT name FROM schema_migrations")).map((r) => r.name as string),
  );
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  const applied: string[] = [];
  for (const file of files) {
    if (done.has(file)) continue;
    const sql = fs.readFileSync(path.join(dir, file), "utf8");
    await exec(`BEGIN;\n${sql}\nINSERT INTO schema_migrations (name) VALUES ('${file.replace(/'/g, "''")}');\nCOMMIT;`);
    applied.push(file);
  }
  return applied;
}
