"use client";
import { useRef, useState } from "react";
import { signup } from "@/lib/signup";

export default function Signup() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setStatus(null);
    try {
      const result = await signup(email);
      if (result.ok) {
        setEmail("");
        setStatus({ kind: "success", text: "Saved — you're all set. No email will be sent." });
      } else {
        setStatus({ kind: "error", text: result.message });
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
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
          className="mt-1 block w-full min-h-11 rounded border p-2"
        />
      </label>
      <button
        type="submit"
        disabled={submitting}
        className="min-h-11 rounded bg-green-700 px-4 py-2 text-white disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? "Signing up…" : "Sign up"}
      </button>
      {status && <p role={status.kind === "success" ? "status" : "alert"}>{status.text}</p>}
    </form>
  );
}
