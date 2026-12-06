import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Both values are public by design (they ship to the browser). Real access
// control is enforced by Supabase on its servers. Never put a "service role"
// or "secret" key in this app.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
// Supabase now calls this the "publishable" key. The older name "anon" still works.
const key =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** False until the Supabase keys are added to .env.local. The site still works without them. */
export const authConfigured = Boolean(url && key);

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!url || !key) return null;
  client ??= createClient(url, key);
  return client;
}
