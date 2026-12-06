"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/auth/supabase";
import { useAuth } from "@/lib/auth/useAuth";

export type AdminCheck = "loading" | "admin" | "no";

/**
 * Whether the signed-in user is an admin. A user can read only their own row of
 * the admins table, so this answers "am I an admin?" and nothing else. It only
 * decides what to show: the database still checks every admin action itself.
 */
export function useIsAdmin(): AdminCheck {
  const auth = useAuth();
  const [result, setResult] = useState<{ email: string; admin: boolean } | null>(null);

  useEffect(() => {
    const supabase = getSupabase();
    if (auth.status !== "signedIn" || !supabase) return;
    let cancelled = false;
    supabase
      .from("admins")
      .select("role")
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled) setResult({ email: auth.email, admin: Boolean(data) });
      });
    return () => {
      cancelled = true;
    };
  }, [auth.status, auth.email]);

  if (auth.status === "signedOut") return "no";
  // Wait until the answer is for the account that is signed in right now.
  if (auth.status === "loading" || result?.email !== auth.email) return "loading";
  return result.admin ? "admin" : "no";
}
