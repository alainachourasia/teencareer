// Turns raw candidates (from USAJOBS or the daily web search) into database rows.
// Pure functions only, so they can be unit tested without a network or database.

import { createHash } from "node:crypto";
import { JOB_CATEGORIES, LISTING_TYPE_LABELS } from "../../data/jobs.ts";
import { US_STATES } from "../../data/us-states.ts";

export const CATEGORY_IDS = JOB_CATEGORIES.map((c) => c.id);
export const TYPE_IDS = Object.keys(LISTING_TYPE_LABELS).filter((t) => t !== "program");
export const STATE_CODES = US_STATES.map((s) => s.code);
export const STATE_BY_NAME = new Map(US_STATES.map((s) => [s.name.toLowerCase(), s.code]));
export const STATE_NAME_BY_CODE = new Map(US_STATES.map((s) => [s.code, s.name]));

/** Remove tags, control characters and extra spaces, then cap the length. */
export function clean(value, max) {
  if (typeof value !== "string") return "";
  const text = value
    .replace(/<[^>]*>/g, " ")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

/** Returns a normalized https URL, or "" if the value isn't a usable https link. */
export function httpsUrl(value) {
  if (typeof value !== "string") return "";
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:") return "";
    url.hash = "";
    return url.toString();
  } catch {
    return "";
  }
}

export function urlHash(url) {
  return createHash("sha256").update(url).digest("hex").slice(0, 32);
}

const isoDate = (value) => (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null);

// Words that mean a job might be off limits to minors. These don't reject a
// posting, they tell the reviewer what to double-check.
const RISKY = [
  [/\b(forklift|pallet jack|heavy equipment|machinery)\b/i, "operating equipment"],
  [/\b(alcohol|bartend\w*|bar staff|beer|wine|liquor|cocktail)\b/i, "alcohol"],
  [/\b(roof\w*|ladder\w*|scaffold\w*)\b/i, "roofing or heights"],
  [/\b(driv(?:er|ing)|delivery driver|chauffeur|cdl)\b/i, "driving"],
  [/\b(construction|demolition|excavat\w*|welding)\b/i, "construction"],
  [/\b(firearm\w*|armed|weapon\w*|security guard)\b/i, "firearms or security"],
  [/\b(meat (?:slicer|grinder|saw)|slaughter\w*|butcher\w*)\b/i, "meat processing"],
  [/\b(fryer|deep fry\w*|open flame|bak(?:e|ing) )\b/i, "kitchen equipment (limits apply under 16)"],
  [/\b(night shift|overnight|after 10 ?pm|midnight)\b/i, "late hours"],
  [/\b(door[- ]to[- ]door|commission[- ]only|sign waving)\b/i, "door-to-door or commission sales"],
  [/\b(pay (?:a )?fee|upfront (?:fee|payment)|buy (?:your own )?(?:kit|starter)|training fee)\b/i, "asks the worker to pay (possible scam)"],
];

export function reviewFlags(text) {
  const hits = RISKY.filter(([pattern]) => pattern.test(text)).map(([, label]) => label);
  return hits.length ? `Check youth-labor rules: mentions ${hits.join("; ")}.` : null;
}

/**
 * Validates one candidate from the daily web search and returns a row for the
 * `postings` table (always status "pending"), or the reason it was rejected.
 */
export function normalizeWebCandidate(raw, { today, nowIso }) {
  const sourceUrl = httpsUrl(raw?.sourceUrl);
  if (!sourceUrl) return { ok: false, reason: "no https source link" };

  const title = clean(raw.title, 140);
  const employer = clean(raw.employer, 140);
  const description = clean(raw.description, 1500);
  const city = clean(raw.city, 80);
  const hours = clean(raw.hours ?? "", 160) || "See the original posting";
  const state = typeof raw.state === "string" ? raw.state.toUpperCase() : "";

  if (title.length < 3) return { ok: false, reason: "missing title" };
  if (employer.length < 2) return { ok: false, reason: "missing employer" };
  if (description.length < 10) return { ok: false, reason: "missing description" };
  if (city.length < 2) return { ok: false, reason: "missing city" };
  if (!STATE_CODES.includes(state)) return { ok: false, reason: "unknown state" };
  if (!CATEGORY_IDS.includes(raw.category)) return { ok: false, reason: "unknown category" };
  if (!TYPE_IDS.includes(raw.type)) return { ok: false, reason: "unknown type" };

  const deadline = isoDate(raw.deadline);
  if (deadline && deadline < today) return { ok: false, reason: "deadline already passed" };

  // Never guess a minimum age. If the page doesn't state one, assume the oldest
  // teens (18) so the posting isn't shown to younger teens by mistake. The
  // reviewer lowers it after checking.
  const statedAge = Number.isInteger(raw.minAge) && raw.minAge >= 14 && raw.minAge <= 18 ? raw.minAge : null;
  const notes = [
    statedAge === null ? "Minimum age not stated on the page. Set to 18 until you confirm it." : null,
    typeof raw.paid === "boolean" ? null : "Pay not stated on the page. Marked unpaid until you confirm it.",
    reviewFlags(`${title} ${description}`),
  ].filter(Boolean);

  const applyUrl = httpsUrl(raw.applyUrl) || sourceUrl;

  return {
    ok: true,
    row: {
      status: "pending",
      source: "web_search",
      source_url: sourceUrl,
      external_id: urlHash(sourceUrl),
      category: raw.category,
      title,
      employer,
      type: raw.type,
      description,
      min_age: statedAge ?? 18,
      state,
      city,
      paid: raw.paid === true,
      pay: clean(raw.pay ?? "", 120) || null,
      hours,
      apply_url: applyUrl,
      apply_note: null,
      deadline,
      seasonal: false,
      verified: false,
      last_confirmed: today,
      review_notes: notes.join(" ") || null,
      retrieved_at: nowIso,
    },
  };
}
