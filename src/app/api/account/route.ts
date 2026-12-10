import { NextResponse } from "next/server";
import { createAccount, normalizeEmail } from "@/lib/account";
import { getDb } from "@/lib/db";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }
  const keys = Object.keys(body);
  if (keys.length !== 1 || keys[0] !== "email") {
    return NextResponse.json({ error: "Only an email is accepted" }, { status: 400 });
  }
  const email = normalizeEmail((body as { email: unknown }).email);
  if (!email) return NextResponse.json({ error: "Invalid email" }, { status: 400 });
  const result = await createAccount(getDb(), email);
  if (result === "duplicate") return NextResponse.json({ error: "Email already registered" }, { status: 409 });
  return NextResponse.json({ ok: true }, { status: 201 });
}
