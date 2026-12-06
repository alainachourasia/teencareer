"use client";

import type { StateCode } from "@/data/us-states";
import { useAuth } from "@/lib/auth/useAuth";
import { useGeoState } from "./useGeoState";

export type LocationSource = "account" | "ip" | null;

/**
 * The state to personalize the site for. A logged-in teen's saved state wins.
 * Otherwise it's a best guess from the visitor's connection.
 */
export function useMyLocation(): {
  state: StateCode | "";
  source: LocationSource;
  loading: boolean;
} {
  const auth = useAuth();
  const { geoState, loading: geoLoading } = useGeoState();

  if (auth.status === "signedIn" && auth.state) {
    return { state: auth.state, source: "account", loading: false };
  }
  return {
    state: geoState,
    source: geoState ? "ip" : null,
    loading: auth.status === "loading" || geoLoading,
  };
}
