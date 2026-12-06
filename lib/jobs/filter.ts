import type { JobCategory, Listing, ListingType } from "@/data/jobs";
import type { StateCode } from "@/data/us-states";

export const STALE_AFTER_DAYS = 60;

export type Filters = {
  age: number;
  /** USPS state code, or "" for all states. */
  state: StateCode | "";
  category: JobCategory | "any";
  type: ListingType | "any";
  pay: "any" | "paid" | "unpaid";
  city: string;
};

export const defaultFilters: Filters = { age: 15, state: "", category: "any", type: "any", pay: "any", city: "any" };

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}

/**
 * Decides, from today's date alone, whether a listing should be shown.
 *
 * - Seasonal programs (seasonal: true) show only from `opens` through
 *   `deadline`, inclusive. With no confirmed dates they stay hidden.
 * - Other listings are hidden before `opens`, after `deadline`, and when they
 *   haven't been re-confirmed in STALE_AFTER_DAYS.
 *
 * Dates are YYYY-MM-DD strings, so plain string comparison orders them.
 */
export function isActive(listing: Listing, today: string): boolean {
  if (listing.seasonal) {
    if (!listing.opens || !listing.deadline) return false;
    return listing.opens <= today && today <= listing.deadline;
  }
  if (listing.opens && listing.opens > today) return false;
  if (listing.deadline && listing.deadline < today) return false;
  return daysBetween(listing.lastConfirmed, today) <= STALE_AFTER_DAYS;
}

export function matches(listing: Listing, filters: Filters): boolean {
  if (listing.minAge > filters.age) return false;
  if (filters.state && listing.state !== filters.state) return false;
  if (filters.category !== "any" && listing.category !== filters.category) return false;
  if (filters.type !== "any" && listing.type !== filters.type) return false;
  if (filters.pay === "paid" && !listing.paid) return false;
  if (filters.pay === "unpaid" && listing.paid) return false;
  if (filters.city !== "any" && listing.city !== filters.city) return false;
  return true;
}

/** Verified first, then soonest deadline, then title. */
export function sortListings(list: Listing[]): Listing[] {
  return [...list].sort((a, b) => {
    if (a.verified !== b.verified) return a.verified ? -1 : 1;
    const da = a.deadline ?? "9999-12-31";
    const db = b.deadline ?? "9999-12-31";
    if (da !== db) return da < db ? -1 : 1;
    return a.title.localeCompare(b.title);
  });
}

const LAST_CITIES = ["Multiple cities", "Remote"];

export function citiesOf(list: Listing[]): string[] {
  const rank = (city: string) => LAST_CITIES.indexOf(city);
  return [...new Set(list.map((l) => l.city))].sort((a, b) => {
    const ra = rank(a);
    const rb = rank(b);
    if (ra !== rb) {
      if (ra === -1) return -1;
      if (rb === -1) return 1;
      return ra - rb;
    }
    return a.localeCompare(b);
  });
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** "Worcester, MA", "Remote (MA)", or "Multiple cities in MA". */
export function formatLocation(listing: Listing): string {
  if (listing.city === "Remote") return `Remote (${listing.state})`;
  if (listing.city === "Multiple cities") return `Multiple cities in ${listing.state}`;
  return `${listing.city}, ${listing.state}`;
}
