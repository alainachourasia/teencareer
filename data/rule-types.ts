import type { StateCode } from "./us-states";

export type AgeBand = "14-15" | "16-17" | "18";

export const AGE_BANDS: { id: AgeBand; label: string }[] = [
  { id: "14-15", label: "Ages 14 and 15" },
  { id: "16-17", label: "Ages 16 and 17" },
  { id: "18", label: "Age 18" },
];

export type HourRule = { title: string; items: string[] };

export type Source = { label: string; url: string };

export type Permit = {
  summary: string;
  needs: string[];
  steps: string[];
  validity: string;
};

/**
 * Verified rules for one state. Only add a state here after reading its
 * official pages, and copy the rules instead of paraphrasing from memory.
 * States without an entry show the federal rules plus official links.
 */
export type StateRuleSet = {
  code: StateCode;
  name: string;
  lastChecked: string;
  sources: Source[];
  hotline?: { label: string; phone: string; hours: string };
  hours: Record<Exclude<AgeBand, "18">, HourRule[]>;
  supervisionNote?: string;
  permit?: Permit;
  bannedUnder18: string[];
  bannedUnder16Extra: string[];
  notes?: string[];
};
