"use client";

import type { StateCode } from "@/data/us-states";
import { getSupabase } from "./supabase";

export type ActionResult = { ok: true; message?: string } | { ok: false; message: string };

export const MIN_PASSWORD_LENGTH = 8;

const NOT_SET_UP = "Accounts aren't set up on this site yet.";
const GENERIC = "Something went wrong. Please try again.";

function friendly(error: { message: string; code?: string }): string {
  const text = error.message.toLowerCase();
  const code = error.code ?? "";
  if (text.includes("invalid login")) return "That email and password don't match.";
  if (text.includes("email not confirmed")) return "Please confirm your email first. Check your inbox for the link.";
  if (text.includes("already registered")) return "An account with that email may already exist. Try logging in.";
  if (text.includes("rate limit") || text.includes("too many")) return "Too many tries. Please wait a few minutes.";
  if (code === "same_password" || text.includes("different from the old password")) {
    return "Choose a new password that is different from your current one.";
  }
  if (code === "weak_password" || text.includes("weak") || (text.includes("password") && text.includes("least"))) {
    return `Choose a stronger password with at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (text.includes("validate email") || text.includes("valid email") || text.includes("invalid email")) {
    return "Please enter a valid email address.";
  }
  return GENERIC;
}

/** Only the state is saved on the account. The ZIP code is never sent or stored. */
export async function signUp(email: string, password: string, state: StateCode): Promise<ActionResult> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, message: NOT_SET_UP };
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { state }, emailRedirectTo: `${window.location.origin}/login` },
  });
  if (error) return { ok: false, message: friendly(error) };
  // With email confirmation on, there is no session until the link is clicked.
  return data.session
    ? { ok: true }
    : { ok: true, message: "Check your email and click the link to confirm your account, then log in." };
}

export async function signIn(email: string, password: string): Promise<ActionResult> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, message: NOT_SET_UP };
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return error ? { ok: false, message: friendly(error) } : { ok: true };
}

export async function signOut(): Promise<ActionResult> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, message: NOT_SET_UP };
  const { error } = await supabase.auth.signOut();
  return error ? { ok: false, message: GENERIC } : { ok: true };
}

export async function updateState(state: StateCode): Promise<ActionResult> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, message: NOT_SET_UP };
  const { error } = await supabase.auth.updateUser({ data: { state } });
  return error ? { ok: false, message: friendly(error) } : { ok: true, message: "Your state was updated." };
}

export async function changePassword(password: string): Promise<ActionResult> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, message: NOT_SET_UP };
  const { error } = await supabase.auth.updateUser({ password });
  return error ? { ok: false, message: friendly(error) } : { ok: true, message: "Your password was changed." };
}

/** Always reports success, so the form can't be used to find out who has an account. */
export async function requestPasswordReset(email: string): Promise<ActionResult> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, message: NOT_SET_UP };
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/account` });
  return { ok: true, message: "If an account exists for that email, a reset link is on its way." };
}

/** Needs the delete_my_account() SQL function from the README to exist in Supabase. */
export async function deleteAccount(): Promise<ActionResult> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, message: NOT_SET_UP };
  const { error } = await supabase.rpc("delete_my_account");
  if (error) {
    return {
      ok: false,
      message: "We couldn't delete your account automatically. Please contact us and we will remove it.",
    };
  }
  await supabase.auth.signOut();
  return { ok: true };
}
