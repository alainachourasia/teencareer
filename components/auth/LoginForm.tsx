"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { TextField } from "@/components/resume/fields";
import { requestPasswordReset, signIn } from "@/lib/auth/actions";
import { authConfigured } from "@/lib/auth/supabase";
import { Message, NotSetUp, primaryButton } from "./ui";

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  if (!authConfigured) return <NotSetUp />;

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setInfo("");
    const result = await signIn(email.trim(), password);
    setBusy(false);
    if (result.ok) router.push("/jobs-guide");
    else setError(result.message);
  }

  async function onForgot() {
    if (!email.includes("@")) {
      setError("Type your email above first, then tap \"Forgot your password?\"");
      return;
    }
    setBusy(true);
    setError("");
    const result = await requestPasswordReset(email.trim());
    setBusy(false);
    if (result.ok) setInfo(result.message ?? "");
    else setError(result.message);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5">
      <TextField
        label="Email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        autoComplete="email"
        required
      />
      <TextField
        label="Password"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoComplete="current-password"
        required
      />

      {error && <Message kind="error">{error}</Message>}
      {info && <Message kind="success">{info}</Message>}

      <button type="submit" disabled={busy || !email || !password} className={primaryButton}>
        {busy ? "Working…" : "Log in"}
      </button>
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <button type="button" onClick={onForgot} className="text-blue-700 underline">
          Forgot your password?
        </button>
        <span className="text-neutral-600">
          New here?{" "}
          <Link href="/signup" className="text-blue-700 underline">
            Create an account
          </Link>
        </span>
      </div>
    </form>
  );
}
