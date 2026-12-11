"use client";

import { getSupabase } from "@/lib/auth/supabase";

// Thin wrappers around the admin functions in supabase/schema.sql. Every one of
// them checks admin status inside the database, so hiding this page is only a
// convenience: a non-admin who calls these gets "Not allowed".

export type PostingStatus = "pending" | "approved" | "rejected";

export type AdminPosting = {
  id: string;
  status: PostingStatus;
  source: "submission" | "usajobs" | "web_search";
  source_url: string | null;
  category: string;
  title: string;
  employer: string;
  type: string;
  description: string;
  min_age: number;
  state: string;
  city: string;
  paid: boolean;
  pay: string | null;
  hours: string;
  apply_url: string | null;
  apply_note: string | null;
  opens: string | null;
  deadline: string | null;
  seasonal: boolean;
  verified: boolean;
  last_confirmed: string;
  review_notes: string | null;
  retrieved_at: string | null;
  created_at: string;
  reviewed_at: string | null;
};

export type AdminRow = { user_id: string; email: string | null; role: string; added_at: string; note: string | null };

export type AuditRow = {
  id: number;
  created_at: string;
  admin_email: string | null;
  action: string;
  target_count: number;
  details: Record<string, unknown>;
};

export type SigninRow = {
  user_id: string;
  email: string | null;
  state: string | null;
  signed_up_at: string;
  last_sign_in_at: string | null;
  email_confirmed: boolean;
  admin: boolean;
};

export type ApiResult<T> = { ok: true; data: T } | { ok: false; message: string };

const NOT_SET_UP = "The database isn't set up.";

function fail(error: { message: string }): { ok: false; message: string } {
  if (error.message.includes("Not allowed")) return { ok: false, message: "You don't have permission to do that." };
  if (error.message.includes("check constraint")) return { ok: false, message: "That value isn't allowed (for example, ages must be 14 to 18)." };
  return { ok: false, message: "Something went wrong. Please try again." };
}

export async function listPostings(status: PostingStatus): Promise<ApiResult<AdminPosting[]>> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, message: NOT_SET_UP };
  const { data, error } = await supabase.rpc("admin_list_postings", { p_status: status, p_limit: 200 });
  return error ? fail(error) : { ok: true, data: (data ?? []) as AdminPosting[] };
}

export async function reviewPostings(ids: string[], status: PostingStatus): Promise<ApiResult<number>> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, message: NOT_SET_UP };
  const { data, error } = await supabase.rpc("admin_review_postings", { p_ids: ids, p_status: status });
  return error ? fail(error) : { ok: true, data: Number(data ?? 0) };
}

export async function updatePosting(id: string, fields: { minAge?: number }): Promise<ApiResult<null>> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, message: NOT_SET_UP };
  const { error } = await supabase.rpc("admin_update_posting", { p_id: id, p_min_age: fields.minAge ?? null });
  return error ? fail(error) : { ok: true, data: null };
}

export async function listAdmins(): Promise<ApiResult<AdminRow[]>> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, message: NOT_SET_UP };
  const { data, error } = await supabase.rpc("admin_list_admins");
  return error ? fail(error) : { ok: true, data: (data ?? []) as AdminRow[] };
}

/** Accounts and their latest login. The database records that you looked. */
export async function listSignins(): Promise<ApiResult<SigninRow[]>> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, message: NOT_SET_UP };
  const { data, error } = await supabase.rpc("admin_list_signins", { p_limit: 500 });
  // PGRST202: the function isn't in the database yet.
  if (error?.code === "PGRST202") {
    return { ok: false, message: "This tab needs a database update. Run supabase/schema.sql in the Supabase SQL Editor, then refresh." };
  }
  return error ? fail(error) : { ok: true, data: (data ?? []) as SigninRow[] };
}

export async function auditLog(): Promise<ApiResult<AuditRow[]>> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, message: NOT_SET_UP };
  const { data, error } = await supabase.rpc("admin_audit_log", { p_limit: 100 });
  return error ? fail(error) : { ok: true, data: (data ?? []) as AuditRow[] };
}
