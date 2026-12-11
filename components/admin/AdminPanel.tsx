"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Message, NotSetUp, primaryButton, secondaryButton } from "@/components/auth/ui";
import { stateName, type StateCode } from "@/data/us-states";
import {
  auditLog,
  listAdmins,
  listPostings,
  listSignins,
  reviewPostings,
  updatePosting,
  type AdminPosting,
  type AdminRow,
  type ApiResult,
  type AuditRow,
  type PostingStatus,
  type SigninRow,
} from "@/lib/admin/api";
import { useIsAdmin } from "@/lib/admin/useIsAdmin";
import { authConfigured } from "@/lib/auth/supabase";
import { useAuth } from "@/lib/auth/useAuth";
import { safeHttpsUrl } from "@/lib/jobs/remote";

type Tab = "review" | "signins" | "admins" | "activity";
type Notice = { kind: "success" | "error"; text: string } | null;

const SOURCE_LABELS: Record<AdminPosting["source"], string> = {
  usajobs: "USAJOBS",
  web_search: "Found by web search",
  submission: "Submitted by an employer",
};

function Badge({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "amber" | "blue" }) {
  const tones = { neutral: "bg-neutral-100 text-neutral-700", amber: "bg-amber-100 text-amber-900", blue: "bg-blue-100 text-blue-800" };
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

function useLoaded<T>(key: string, load: () => Promise<ApiResult<T>>) {
  const [loaded, setLoaded] = useState<{ key: string; result: ApiResult<T> } | null>(null);
  useEffect(() => {
    let cancelled = false;
    load().then((result) => {
      if (!cancelled) setLoaded({ key, result });
    });
    return () => {
      cancelled = true;
    };
    // `load` is recreated every render; `key` says when to fetch again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return loaded && loaded.key === key ? loaded.result : null;
}

function PostingCard({
  posting,
  checked,
  onToggle,
  onReview,
  onSetAge,
  busy,
}: {
  posting: AdminPosting;
  checked: boolean;
  onToggle: () => void;
  onReview: (status: PostingStatus) => void;
  onSetAge: (age: number) => void;
  busy: boolean;
}) {
  const flagged = Boolean(posting.review_notes);
  const [age, setAge] = useState(String(posting.min_age));
  const sourceUrl = safeHttpsUrl(posting.source_url);

  return (
    <article className={`rounded-2xl border bg-white p-5 ${flagged ? "border-amber-300" : "border-neutral-200"}`}>
      <div className="flex items-start gap-3">
        {posting.status === "pending" && !flagged ? (
          <input type="checkbox" checked={checked} onChange={onToggle} aria-label={`Select ${posting.title}`} className="mt-1.5 h-4 w-4" />
        ) : (
          <span className="w-4" aria-hidden />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="blue">{SOURCE_LABELS[posting.source]}</Badge>
            <Badge>{posting.type}</Badge>
            <Badge>{posting.category}</Badge>
            <Badge>{posting.paid ? "Paid" : "Unpaid"}</Badge>
            {flagged && <Badge tone="amber">Needs a careful look</Badge>}
          </div>
          <h3 className="mt-2 text-lg font-semibold">{posting.title}</h3>
          <p className="text-sm text-neutral-600">
            {posting.employer} · {posting.city}, {stateName(posting.state as StateCode)}
          </p>
          <p className="mt-2 text-sm text-neutral-700">{posting.description}</p>
          <p className="mt-2 text-sm text-neutral-700">
            <strong>Hours:</strong> {posting.hours}
            {posting.pay && (
              <>
                {" "}
                · <strong>Pay:</strong> {posting.pay}
              </>
            )}
            {posting.deadline && (
              <>
                {" "}
                · <strong>Apply by:</strong> {posting.deadline}
              </>
            )}
          </p>
          {flagged && <p className="mt-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{posting.review_notes}</p>}
          <p className="mt-2 text-sm">
            {sourceUrl ? (
              <a href={sourceUrl} target="_blank" rel="noreferrer" className="text-blue-700 underline">
                Open the original posting
              </a>
            ) : (
              <span className="text-neutral-500">No source link</span>
            )}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-sm text-neutral-700">
              Youngest age
              <select
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="rounded-lg border border-neutral-300 bg-white px-2 py-1 text-sm"
              >
                {[14, 15, 16, 17, 18].map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </label>
            {Number(age) !== posting.min_age && (
              <button type="button" disabled={busy} onClick={() => onSetAge(Number(age))} className={secondaryButton}>
                Save age
              </button>
            )}
            <span className="grow" />
            {posting.status !== "approved" && (
              <button type="button" disabled={busy} onClick={() => onReview("approved")} className={primaryButton}>
                Approve
              </button>
            )}
            {posting.status !== "rejected" && (
              <button type="button" disabled={busy} onClick={() => onReview("rejected")} className={secondaryButton}>
                Reject
              </button>
            )}
            {posting.status !== "pending" && (
              <button type="button" disabled={busy} onClick={() => onReview("pending")} className={secondaryButton}>
                Back to pending
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function ReviewTab() {
  const [status, setStatus] = useState<PostingStatus>("pending");
  const [reload, setReload] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  const result = useLoaded(`${status}:${reload}`, () => listPostings(status));
  const postings = useMemo(() => (result?.ok ? result.data : []), [result]);
  const clean = useMemo(() => postings.filter((p) => p.status === "pending" && !p.review_notes), [postings]);
  const flaggedCount = postings.filter((p) => p.status === "pending" && p.review_notes).length;
  const chosen = [...selected].filter((id) => clean.some((p) => p.id === id));

  async function run(ids: string[], next: PostingStatus, label: string) {
    setBusy(true);
    setNotice(null);
    const done = await reviewPostings(ids, next);
    setBusy(false);
    if (!done.ok) {
      setNotice({ kind: "error", text: done.message });
      return;
    }
    setNotice({ kind: "success", text: `${label}: ${done.data} posting${done.data === 1 ? "" : "s"} updated.` });
    setSelected(new Set());
    setReload((n) => n + 1);
  }

  function reviewOne(p: AdminPosting, next: PostingStatus) {
    if (next === "approved" && p.review_notes && !window.confirm(`This posting was flagged:\n\n${p.review_notes}\n\nApprove it anyway? Teens will see it right away.`)) return;
    void run([p.id], next, next === "approved" ? "Approved" : next === "rejected" ? "Rejected" : "Moved back");
  }

  async function setAge(p: AdminPosting, age: number) {
    setBusy(true);
    setNotice(null);
    const done = await updatePosting(p.id, { minAge: age });
    setBusy(false);
    if (!done.ok) return setNotice({ kind: "error", text: done.message });
    setNotice({ kind: "success", text: "Age saved." });
    setReload((n) => n + 1);
  }

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm font-medium text-neutral-800">
          Show
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as PostingStatus);
              setSelected(new Set());
              setNotice(null);
            }}
            className="ml-2 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm"
          >
            <option value="pending">Waiting for review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </label>
        <button type="button" onClick={() => setReload((n) => n + 1)} className={secondaryButton}>
          Refresh
        </button>
      </div>

      {status === "pending" && result?.ok && postings.length > 0 && (
        <div className="space-y-2 rounded-2xl border border-neutral-200 bg-white p-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy || clean.length === 0}
              onClick={() => {
                if (window.confirm(`Approve ${clean.length} posting${clean.length === 1 ? "" : "s"} with no warnings? Teens will see them right away.`)) {
                  void run(clean.map((p) => p.id), "approved", "Approved");
                }
              }}
              className={primaryButton}
            >
              Approve all {clean.length} without warnings
            </button>
            <button
              type="button"
              disabled={busy || chosen.length === 0}
              onClick={() => void run(chosen, "approved", "Approved")}
              className={secondaryButton}
            >
              Approve {chosen.length} selected
            </button>
            <button
              type="button"
              disabled={busy || chosen.length === 0}
              onClick={() => void run(chosen, "rejected", "Rejected")}
              className={secondaryButton}
            >
              Reject {chosen.length} selected
            </button>
            {clean.length > 0 && (
              <button
                type="button"
                onClick={() => setSelected(chosen.length === clean.length ? new Set() : new Set(clean.map((p) => p.id)))}
                className="text-sm text-blue-700 underline"
              >
                {chosen.length === clean.length ? "Clear selection" : "Select all without warnings"}
              </button>
            )}
          </div>
          {flaggedCount > 0 && (
            <p className="text-sm text-amber-900">
              {flaggedCount} posting{flaggedCount === 1 ? " has" : "s have"} a warning. Those are never included in
              &quot;approve all&quot;. Read each one and approve it on its own.
            </p>
          )}
        </div>
      )}

      {notice && <Message kind={notice.kind}>{notice.text}</Message>}

      {!result && <p className="text-neutral-500">Loading…</p>}
      {result && !result.ok && <Message kind="error">{result.message}</Message>}
      {result?.ok && postings.length === 0 && (
        <p className="rounded-2xl border border-dashed border-neutral-300 p-8 text-center text-neutral-500">
          Nothing here.
        </p>
      )}
      <div className="space-y-4">
        {postings.map((p) => (
          <PostingCard
            key={p.id}
            posting={p}
            checked={selected.has(p.id)}
            onToggle={() => toggle(p.id)}
            onReview={(next) => reviewOne(p, next)}
            onSetAge={(age) => void setAge(p, age)}
            busy={busy}
          />
        ))}
      </div>
    </div>
  );
}

function AdminsTab() {
  const result = useLoaded<AdminRow[]>("admins", listAdmins);
  if (!result) return <p className="text-neutral-500">Loading…</p>;
  if (!result.ok) return <Message kind="error">{result.message}</Message>;
  return (
    <div className="space-y-3">
      <ul className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200 bg-white">
        {result.data.map((a) => (
          <li key={a.user_id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
            <span className="font-medium">{a.email ?? "(account removed)"}</span>
            <span className="text-neutral-500">
              {a.role}
              {a.note ? ` · ${a.note}` : ""} · since {new Date(a.added_at).toLocaleDateString()}
            </span>
          </li>
        ))}
      </ul>
      <p className="text-sm text-neutral-600">
        Admins are added and removed from the Supabase SQL editor, never from this website. See the README for the
        exact command.
      </p>
    </div>
  );
}

const when = (value: string) => new Date(value).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

function SigninsTab() {
  const [reload, setReload] = useState(0);
  const [search, setSearch] = useState("");
  const [openedAt] = useState(() => Date.now());
  const result = useLoaded<SigninRow[]>(`signins:${reload}`, listSignins);

  if (!result) return <p className="text-neutral-500">Loading…</p>;
  if (!result.ok) return <Message kind="error">{result.message}</Message>;

  const everyone = result.data;
  const weekAgo = openedAt - 7 * 24 * 60 * 60 * 1000;
  const thisWeek = everyone.filter((u) => u.last_sign_in_at && Date.parse(u.last_sign_in_at) >= weekAgo).length;
  const shown = everyone.filter((u) => (u.email ?? "").toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-neutral-200 bg-white p-4">
          <p className="text-sm text-neutral-600">Accounts</p>
          <p className="text-2xl font-semibold">{everyone.length}</p>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-4">
          <p className="text-sm text-neutral-600">Logged in during the last 7 days</p>
          <p className="text-2xl font-semibold">{thisWeek}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by email"
          aria-label="Search by email"
          className="w-full max-w-xs rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
        />
        <button type="button" onClick={() => setReload((n) => n + 1)} className={secondaryButton}>
          Refresh
        </button>
      </div>

      {shown.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-neutral-300 p-8 text-center text-neutral-500">
          No accounts match.
        </p>
      ) : (
        <ul className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200 bg-white">
          {shown.map((u) => (
            <li key={u.user_id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 font-medium">
                  <span className="break-all">{u.email ?? "(no email)"}</span>
                  {u.admin && <Badge tone="blue">Admin</Badge>}
                  {!u.email_confirmed && <Badge tone="amber">Email not confirmed</Badge>}
                </p>
                <p className="text-neutral-500">
                  {u.state ? stateName(u.state as StateCode) : "No state"} · joined {when(u.signed_up_at)}
                </p>
              </div>
              <p className="text-neutral-700">
                {u.last_sign_in_at ? `Last login ${when(u.last_sign_in_at)}` : "Never logged in"}
              </p>
            </li>
          ))}
        </ul>
      )}
      <p className="text-sm text-neutral-600">
        Shows each account&apos;s most recent login, not a full history. Many of these are teenagers: please don&apos;t
        copy or share this list. Each time it&apos;s opened is recorded under Activity.
      </p>
    </div>
  );
}

function describe(row: AuditRow): string {
  const d = row.details as Record<string, unknown>;
  if (row.action === "review_postings") return `Marked ${d.changed ?? 0} of ${d.requested ?? row.target_count} as ${d.status}`;
  if (row.action === "view_signins") return "Viewed the sign-ins list";
  if (row.action === "update_posting") return `Edited a posting${d.min_age ? ` (youngest age set to ${d.min_age})` : ""}`;
  return row.action;
}

function ActivityTab() {
  const result = useLoaded<AuditRow[]>("activity", auditLog);
  if (!result) return <p className="text-neutral-500">Loading…</p>;
  if (!result.ok) return <Message kind="error">{result.message}</Message>;
  if (result.data.length === 0) return <p className="rounded-2xl border border-dashed border-neutral-300 p-8 text-center text-neutral-500">No admin activity yet.</p>;
  return (
    <ul className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200 bg-white">
      {result.data.map((row) => (
        <li key={row.id} className="px-4 py-3 text-sm">
          <p className="font-medium">{describe(row)}</p>
          <p className="text-neutral-500">
            {row.admin_email ?? "(removed admin)"} · {new Date(row.created_at).toLocaleString()}
          </p>
        </li>
      ))}
    </ul>
  );
}

export default function AdminPanel() {
  const auth = useAuth();
  const admin = useIsAdmin();
  const [tab, setTab] = useState<Tab>("review");

  if (!authConfigured) return <NotSetUp />;
  if (auth.status === "loading" || (auth.status === "signedIn" && admin === "loading")) {
    return <p className="text-neutral-500">Loading…</p>;
  }
  if (auth.status === "signedOut") {
    return (
      <p className="rounded-2xl border border-neutral-200 bg-white p-5 text-neutral-700">
        Please{" "}
        <Link href="/login" className="text-blue-700 underline">
          log in
        </Link>{" "}
        to continue.
      </p>
    );
  }
  if (admin !== "admin") {
    return (
      <p className="rounded-2xl border border-neutral-200 bg-white p-5 text-neutral-700">
        You don&apos;t have access to this page.
      </p>
    );
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: "review", label: "Review postings" },
    { id: "signins", label: "Sign-ins" },
    { id: "admins", label: "Admins" },
    { id: "activity", label: "Activity" },
  ];

  return (
    <div className="space-y-6">
      <div role="tablist" className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-2 text-sm font-medium ${
              tab === t.id ? "bg-blue-600 text-white" : "bg-neutral-200 text-neutral-700 hover:bg-neutral-300"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === "review" && <ReviewTab />}
      {tab === "signins" && <SigninsTab />}
      {tab === "admins" && <AdminsTab />}
      {tab === "activity" && <ActivityTab />}
    </div>
  );
}
