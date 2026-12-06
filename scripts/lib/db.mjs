// Database helpers for the daily jobs. These use the service_role key, which can
// read and write everything. It must only ever live in server-side secrets
// (GitHub Actions secrets), never in the website or in a committed file.

import { createClient } from "@supabase/supabase-js";
import { STATE_CODES } from "./postings.mjs";

export function adminClient(env = process.env) {
  const url = env.SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export function todayIso(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

export function chunks(list, size) {
  const out = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

/** The states we have teen accounts in, busiest first. Counts only, never emails. */
export async function targetStates(db, { max = 10 } = {}) {
  const { data, error } = await db.rpc("user_state_counts");
  if (error) throw new Error(`could not read user states: ${error.message}`);
  return (data ?? [])
    .filter((row) => STATE_CODES.includes(row.state))
    .map((row) => ({ state: row.state, users: Number(row.users) }))
    .sort((a, b) => b.users - a.users)
    .slice(0, max);
}
