import assert from "node:assert/strict";
import { test } from "node:test";
import { syncUsajobsRows } from "../import-usajobs.mjs";
import { buildSearchUrl, categoryFor, fetchStudentPostings, mapUsajobsItem } from "../lib/usajobs.mjs";
import { fakeDb } from "./fakes.mjs";

const ctx = { today: "2026-12-06", nowIso: "2026-12-06T09:00:00.000Z", targetStates: new Set(["MA", "TX"]) };

// Shaped like the documented USAJOBS Search response.
function item(overrides = {}, descriptorOverrides = {}) {
  return {
    MatchedObjectId: "800001",
    MatchedObjectDescriptor: {
      PositionID: "ABC-123",
      PositionTitle: "Student Trainee (Biology)",
      PositionURI: "https://www.usajobs.gov/job/800001",
      ApplyURI: ["https://www.usajobs.gov/job/800001?PostingChannelID=RESTAPI"],
      PositionLocation: [
        { LocationName: "Woods Hole, Massachusetts", CountrySubDivisionCode: "Massachusetts", CityName: "Woods Hole, Massachusetts" },
      ],
      OrganizationName: "National Oceanic and Atmospheric Administration",
      DepartmentName: "Department of Commerce",
      JobCategory: [{ Name: "Biological Sciences", Code: "0400" }],
      PositionSchedule: [{ Name: "Part-time", Code: "2" }],
      PositionRemuneration: [{ MinimumRange: "24000", MaximumRange: "31000", RateIntervalCode: "PA", Description: "Per Year" }],
      PublicationStartDate: "2026-11-20T00:00:00Z",
      ApplicationCloseDate: "2027-02-01T00:00:00Z",
      UserArea: { Details: { JobSummary: "Help scientists <b>collect</b> and log ocean samples." } },
      ...descriptorOverrides,
    },
    ...overrides,
  };
}

test("maps a posting in one of our states to an approved USAJOBS internship row", () => {
  const rows = mapUsajobsItem(item(), ctx);
  assert.equal(rows.length, 1);
  const row = rows[0];
  assert.equal(row.status, "approved");
  assert.equal(row.source, "usajobs");
  assert.equal(row.verified, true);
  assert.equal(row.type, "internship");
  assert.equal(row.min_age, 16);
  assert.equal(row.state, "MA");
  assert.equal(row.city, "Woods Hole", "state name removed from the city");
  assert.equal(row.external_id, "800001:MA");
  assert.equal(row.category, "tech");
  assert.equal(row.paid, true);
  assert.equal(row.pay, "$24,000 to $31,000 per year");
  assert.equal(row.hours, "Part-time");
  assert.equal(row.opens, "2026-11-20");
  assert.equal(row.deadline, "2027-02-01");
  assert.equal(row.description, "Help scientists collect and log ocean samples.", "HTML stripped");
  assert.equal(row.employer, "National Oceanic and Atmospheric Administration, Department of Commerce");
  assert.equal(row.source_url, "https://www.usajobs.gov/job/800001");
  assert.ok(row.apply_url.startsWith("https://www.usajobs.gov/job/800001"));
});

test("postings outside our states, expired postings and malformed items are skipped", () => {
  const elsewhere = item({}, { PositionLocation: [{ LocationName: "Boise, Idaho", CountrySubDivisionCode: "Idaho" }] });
  assert.deepEqual(mapUsajobsItem(elsewhere, ctx), []);
  assert.deepEqual(mapUsajobsItem(item({}, { ApplicationCloseDate: "2026-12-01T00:00:00Z" }), ctx), []);
  assert.deepEqual(mapUsajobsItem(item({}, { PositionURI: "http://insecure.example" }), ctx), []);
  assert.deepEqual(mapUsajobsItem({}, ctx), []);
  assert.deepEqual(mapUsajobsItem(null, ctx), []);
});

test("a posting covering two of our states becomes one row per state", () => {
  const multi = item({}, {
    PositionLocation: [
      { LocationName: "Boston, Massachusetts", CountrySubDivisionCode: "Massachusetts" },
      { LocationName: "Worcester, Massachusetts", CountrySubDivisionCode: "Massachusetts" },
      { LocationName: "Austin, Texas", CountrySubDivisionCode: "Texas" },
      { LocationName: "Boise, Idaho", CountrySubDivisionCode: "Idaho" },
    ],
  });
  const rows = mapUsajobsItem(multi, ctx);
  assert.deepEqual(rows.map((r) => r.external_id).sort(), ["800001:MA", "800001:TX"]);
  assert.equal(rows.find((r) => r.state === "MA").city, "Multiple cities");
  assert.equal(rows.find((r) => r.state === "TX").city, "Austin");
});

