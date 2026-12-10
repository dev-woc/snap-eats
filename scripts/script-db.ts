import { Pool, neonConfig } from "@neondatabase/serverless";
import ws from "ws";
import type { Db } from "../src/lib/db";

neonConfig.webSocketConstructor = ws;

/** Pool-backed Db for CLI scripts (supports multi-statement exec). Reads DATABASE_URL from the environment. */
export function openScriptDb(): { db: Db; exec: (sql: string) => Promise<unknown>; close: () => Promise<void> } {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL is not set. Export it or load it from .env (see .env.example).");
    process.exit(1);
  }
  const pool = new Pool({ connectionString: url });
  return {
    db: { query: async (text, params = []) => (await pool.query(text, params)).rows },
    exec: (sql) => pool.query(sql),
    close: () => pool.end(),
  };
}
