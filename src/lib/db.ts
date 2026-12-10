import { neon } from "@neondatabase/serverless";

/** Minimal query interface so app (Neon HTTP), scripts (Pool) and tests (PGlite) can share code. */
export interface Db {
  query(text: string, params?: unknown[]): Promise<Record<string, unknown>[]>;
}

let cached: Db | null = null;

export function getDb(): Db {
  if (cached) return cached;
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set. See .env.example and README.md.");
  }
  const sql = neon(url);
  cached = {
    async query(text, params = []) {
      return (await sql.query(text, params)) as Record<string, unknown>[];
    },
  };
  return cached;
}
