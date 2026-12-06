"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import {
  JOB_CATEGORIES,
  LISTING_TYPE_LABELS,
  categoryLabel,
  listings,
  type JobCategory,
  type Listing,
  type ListingType,
} from "@/data/jobs";
import { MA_MUNICIPALITIES } from "@/data/massachusetts-cities";
import { US_STATES, stateName, type StateCode } from "@/data/us-states";
import {
  citiesOf,
  defaultFilters,
  formatDate,
  formatLocation,
  isActive,
  matches,
  sortListings,
  type Filters,
} from "@/lib/jobs/filter";
import { usePostings } from "@/lib/jobs/usePostings";
import { useMyLocation } from "@/lib/location/useMyLocation";

function subscribeNever() {
  return () => {};
}

// Today's date in the visitor's time zone. Empty on the server so the page
// never shows a list that was filtered against the build date.
function useToday(): string {
  return useSyncExternalStore(
    subscribeNever,
    () => new Date().toLocaleDateString("en-CA"),
    () => "",
  );
}

const selectClass =
  "mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-200";

function Select({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-sm font-medium text-neutral-800">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)} className={selectClass}>
        {children}
      </select>
    </label>
  );
}

function Badge({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "blue" | "green" | "amber" }) {
  const tones = {
    neutral: "bg-neutral-100 text-neutral-700",
    blue: "bg-blue-100 text-blue-800",
    green: "bg-green-100 text-green-800",
    amber: "bg-amber-100 text-amber-900",
  };
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

/** Credits where a real posting came from, as its source asks. */
function SourceNote({ listing }: { listing: Listing }) {
  if (listing.source === "usajobs") {
    return (
      <p className="mt-3 text-xs text-neutral-500">
        Source:{" "}
        {listing.sourceUrl ? (
          <a href={listing.sourceUrl} target="_blank" rel="noreferrer" className="underline">
            USAJOBS
          </a>
        ) : (
          "USAJOBS"
        )}
        {listing.retrievedAt ? `, retrieved ${formatDate(listing.retrievedAt)}` : ""}. TeenCareer is
        not operated, sponsored, or endorsed by the U.S. government. Apply using the official
        announcement.
      </p>
    );
  }
  if (listing.source === "web_search") {
    return (
      <p className="mt-3 text-xs text-neutral-500">
        Found on the employer&apos;s website and reviewed by TeenCareer.{" "}
        {listing.sourceUrl && (
          <a href={listing.sourceUrl} target="_blank" rel="noreferrer" className="underline">
            View the original posting
          </a>
        )}{" "}
        and check it before you apply.
      </p>
    );
  }
  if (listing.source === "submission") {
    return <p className="mt-3 text-xs text-neutral-500">Submitted by the employer and reviewed by TeenCareer.</p>;
  }
  return null;
}

function ListingCard({ listing }: { listing: Listing }) {
  return (
    <article className="rounded-2xl border border-neutral-200 bg-white p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="blue">{LISTING_TYPE_LABELS[listing.type]}</Badge>
        <Badge>{categoryLabel(listing.category)}</Badge>
        <Badge tone={listing.paid ? "green" : "amber"}>{listing.paid ? "Paid" : "Unpaid"}</Badge>
        <Badge>Ages {listing.minAge}+</Badge>
        {listing.sample && <Badge tone="amber">Sample</Badge>}
        {listing.verified && <Badge tone="green">Verified</Badge>}
      </div>
      <h3 className="mt-3 text-lg font-semibold">{listing.title}</h3>
      <p className="text-sm text-neutral-600">
        {listing.employer} · {formatLocation(listing)}
      </p>
      <p className="mt-3 text-sm text-neutral-700">{listing.description}</p>
      <dl className="mt-3 grid gap-1 text-sm text-neutral-700 sm:grid-cols-2">
        <div>
          <dt className="inline font-medium">Hours: </dt>
          <dd className="inline">{listing.hours}</dd>
        </div>
        {listing.pay && (
          <div>
            <dt className="inline font-medium">Pay: </dt>
            <dd className="inline">{listing.pay}</dd>
          </div>
        )}
        {listing.opens && (
          <div>
            <dt className="inline font-medium">Applications opened: </dt>
            <dd className="inline">{formatDate(listing.opens)}</dd>
          </div>
        )}
        {listing.deadline && (
          <div>
            <dt className="inline font-medium">Apply by: </dt>
            <dd className="inline">{formatDate(listing.deadline)}</dd>
          </div>
        )}
        <div>
          <dt className="inline font-medium">Last confirmed: </dt>
          <dd className="inline">{formatDate(listing.lastConfirmed)}</dd>
        </div>
      </dl>
      <div className="mt-4">
        {listing.applyUrl ? (
          <a
            href={listing.applyUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            How to apply
          </a>
        ) : (
          <p className="text-sm italic text-neutral-500">{listing.applyNote}</p>
        )}
      </div>
      <SourceNote listing={listing} />
    </article>
  );
}

export default function JobBoard() {
  const today = useToday();
  const { state: myState } = useMyLocation();
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  // null = follow the visitor's own state; "any" = the visitor picked all states.
  const [stateChoice, setStateChoice] = useState<StateCode | "any" | null>(null);
  const state: StateCode | "" =
    stateChoice === null ? myState : stateChoice === "any" ? "" : stateChoice;

  // Real postings from the database replace the samples as soon as any exist.
  const remote = usePostings();
  const board = remote.status === "ready" && remote.postings.length > 0 ? remote.postings : listings;

  const active = useMemo(
    () => (today ? board.filter((l) => isActive(l, today)) : []),
    [today, board],
  );
  const cities = useMemo(
    () => citiesOf(active.filter((l) => !state || l.state === state)),
    [active, state],
  );
  const types = useMemo(
    () =>
      (Object.keys(LISTING_TYPE_LABELS) as ListingType[]).filter((type) =>
        active.some((l) => l.type === type),
      ),
    [active],
  );
  const results = useMemo(
    () => sortListings(active.filter((l) => matches(l, { ...filters, state }))),
    [active, filters, state],
  );

  function set<K extends keyof Filters>(key: K, value: Filters[K]) {
    setFilters((f) => ({ ...f, [key]: value }));
  }

  function chooseState(value: string) {
    setStateChoice(value === "any" ? "any" : (value as StateCode));
    set("city", "any");
  }

  if (!today || remote.status === "loading") {
    return <p className="text-neutral-500">Loading listings…</p>;
  }

  const hasSample = active.some((l) => l.sample);

  return (
    <div>
      {hasSample && (
        <p className="mb-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          <strong>These are sample listings.</strong> They show how the board will work and are not
          real openings. Verified listings are coming.
        </p>
      )}

      <div className="grid gap-4 rounded-2xl border border-neutral-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-3">
        <Select
          label="What interests you?"
          value={filters.category}
          onChange={(v) => set("category", v as JobCategory | "any")}
        >
          <option value="any">All interests</option>
          {JOB_CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </Select>
        <Select label="My age" value={String(filters.age)} onChange={(v) => set("age", Number(v))}>
          {[14, 15, 16, 17, 18].map((age) => (
            <option key={age} value={age}>
              {age}
            </option>
          ))}
        </Select>
        <Select label="State" value={state || "any"} onChange={chooseState}>
          <option value="any">All states</option>
          {US_STATES.map((s) => (
            <option key={s.code} value={s.code}>
              {s.name}
            </option>
          ))}
        </Select>
        <Select
          label="Type"
          value={filters.type}
          onChange={(v) => set("type", v as ListingType | "any")}
        >
          <option value="any">All types</option>
          {types.map((type) => (
            <option key={type} value={type}>
              {LISTING_TYPE_LABELS[type]}
            </option>
          ))}
        </Select>
        <Select
          label="Pay"
          value={filters.pay}
          onChange={(v) => set("pay", v as Filters["pay"])}
        >
          <option value="any">Paid or unpaid</option>
          <option value="paid">Paid only</option>
          <option value="unpaid">Unpaid only</option>
        </Select>
        <Select
          label="City or town"
          value={state ? filters.city : "any"}
          onChange={(v) => set("city", v)}
        >
          <option value="any">{state ? `Anywhere in ${stateName(state)}` : "Pick a state first"}</option>
          {state && cities.length > 0 && (
            <optgroup label="With listings now">
              {cities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </optgroup>
          )}
          {state === "MA" && (
            <optgroup label="All Massachusetts cities and towns (A to Z)">
              {MA_MUNICIPALITIES.map((town) => (
                <option key={town} value={town}>
                  {town}
                </option>
              ))}
            </optgroup>
          )}
        </Select>
      </div>

      <p className="mb-3 mt-5 text-sm text-neutral-600" aria-live="polite">
        {results.length} {results.length === 1 ? "listing" : "listings"} found
      </p>

      {results.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-neutral-300 p-8 text-center text-neutral-500">
          {state && filters.city !== "any"
            ? `No listings in ${filters.city}, ${state} yet. Try a nearby town or all of ${stateName(state)}.`
            : filters.category !== "any"
              ? `No ${categoryLabel(filters.category).toLowerCase()} listings match yet${state ? ` in ${stateName(state)}` : ""}. Try "All interests", another state, or a different age.`
              : state
                ? `No listings in ${stateName(state)} yet. Try "All states" or change the other filters.`
                : "No listings match these filters. Try a different type."}
        </p>
      ) : (
        <div className="space-y-4">
          {results.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      )}

      <p className="mt-8 text-sm text-neutral-600">
        Under 18? You need a youth work permit before you start, and there are limits on hours and
        jobs. See the{" "}
        <Link href="/jobs-guide" className="text-blue-700 underline">
          work rules for teens
        </Link>
        . Never pay an employer for a job, training, or equipment.
      </p>
    </div>
  );
}
