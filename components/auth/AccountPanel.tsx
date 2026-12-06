"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { TextField } from "@/components/resume/fields";
import { stateName } from "@/data/us-states";
import {
  MIN_PASSWORD_LENGTH,
  changePassword,
  deleteAccount,
  signOut,
  updateState,
  type ActionResult,
} from "@/lib/auth/actions";
import { authConfigured } from "@/lib/auth/supabase";
import { useAuth } from "@/lib/auth/useAuth";
import { Message, NotSetUp, ZipField, primaryButton, secondaryButton, stateFromZip } from "./ui";

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-5">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Result({ result }: { result: ActionResult | null }) {
  if (!result) return null;
  return <Message kind={result.ok ? "success" : "error"}>{result.message ?? "Done."}</Message>;
}

export default function AccountPanel() {
  const router = useRouter();
  const auth = useAuth();
  const [zip, setZip] = useState("");
  const [password, setPassword] = useState("");
  const [stateResult, setStateResult] = useState<ActionResult | null>(null);
  const [passwordResult, setPasswordResult] = useState<ActionResult | null>(null);
  const [deleteResult, setDeleteResult] = useState<ActionResult | null>(null);
  const [busy, setBusy] = useState(false);

  if (!authConfigured) return <NotSetUp />;
  if (auth.status === "loading") return <p className="text-neutral-500">Loading…</p>;
  if (auth.status === "signedOut") {
    return (
      <p className="rounded-2xl border border-neutral-200 bg-white p-5 text-neutral-700">
        You&apos;re not logged in.{" "}
        <Link href="/login" className="text-blue-700 underline">
          Log in
        </Link>{" "}
        or{" "}
        <Link href="/signup" className="text-blue-700 underline">
          create an account
        </Link>
        .
      </p>
    );
  }

  const newState = stateFromZip(zip);

  async function run(action: () => Promise<ActionResult>, set: (r: ActionResult) => void) {
    setBusy(true);
    set(await action());
    setBusy(false);
  }

  async function onLogOut() {
    await signOut();
    router.push("/");
  }

  async function onDelete() {
    const sure = window.confirm(
      "Delete your account? This permanently removes your login and saved state. It cannot be undone.",
    );
    if (!sure) return;
    setBusy(true);
    const result = await deleteAccount();
    setBusy(false);
    if (result.ok) router.push("/");
    else setDeleteResult(result);
  }

  return (
    <div className="space-y-5">
      <Card title="Your account">
        <p className="text-sm text-neutral-700">
          Email: <strong>{auth.email}</strong>
        </p>
        <p className="text-sm text-neutral-700">
          State: <strong>{auth.state ? stateName(auth.state) : "Not set"}</strong>
        </p>
        <button type="button" onClick={onLogOut} className={secondaryButton}>
          Log out
        </button>
      </Card>

      <Card title="Change your state">
        <p className="text-sm text-neutral-600">
          Moved? Enter your new ZIP code. Only the state is saved.
        </p>
        <ZipField value={zip} onChange={setZip} />
        <button
          type="button"
          disabled={!newState || busy}
          onClick={() => newState && run(() => updateState(newState), setStateResult)}
          className={primaryButton}
        >
          Update state
        </button>
        <Result result={stateResult} />
      </Card>

      <Card title="Change your password">
        <TextField
          label="New password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
        />
        <button
          type="button"
          disabled={password.length < MIN_PASSWORD_LENGTH || busy}
          onClick={() =>
            run(async () => {
              const result = await changePassword(password);
              if (result.ok) setPassword("");
              return result;
            }, setPasswordResult)
          }
          className={primaryButton}
        >
          Change password
        </button>
        <Result result={passwordResult} />
      </Card>

      <Card title="Delete your account">
        <p className="text-sm text-neutral-600">
          This removes your login and saved state. Your resume is stored only in your browser, so it
          isn&apos;t affected.
        </p>
        <button
          type="button"
          disabled={busy}
          onClick={onDelete}
          className="rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-40"
        >
          Delete my account
        </button>
        <Result result={deleteResult} />
      </Card>
    </div>
  );
}
