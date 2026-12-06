import type { StateCode } from "@/data/us-states";

export type ZipRanges = ReadonlyArray<readonly [number, number, StateCode]>;

export type ZipResult =
  | { ok: true; state: StateCode }
  | { ok: false; reason: "format" | "unsupported" };

/** Accepts "02134", "02134-1234", or "02134 1234". Returns the 5 digits, or null. */
export function normalizeZip(input: string): string | null {
  const match = input.trim().match(/^(\d{5})(?:[-\s]?\d{4})?$/);
  return match ? match[1] : null;
}

/**
 * Finds the state for a ZIP code. "unsupported" means the ZIP is well formed
 * but isn't in the 50 states or DC (for example military mail or a territory).
 */
export function lookupZip(input: string, ranges: ZipRanges): ZipResult {
  const zip = normalizeZip(input);
  if (!zip) return { ok: false, reason: "format" };

  const value = Number(zip);
  let low = 0;
  let high = ranges.length - 1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    const [start, end, state] = ranges[mid];
    if (value < start) high = mid - 1;
    else if (value > end) low = mid + 1;
    else return { ok: true, state };
  }
  return { ok: false, reason: "unsupported" };
}
