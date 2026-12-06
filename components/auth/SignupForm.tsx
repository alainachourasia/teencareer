"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { TextField } from "@/components/resume/fields";
import { MIN_PASSWORD_LENGTH, signUp } from "@/lib/auth/actions";
import { authConfigured } from "@/lib/auth/supabase";
import { Message, NotSetUp, ZipField, primaryButton, stateFromZip } from "./ui";

export default function SignupForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [zip, setZip] = useState("");
  const [oldEnough, setOldEnough] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  if (!authConfigured) return <NotSetUp />;

  const state = stateFromZip(zip);
  const canSubmit =
    email.includes("@") && password.length >= MIN_PASSWORD_LENGTH && state && oldEnough && agreed && !busy;

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!state || !canSubmit) return;
    setBusy(true);
    setError("");
    const result = await signUp(email.trim(), password, state);
    setBusy(false);
    if (!result.ok) setError(result.message);
    else if (result.message) setDone(result.message);
    else router.push("/jobs-guide");
  }

  if (done) {
    return <Message kind="success">{done}</Message>;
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
        autoComplete="new-password"
        minLength={MIN_PASSWORD_LENGTH}
        hint={`At least ${MIN_PASSWORD_LENGTH} characters. Don't reuse a password from another site.`}
        required
      />
      <ZipField value={zip} onChange={setZip} />

      <label className="flex items-start gap-2 text-sm text-neutral-700">
        <input
          type="checkbox"
          checked={oldEnough}
          onChange={(e) => setOldEnough(e.target.checked)}
          className="mt-1"
        />
        I am at least 15 years old.
      </label>
      <label className="flex items-start gap-2 text-sm text-neutral-700">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          className="mt-1"
        />
        <span>
          I have read the{" "}
          <Link href="/privacy" className="text-blue-700 underline" target="_blank">
            privacy policy
          </Link>
          .
        </span>
      </label>

      {error && <Message kind="error">{error}</Message>}

      <button type="submit" disabled={!canSubmit} className={primaryButton}>
        {busy ? "Creating account…" : "Create account"}
      </button>
      <p className="text-sm text-neutral-600">
        Already have an account?{" "}
        <Link href="/login" className="text-blue-700 underline">
          Log in
        </Link>
      </p>
    </form>
  );
}
