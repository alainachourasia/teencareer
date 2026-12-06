"use client";

import { useSyncExternalStore } from "react";
import { isStateCode, type StateCode } from "@/data/us-states";

// One request per page load, shared by every component that asks.
// null = still loading, "" = couldn't tell, otherwise a state code.
let geoState: StateCode | "" | null = null;
let started = false;
const listeners = new Set<() => void>();

function load() {
  if (started) return;
  started = true;
  fetch("/api/geo")
    .then((res) => res.json() as Promise<{ state?: string | null }>)
    .then((data) => {
      geoState = data.state && isStateCode(data.state) ? data.state : "";
    })
    .catch(() => {
      geoState = "";
    })
    .finally(() => listeners.forEach((listener) => listener()));
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  load();
  return () => {
    listeners.delete(callback);
  };
}

/** The state guessed from the visitor's connection, if the host provides it. */
export function useGeoState(): { geoState: StateCode | ""; loading: boolean } {
  const value = useSyncExternalStore(
    subscribe,
    () => geoState,
    () => null,
  );
  return { geoState: value ?? "", loading: value === null };
}