test("unpaid or unknown pay is marked unpaid, and categories fall back to office", () => {
  const rows = mapUsajobsItem(item({}, { PositionRemuneration: [{ MinimumRange: "0", MaximumRange: "0" }] }), ctx);
  assert.equal(rows[0].paid, false);
  assert.equal(rows[0].pay, null);
  assert.equal(categoryFor({ JobCategory: [{ Name: "Miscellaneous" }], PositionTitle: "Clerk" }), "office");
  assert.equal(categoryFor({ JobCategory: [{ Name: "Information Technology" }], PositionTitle: "Intern" }), "tech");
  assert.equal(categoryFor({ JobCategory: [{ Name: "Park Ranger" }], PositionTitle: "Intern" }), "animals");
});

test("the search URL asks for student postings, 500 per page", () => {
  const url = new URL(buildSearchUrl({ page: 2 }));
  assert.equal(url.origin + url.pathname, "https://data.usajobs.gov/api/search");
  assert.equal(url.searchParams.get("HiringPath"), "student");
  assert.equal(url.searchParams.get("ResultsPerPage"), "500");
  assert.equal(url.searchParams.get("Page"), "2");
});

test("fetching sends the required headers, pages through results and stops", async () => {
  const calls = [];
  const pages = [
    { SearchResult: { SearchResultCountAll: 3, SearchResultItems: [item(), item()] } },
    { SearchResult: { SearchResultCountAll: 3, SearchResultItems: [item()] } },
  ];
  const fetchFn = async (url, options) => {
    calls.push({ url, headers: options.headers });
    return { ok: true, json: async () => pages[calls.length - 1] };
  };
  const items = await fetchStudentPostings({ fetchFn, apiKey: "KEY", email: "me@example.test" });
  assert.equal(items.length, 3);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].headers["Authorization-Key"], "KEY");
  assert.equal(calls[0].headers["User-Agent"], "me@example.test");
});

test("a failed USAJOBS request raises instead of importing nothing silently", async () => {
  const fetchFn = async () => ({ ok: false, status: 401 });
  await assert.rejects(() => fetchStudentPostings({ fetchFn, apiKey: "BAD", email: "x@y.test" }), /HTTP 401/);
});

test("sync adds new rows, refreshes approved ones, and never touches rejected or pending ones", async () => {
  const rows = ["1:MA", "2:MA", "3:MA", "4:MA"].map((external_id) => ({
    ...mapUsajobsItem(item(), ctx)[0],
    external_id,
    deadline: "2027-03-01",
  }));
  const db = fakeDb({
    postings: [
      { id: "id-2", external_id: "2:MA", status: "approved", source: "usajobs" },
      { id: "id-3", external_id: "3:MA", status: "rejected", source: "usajobs" },
      { id: "id-4", external_id: "4:MA", status: "pending", source: "usajobs" },
    ],
  });
  const result = await syncUsajobsRows(db, rows, { today: "2026-12-06", nowIso: "2026-12-06T09:00:00.000Z" });
  assert.deepEqual(result, { inserted: 1, refreshed: 1, leftAlone: 2 });

  const inserts = db.calls.filter((c) => c.op === "insert");
  assert.equal(inserts.length, 1);
  assert.deepEqual(inserts[0].rows.map((r) => r.external_id), ["1:MA"]);

  const updates = db.calls.filter((c) => c.op === "update");
  assert.equal(updates.length, 1);
  assert.deepEqual(updates[0].filters, [["eq", "id", "id-2"]]);
  assert.equal(updates[0].values.last_confirmed, "2026-12-06");
  assert.equal(updates[0].values.deadline, "2027-03-01");
  assert.equal("status" in updates[0].values, false, "an update never changes status");
});

test("sync with nothing to do makes no database calls", async () => {
  const db = fakeDb({ postings: [] });
  assert.deepEqual(await syncUsajobsRows(db, [], { today: "2026-12-06", nowIso: "x" }), { inserted: 0, refreshed: 0, leftAlone: 0 });
  assert.equal(db.calls.length, 0);
});
