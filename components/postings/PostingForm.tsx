"use client";

import Link from "next/link";
import { useState } from "react";
import { Message } from "@/components/auth/ui";
import { TextArea, TextField } from "@/components/resume/fields";
import { JOB_CATEGORIES, LISTING_TYPE_LABELS, type JobCategory, type ListingType } from "@/data/jobs";
import { US_STATES } from "@/data/us-states";
import { authConfigured, getSupabase } from "@/lib/auth/supabase";
import { useAuth } from "@/lib/auth/useAuth";
import { safeHttpsUrl } from "@/lib/jobs/remote";

const selectClass =
  "mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-200";

const TYPES = (Object.keys(LISTING_TYPE_LABELS) as ListingType[]).filter((t) => t !== "program");

type Form = {
  title: string;
  employer: string;
  category: JobCategory;
  type: ListingType;
  description: string;
  minAge: string;
  state: string;
  city: string;
  paid: "yes" | "no";
  pay: string;
  hours: string;
  applyUrl: string;
  applyNote: string;
  deadline: string;
  authorized: boolean;
};

const EMPTY: Form = {
  title: "",
  employer: "",
  category: "retail",
  type: "job",
  description: "",
  minAge: "16",
  state: "",
  city: "",
  paid: "yes",
  pay: "",
  hours: "",
  applyUrl: "",
  applyNote: "",
  deadline: "",
  authorized: false,
};

/** Returns a message for the first problem, or "" when the form is ready. */
function problem(f: Form): string {
  if (f.title.trim().length < 3) return "Add a job title.";
  if (f.employer.trim().length < 2) return "Add the employer's name.";
  if (f.description.trim().length < 10) return "Add a short description (at least 10 characters).";
  if (!f.state) return "Choose a state.";
  if (f.city.trim().length < 2) return "Add the city or town.";
  if (f.hours.trim().length < 2) return "Add the typical hours.";
  if (!f.applyUrl.trim() && !f.applyNote.trim()) return "Add an apply link or instructions for how to apply.";
  if (f.applyUrl.trim() && !safeHttpsUrl(f.applyUrl.trim())) return "The apply link must start with https://";
  if (!f.authorized) return "Please confirm you are allowed to post this job.";
  return "";
}

export default function PostingForm() {
  const auth = useAuth();
  const [form, setForm] = useState<Form>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  if (!authConfigured) {
    return (
      <p className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
        Posting isn&apos;t turned on yet. It needs the site&apos;s database to be set up.
      </p>
    );
  }
  if (auth.status === "loading") return <p className="text-neutral-500">Loading…</p>;
  if (auth.status === "signedOut") {
    return (
      <p className="rounded-2xl border border-neutral-200 bg-white p-5 text-neutral-700">
        Please{" "}
        <Link href="/login" className="text-blue-700 underline">
          log in
        </Link>{" "}
        or{" "}
        <Link href="/signup" className="text-blue-700 underline">
          create an account
        </Link>{" "}
        to post a job. We ask for an account to limit spam.
      </p>
    );
  }
  if (done) {
    return (
      <div className="space-y-3">
        <Message kind="success">
          Thank you! We review every posting before it appears, so it may take a few days.
        </Message>
        <button
          type="button"
          onClick={() => {
            setForm(EMPTY);
            setDone(false);
          }}
          className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium hover:bg-neutral-50"
        >
          Post another job
        </button>
      </div>
    );
  }

  function set<K extends keyof Form>(key: K, value: Form[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const message = problem(form);
    if (message) {
      setError(message);
      return;
    }
    const supabase = getSupabase();
    if (!supabase) return;

    setBusy(true);
    setError("");
    const { error: dbError } = await supabase.from("postings").insert({
      status: "pending",
      source: "submission",
      verified: false,
      category: form.category,
      title: form.title.trim(),
      employer: form.employer.trim(),
      type: form.type,
      description: form.description.trim(),
      min_age: Number(form.minAge),
      state: form.state,
      city: form.city.trim(),
      paid: form.paid === "yes",
      pay: form.pay.trim() || null,
      hours: form.hours.trim(),
      apply_url: form.applyUrl.trim() ? safeHttpsUrl(form.applyUrl.trim()) : null,
      apply_note: form.applyNote.trim() || null,
      deadline: form.deadline || null,
    });
    setBusy(false);

    if (dbError) {
      setError(
        dbError.message.includes("Too many postings")
          ? "You've submitted the most postings allowed for today. Please try again tomorrow."
          : "We couldn't save your posting. Please check the details and try again.",
      );
      return;
    }
    setDone(true);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5">
      <TextField label="Job title" value={form.title} onChange={(e) => set("title", e.target.value)} maxLength={140} />
      <TextField label="Employer" value={form.employer} onChange={(e) => set("employer", e.target.value)} maxLength={140} />

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-neutral-800">
          Kind of work
          <select value={form.category} onChange={(e) => set("category", e.target.value as JobCategory)} className={selectClass}>
            {JOB_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-neutral-800">
          Type
          <select value={form.type} onChange={(e) => set("type", e.target.value as ListingType)} className={selectClass}>
            {TYPES.map((t) => (
              <option key={t} value={t}>
                {LISTING_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <TextArea
        label="Short description"
        rows={4}
        value={form.description}
        onChange={(e) => set("description", e.target.value)}
        maxLength={1500}
        hint="What the teen will do. Please don't include personal phone numbers or home addresses."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block text-sm font-medium text-neutral-800">
          Youngest age you will hire
          <select value={form.minAge} onChange={(e) => set("minAge", e.target.value)} className={selectClass}>
            {[14, 15, 16, 17, 18].map((age) => (
              <option key={age} value={age}>
                {age}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-neutral-800">
          State
          <select value={form.state} onChange={(e) => set("state", e.target.value)} className={selectClass}>
            <option value="">Choose…</option>
            {US_STATES.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <TextField label="City or town" value={form.city} onChange={(e) => set("city", e.target.value)} maxLength={80} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block text-sm font-medium text-neutral-800">
          Paid?
          <select value={form.paid} onChange={(e) => set("paid", e.target.value as "yes" | "no")} className={selectClass}>
            <option value="yes">Paid</option>
            <option value="no">Unpaid</option>
          </select>
        </label>
        <TextField label="Pay (optional)" value={form.pay} onChange={(e) => set("pay", e.target.value)} maxLength={120} placeholder="$15 an hour" />
        <TextField label="Typical hours" value={form.hours} onChange={(e) => set("hours", e.target.value)} maxLength={160} placeholder="Weekends, up to 15 hours" />
      </div>

      <TextField
        label="Apply link"
        type="url"
        value={form.applyUrl}
        onChange={(e) => set("applyUrl", e.target.value)}
        placeholder="https://"
        hint="Must start with https://. Or leave it blank and add instructions below."
      />
      <TextField label="How to apply (if no link)" value={form.applyNote} onChange={(e) => set("applyNote", e.target.value)} maxLength={240} />
      <TextField label="Apply by (optional)" type="date" value={form.deadline} onChange={(e) => set("deadline", e.target.value)} />

      <label className="flex items-start gap-2 text-sm text-neutral-700">
        <input type="checkbox" checked={form.authorized} onChange={(e) => set("authorized", e.target.checked)} className="mt-1" />
        I am allowed to post this job for this employer, and it follows the child labor laws for the state
        and the age I chose. I won&apos;t ask teens to pay for the job.
      </label>

      {error && <Message kind="error">{error}</Message>}

      <button
        type="submit"
        disabled={busy}
        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-40"
      >
        {busy ? "Sending…" : "Submit for review"}
      </button>
    </form>
  );
}
