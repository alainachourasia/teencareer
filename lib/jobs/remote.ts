import type { JobCategory, Listing, ListingType } from "@/data/jobs";

// The columns the public is allowed to read (see supabase/schema.sql). Asking for
// any other column, or for "*", is refused by the database.
export const POSTING_COLUMNS =
  "id, source, source_url, category, title, employer, type, description, min_age, state, city, " +
  "paid, pay, hours, apply_url, apply_note, opens, deadline, seasonal, verified, last_confirmed, retrieved_at";

export type PostingRow = {
  id: string;
  source: "submission" | "usajobs" | "web_search";
  source_url: string | null;
  category: JobCategory;
  title: string;
  employer: string;
  type: ListingType;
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
  retrieved_at: string | null;
};

/** Links must be https. Anything else is dropped rather than shown. */
export function safeHttpsUrl(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

export function rowToListing(row: PostingRow): Listing {
  const applyUrl = safeHttpsUrl(row.apply_url);
  return {
    id: row.id,
    category: row.category,
    title: row.title,
    employer: row.employer,
    type: row.type,
    description: row.description,
    minAge: row.min_age,
    // The database guarantees a valid two-letter state. For Massachusetts the
    // city is checked against our town list when the row is entered by hand.
    state: row.state,
    city: row.city,
    paid: row.paid,
    pay: row.pay ?? undefined,
    hours: row.hours,
    applyUrl,
    applyNote: row.apply_note ?? (applyUrl ? undefined : "See the original posting for how to apply."),
    opens: row.opens ?? undefined,
    deadline: row.deadline ?? undefined,
    seasonal: row.seasonal || undefined,
    verified: row.verified,
    lastConfirmed: row.last_confirmed,
    source: row.source,
    sourceUrl: safeHttpsUrl(row.source_url),
    retrievedAt: row.retrieved_at ? row.retrieved_at.slice(0, 10) : undefined,
  } as Listing;
}
