"use client";

import Link from "next/link";
import { stateName, type StateCode } from "@/data/us-states";
import { zipToState } from "@/lib/zip/zipToState";
import { TextField } from "@/components/resume/fields";

export const primaryButton =
  "rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-40";
export const secondaryButton =
  "rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-50 disabled:opacity-40";

export function Message({ kind, children }: { kind: "error" | "success"; children: React.ReactNode }) {
  const tone = kind === "error" ? "bg-red-50 text-red-800" : "bg-green-50 text-green-800";
  return (
    <p role={kind === "error" ? "alert" : "status"} className={`rounded-lg p-3 text-sm ${tone}`}>
      {children}
    </p>
  );
}

/** The state for a ZIP the teen typed, or null if it isn't a usable ZIP yet. */
export function stateFromZip(zip: string): StateCode | null {
  const result = zipToState(zip);
  return result.ok ? result.state : null;
}

export function ZipField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const result = value.trim().length >= 5 ? zipToState(value) : null;
  return (
    <div>
      <TextField
        label="ZIP code"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        inputMode="numeric"
        autoComplete="postal-code"
        maxLength={10}
        hint="We only use this to find your state. We don't save your ZIP code."
      />
      {result?.ok && (
        <p className="mt-1 text-sm text-green-700">We found {stateName(result.state)}.</p>
      )}
      {result && !result.ok && (
        <p className="mt-1 text-sm text-red-700">
          {result.reason === "format"
            ? "Enter a 5-digit ZIP code."
            : "We couldn't match that ZIP code to a state. We support the 50 states and DC."}
        </p>
      )}
    </div>
  );
}

export function NotSetUp() {
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
      <h2 className="font-semibold">Accounts aren&apos;t turned on yet</h2>
      <p className="mt-1">
        The site works without an account. You can still use the{" "}
        <Link href="/jobs-guide" className="underline">
          work rules
        </Link>
        , the{" "}
        <Link href="/resume" className="underline">
          resume builder
        </Link>
        , and the{" "}
        <Link href="/jobs" className="underline">
          job board
        </Link>
        .
      </p>
    </div>
  );
}
