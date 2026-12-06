"use client";

import { useSyncExternalStore } from "react";
import type { Listing } from "@/data/jobs";
import { authConfigured, getSupabase } from "@/lib/auth/supabase";
import { POSTING_COLUMNS, rowToListing, type PostingRow } from "./remote";

export type PostingsSnapshot = {
  /** off = no database set up, loading, ready, or error. */
  status: "off" | "loading" | "ready" | "error";
  postings: Listing[];
};

const OFF: PostingsSnapshot = { status: "off", postings: [] };
const LOADING: PostingsSnapshot = { status: "loading", postings: [] };

let snapshot: PostingsSnapshot = authConfigured ? LOADING : OFF;
let started = false;
const listeners = new Set<() => void>();

function set(next: PostingsSnapshot) {
  snapshot = next;
  listeners.forEach((listener) => listener());
}

function load() {
  const supabase = getSupabase();
  if (started || !supabase) return;
  started = true;
  // Row-level security means this only ever returns approved postings.
  supabase
    .from("postings")
    .select(POSTING_COLUMNS)
    .order("last_confirmed", { ascending: false })
    .limit(500)
    .then(({ data, error }) => {
      if (error || !data) {
        set({ status: "error", postings: [] });
        return;
      }
      set({ status: "ready", postings: (data as unknown as PostingRow[]).map(rowToListing) });
    });
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  load();
  return () => {
    listeners.delete(callback);
  };
}

/** The approved postings from the database, loaded once per page visit. */
export function usePostings(): PostingsSnapshot {
  return useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => (authConfigured ? LOADING : OFF),
  );
}
