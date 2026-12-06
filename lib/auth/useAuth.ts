"use client";

import type { Session } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";
import { isStateCode, type StateCode } from "@/data/us-states";
import { authConfigured, getSupabase } from "./supabase";

export type AuthSnapshot = {
  status: "loading" | "signedOut" | "signedIn";
  email: string;
  /** The state saved on the account (never the ZIP code), or "". */
  state: StateCode | "";
};

const LOADING: AuthSnapshot = { status: "loading", email: "", state: "" };
const SIGNED_OUT: AuthSnapshot = { status: "signedOut", email: "", state: "" };

let snapshot: AuthSnapshot = authConfigured ? LOADING : SIGNED_OUT;
let started = false;
const listeners = new Set<() => void>();

function fromSession(session: Session | null): AuthSnapshot {
  if (!session) return SIGNED_OUT;
  const saved: unknown = session.user.user_metadata?.state;
  return {
    status: "signedIn",
    email: session.user.email ?? "",
    state: typeof saved === "string" && isStateCode(saved) ? saved : "",
  };
}

function update(next: AuthSnapshot) {
  const same =
    next.status === snapshot.status && next.email === snapshot.email && next.state === snapshot.state;
  if (same) return;
  snapshot = next;
  listeners.forEach((listener) => listener());
}

function start() {
  const supabase = getSupabase();
  if (started || !supabase) return;
  started = true;
  supabase.auth.getSession().then(({ data }) => update(fromSession(data.session)));
  supabase.auth.onAuthStateChange((_event, session) => update(fromSession(session)));
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  start();
  return () => {
    listeners.delete(callback);
  };
}

/** Who is logged in. Shared by every component, so it stays in sync. */
export function useAuth(): AuthSnapshot {
  return useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => LOADING,
  );
}
