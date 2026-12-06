"use client";

import type { StateCode } from "@/data/us-states";
import { useGeoState } from "./useGeoState";

export type LocationSource = "ip" | null;

/**
 * The state to personalize the site for. Today this is only the guess from
 * the visitor's connection. When accounts are added, a logged-in teen's saved
 * state will take priority here, so no page needs to change.
 */
export function useMyLocation(): {
  state: StateCode | "";
  source: LocationSource;
  loading: boolean;
} {
  const { geoState, loading } = useGeoState();
  return { state: geoState, source: geoState ? "ip" : null, loading };
}
