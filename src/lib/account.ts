import type { Db } from "./db";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const e = raw.trim().toLowerCase();
  return e.length <= 254 && EMAIL_RE.test(e) ? e : null;
}

/** Returns "created" or "duplicate". Caller must validate via normalizeEmail first. */
export async function createAccount(db: Db, email: string): Promise<"created" | "duplicate"> {
  const rows = await db.query(
    "INSERT INTO users (email) VALUES ($1) ON CONFLICT (email) DO NOTHING RETURNING id",
    [email],
  );
  return rows.length ? "created" : "duplicate";
}
