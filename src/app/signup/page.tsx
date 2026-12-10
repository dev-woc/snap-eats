"use client";
import { useState } from "react";

export default function Signup() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/account", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json().catch(() => ({}));
    setMsg(res.ok ? "You're signed up." : (data.error ?? "Something went wrong."));
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <h1 className="text-2xl font-bold">Email sign-up (optional)</h1>
      <p className="text-sm">We only store your email address. No password, no EBT or benefits information.</p>
      <label className="block text-sm">
        Email
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1 block w-full rounded border p-2"
        />
      </label>
      <button type="submit" className="rounded bg-green-700 px-4 py-2 text-white">Sign up</button>
      {msg && <p role="status">{msg}</p>}
    </form>
  );
}
