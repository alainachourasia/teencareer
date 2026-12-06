import assert from "node:assert/strict";
import { test } from "node:test";
import { clean, httpsUrl, normalizeWebCandidate, reviewFlags, urlHash } from "../lib/postings.mjs";

const ctx = { today: "2026-12-06", nowIso: "2026-12-06T09:00:00.000Z" };

const good = {
  title: "Scooper and Counter Help",
  employer: "Main Street Creamery",
  category: "food",
  type: "job",
  description: "Serve ice cream, run the register, and keep the counter clean. No experience needed.",
  minAge: 15,
  state: "MA",
  city: "Amherst",
  paid: true,
  pay: "$15 an hour",
  hours: "Weekends and summer evenings",
  sourceUrl: "https://mainstreetcreamery.example/jobs#apply",
  applyUrl: null,
  deadline: null,
};

test("a good candidate becomes a pending, unverified web_search row", () => {
  const result = normalizeWebCandidate(good, ctx);
  assert.equal(result.ok, true);
  const row = result.row;
  assert.equal(row.status, "pending");
  assert.equal(row.source, "web_search");
  assert.equal(row.verified, false);
  assert.equal(row.min_age, 15);
  assert.equal(row.source_url, "https://mainstreetcreamery.example/jobs", "fragment removed");
  assert.equal(row.apply_url, row.source_url, "falls back to the posting page");
  assert.equal(row.external_id, urlHash(row.source_url));
  assert.equal(row.last_confirmed, "2026-12-06");
  assert.equal(row.review_notes, null);
});

test("rejects candidates that cannot be trusted", () => {
  const reason = (patch) => normalizeWebCandidate({ ...good, ...patch }, ctx).reason;
  assert.equal(reason({ sourceUrl: "http://insecure.example/job" }), "no https source link");
  assert.equal(reason({ sourceUrl: "javascript:alert(1)" }), "no https source link");
  assert.equal(reason({ sourceUrl: "" }), "no https source link");
  assert.equal(reason({ title: "ab" }), "missing title");
  assert.equal(reason({ employer: "" }), "missing employer");
  assert.equal(reason({ description: "short" }), "missing description");
  assert.equal(reason({ city: "" }), "missing city");
  assert.equal(reason({ state: "ZZ" }), "unknown state");
  assert.equal(reason({ category: "crime" }), "unknown category");
  assert.equal(reason({ type: "program" }), "unknown type", "programs come from official sources only");
  assert.equal(reason({ deadline: "2026-12-01" }), "deadline already passed");
});

test("an unstated minimum age is set to 18 and flagged, never guessed", () => {
  const { row } = normalizeWebCandidate({ ...good, minAge: null }, ctx);
  assert.equal(row.min_age, 18);
  assert.match(row.review_notes, /Minimum age not stated/);
  const tooYoung = normalizeWebCandidate({ ...good, minAge: 12 }, ctx).row;
  assert.equal(tooYoung.min_age, 18, "ages under 14 are not trusted");
});

test("unknown pay is flagged and marked unpaid", () => {
  const { row } = normalizeWebCandidate({ ...good, paid: null, pay: null }, ctx);
  assert.equal(row.paid, false);
  assert.match(row.review_notes, /Pay not stated/);
});

test("risky wording is flagged for the reviewer", () => {
  assert.match(reviewFlags("Bartender needed, must drive a forklift"), /alcohol/);
  assert.match(reviewFlags("Bartender needed, must drive a forklift"), /equipment/);
  assert.match(reviewFlags("Roofing helper"), /roofing/);
  assert.match(reviewFlags("Pay a $50 training fee to start"), /scam/);
  assert.equal(reviewFlags("Friendly cashier for our bakery"), null);
  const { row } = normalizeWebCandidate({ ...good, description: "Deliver pizzas as a delivery driver at night." }, ctx);
  assert.match(row.review_notes, /driving/);
});

test("clean strips tags and control characters and caps length", () => {
  assert.equal(clean("<b>Hello</b>\u0000 <script>x</script>  world", 50), "Hello x world");
  assert.equal(clean("a".repeat(30), 10).length, 10);
  assert.equal(clean(42, 10), "");
});

test("httpsUrl only accepts https links", () => {
  assert.equal(httpsUrl("https://a.example/x#y"), "https://a.example/x");
  assert.equal(httpsUrl("http://a.example"), "");
  assert.equal(httpsUrl("ftp://a.example"), "");
  assert.equal(httpsUrl("not a url"), "");
  assert.equal(httpsUrl(null), "");
});
