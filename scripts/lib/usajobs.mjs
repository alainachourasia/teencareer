// USAJOBS (official U.S. government job board) importer logic.
// API docs: https://developer.usajobs.gov/api-reference/get-api-search
// Terms: public data may be stored and redistributed. We credit USAJOBS, link to
// the official announcement, show the retrieval date, and say we are not
// affiliated with the government (see components/jobs/JobBoard.tsx).

import { STATE_BY_NAME, STATE_NAME_BY_CODE, clean, httpsUrl } from "./postings.mjs";

const API = "https://data.usajobs.gov/api/search";

// Federal jobs generally require applicants to be at least 16.
export const USAJOBS_MIN_AGE = 16;

export function buildSearchUrl({ page = 1, perPage = 500 } = {}) {
  const params = new URLSearchParams({
    HiringPath: "student", // student programs, which is where internships live
    ResultsPerPage: String(perPage),
    Page: String(page),
    Fields: "full",
  });
  return `${API}?${params}`;
}

/** Runs the search and returns every item across pages (capped for politeness). */
export async function fetchStudentPostings({ fetchFn = fetch, apiKey, email, maxPages = 6 }) {
  const items = [];
  for (let page = 1; page <= maxPages; page++) {
    const response = await fetchFn(buildSearchUrl({ page }), {
      headers: { "User-Agent": email, "Authorization-Key": apiKey },
    });
    if (!response.ok) throw new Error(`USAJOBS returned HTTP ${response.status}`);
    const body = await response.json();
    const result = body?.SearchResult;
    const pageItems = result?.SearchResultItems ?? [];
    items.push(...pageItems);
    if (items.length >= (result?.SearchResultCountAll ?? 0) || pageItems.length === 0) break;
  }
  return items;
}

const CATEGORY_RULES = [
  [/information technology|computer|cyber|data science|statistic|mathemat|engineer|physical science|biolog|chemist|physicist|geolog|scien/i, "tech"],
  [/medical|health|nurs|pharmac|dental|veterinar|social science|psycholog|social work|public health/i, "health"],
  [/education|training|library|archiv|curator|teach/i, "kids"],
  [/park|forest|natural resources|agricultur|wildlife|fish|conservation|environmental/i, "animals"],
  [/visual information|arts|museum|writing|editing|public affairs|photograph|design/i, "arts"],
  [/recreation|athlet|fitness|sport/i, "sports"],
  [/food|cook|culinary/i, "food"],
  [/sales|retail|customer|store|cashier/i, "retail"],
];

export function categoryFor(descriptor) {
  const text = (descriptor.JobCategory ?? []).map((c) => c.Name).join(" ") + " " + (descriptor.PositionTitle ?? "");
  for (const [pattern, category] of CATEGORY_RULES) if (pattern.test(text)) return category;
  return "office";
}

function salaryText(descriptor) {
  const pay = descriptor.PositionRemuneration?.[0];
  const min = Number(pay?.MinimumRange);
  const max = Number(pay?.MaximumRange);
  if (!pay || !(max > 0)) return { paid: false, pay: null };
  const fmt = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
  const per = (pay.Description ?? "").toLowerCase() || "per year";
  const range = min > 0 && min !== max ? `${fmt(min)} to ${fmt(max)}` : fmt(max);
  return { paid: true, pay: clean(`${range} ${per}`, 120) };
}

/** "Point Loma Complex, San Diego, California" -> "Point Loma Complex, San Diego". */
function cityFrom(location, stateName) {
  const name = clean(location.CityName || location.LocationName || "", 120);
  const suffix = `, ${stateName}`;
  const city = name.toLowerCase().endsWith(suffix.toLowerCase()) ? name.slice(0, -suffix.length) : name;
  return clean(city, 80) || "See announcement";
}

const dateOnly = (value) => (typeof value === "string" ? value.slice(0, 10) : null);

/**
 * One USAJOBS item becomes zero or more rows, one per target state it covers.
 * `targetStates` is a Set of USPS codes (the states we have teen users in).
 */
export function mapUsajobsItem(item, { today, nowIso, targetStates }) {
  const d = item?.MatchedObjectDescriptor;
  const id = item?.MatchedObjectId;
  if (!d || !id) return [];

  const deadline = dateOnly(d.ApplicationCloseDate);
  if (deadline && deadline < today) return [];

  const sourceUrl = httpsUrl(d.PositionURI);
  if (!sourceUrl) return [];
  const applyUrl = httpsUrl(d.ApplyURI?.[0]) || sourceUrl;

  // Group the posting's locations by state.
  const byState = new Map();
  for (const location of d.PositionLocation ?? []) {
    const code = STATE_BY_NAME.get(String(location.CountrySubDivisionCode ?? "").toLowerCase());
    if (!code || !targetStates.has(code)) continue;
    const list = byState.get(code) ?? [];
    list.push(location);
    byState.set(code, list);
  }

  const summary = d.UserArea?.Details?.JobSummary || d.QualificationSummary || "";
  const description = clean(summary, 700) || clean(`${d.PositionTitle} at ${d.OrganizationName}.`, 700);
  const employer = clean([d.OrganizationName, d.DepartmentName].filter((v, i, a) => v && a.indexOf(v) === i).join(", "), 140);
  const { paid, pay } = salaryText(d);

  return [...byState.entries()].map(([state, locations]) => {
    const prettyState = STATE_NAME_BY_CODE.get(state) ?? state;
    return {
      status: "approved",
      source: "usajobs",
      source_url: sourceUrl,
      external_id: `${id}:${state}`,
      category: categoryFor(d),
      title: clean(d.PositionTitle, 140),
      employer: employer || "U.S. government agency",
      type: "internship",
      description,
      min_age: USAJOBS_MIN_AGE,
      state,
      city: locations.length > 1 ? "Multiple cities" : cityFrom(locations[0], prettyState),
      paid,
      pay,
      hours: clean(d.PositionSchedule?.[0]?.Name ?? "", 160) || "See the official announcement",
      apply_url: applyUrl,
      apply_note: null,
      opens: dateOnly(d.PublicationStartDate),
      deadline,
      seasonal: false,
      verified: true, // posted by the government agency itself
      last_confirmed: today,
      review_notes: null,
      retrieved_at: nowIso,
    };
  });
}
