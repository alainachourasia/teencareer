import assert from "node:assert/strict";
import { test } from "node:test";
import { envOr, prepareRows, saveCandidates } from "../discover-postings.mjs";
import { DEFAULT_MODEL, discoverForState, extractCandidates, searchPrompt, searchState } from "../lib/discover.mjs";
import { fakeAnthropic, fakeDb, searchBlocks, textBlock } from "./fakes.mjs";

const options = { stateName: "Massachusetts", stateCode: "MA", today: "2026-12-06", model: DEFAULT_MODEL, effort: "medium", maxSearches: 4 };
const ctx = { today: "2026-12-06", nowIso: "2026-12-06T09:00:00.000Z" };

const candidate = (patch = {}) => ({
  title: "Camp Counselor Aide",
  employer: "Pine Lake Day Camp",
  category: "kids",
  type: "seasonal",
  description: "Help lead games for younger campers. Training provided.",
  minAge: 15,
  state: "MA",
  city: "Lowell",
  paid: true,
  pay: null,
  hours: "Summer weekdays",
  sourceUrl: "https://pinelakecamp.example/staff",
  applyUrl: null,
  deadline: "2027-05-01",
  ...patch,
});

test("the search uses the web search tool with a state location and the use limit", async () => {
  const client = fakeAnthropic({ create: [{ stop_reason: "end_turn", content: [...searchBlocks, textBlock("Found: Pine Lake Day Camp.")], usage: {} }] });
  const { notes } = await searchState(client, options);
  assert.equal(notes, "Found: Pine Lake Day Camp.");

  const request = client.requests.create[0];
  assert.equal(request.model, "claude-opus-5-5");
  assert.equal(request.output_config.effort, "medium");
  const tool = request.tools[0];
  assert.equal(tool.type, "web_search_20260209");
  assert.equal(tool.name, "web_search");
  assert.equal(tool.max_uses, 4);
  assert.deepEqual(tool.user_location, { type: "approximate", region: "Massachusetts", country: "US" });
  assert.match(request.messages[0].content, /Massachusetts/);
  assert.match(request.messages[0].content, /aged 14 to 18/);
});

test("a paused turn is sent back so the server can continue it", async () => {
  const paused = { stop_reason: "pause_turn", content: [...searchBlocks, textBlock("partial")], usage: {} };
  const done = { stop_reason: "end_turn", content: [textBlock("Final notes.")], usage: {} };
  const client = fakeAnthropic({ create: [paused, paused, done] });

  const { notes } = await searchState(client, options);
  assert.equal(notes, "Final notes.");
  assert.equal(client.requests.create.length, 3);

  const second = client.requests.create[1].messages;
  assert.equal(second.length, 2, "original prompt plus the paused assistant turn");
  assert.equal(second[1].role, "assistant");
  assert.deepEqual(second[1].content, paused.content, "the paused content is passed back unchanged");
  assert.equal(client.requests.create[2].messages.length, 3);
});

test("a search that never stops pausing gives up instead of looping forever", async () => {
  const paused = { stop_reason: "pause_turn", content: [textBlock("...")], usage: {} };
  const client = fakeAnthropic({ create: Array.from({ length: 20 }, () => paused) });
  await assert.rejects(() => searchState(client, options), /kept pausing/);
  assert.ok(client.requests.create.length <= 8);
});

test("a refusal is reported as an error", async () => {
  const client = fakeAnthropic({ create: [{ stop_reason: "refusal", stop_details: { category: "general_harms" }, content: [], usage: {} }] });
  await assert.rejects(() => searchState(client, options), /declined.*general_harms/);
});

test("API errors bubble up so the state is counted as failed", async () => {
  const client = fakeAnthropic({ create: [new Error("overloaded")] });
  await assert.rejects(() => searchState(client, options), /overloaded/);
});

test("extraction sends the notes with a JSON schema and returns the parsed list", async () => {
  const client = fakeAnthropic({ parse: [{ stop_reason: "end_turn", parsed_output: { candidates: [candidate()] } }] });
  const list = await extractCandidates(client, { ...options, notes: "Pine Lake Day Camp is hiring." });
  assert.equal(list.length, 1);
  assert.equal(list[0].employer, "Pine Lake Day Camp");

  const request = client.requests.parse[0];
  assert.equal(request.output_config.effort, "medium");
  assert.ok(request.output_config.format, "structured output format is set");
  assert.match(request.messages[0].content, /<notes>\nPine Lake Day Camp is hiring\.\n<\/notes>/);
  assert.match(request.messages[0].content, /state code MA/);
});

test("no notes means no second API call", async () => {
  const client = fakeAnthropic();
  assert.deepEqual(await extractCandidates(client, { ...options, notes: "" }), []);
  assert.equal(client.requests.parse.length, 0);
});

test("a parse failure or refusal yields no candidates, not a crash", async () => {
  assert.deepEqual(
    await extractCandidates(fakeAnthropic({ parse: [{ stop_reason: "refusal", parsed_output: null }] }), { ...options, notes: "x" }),
    [],
  );
  assert.deepEqual(
    await extractCandidates(fakeAnthropic({ parse: [{ stop_reason: "end_turn", parsed_output: null }] }), { ...options, notes: "x" }),
    [],
  );
});

test("discoverForState runs search then extraction", async () => {
  const client = fakeAnthropic({
    create: [{ stop_reason: "end_turn", content: [textBlock("notes about a camp")], usage: { server_tool_use: { web_search_requests: 3 } } }],
    parse: [{ stop_reason: "end_turn", parsed_output: { candidates: [candidate()] } }],
  });
  const result = await discoverForState(client, options);
  assert.equal(result.candidates.length, 1);
  assert.equal(result.usage.server_tool_use.web_search_requests, 3);
  assert.match(client.requests.parse[0].messages[0].content, /notes about a camp/);
});

test("the prompt asks for safe, real, teen-appropriate postings", () => {
  const prompt = searchPrompt({ stateName: "Texas", today: "2026-12-06" });
  assert.match(prompt, /Texas/);
  assert.match(prompt, /OWN website/);
  assert.match(prompt, /pay money/);
  assert.match(prompt, /alcohol/);
});

test("prepareRows keeps good rows, dedupes, and drops wrong-state or invalid ones with reasons", () => {
  const { rows, dropped } = prepareRows(
    [
      candidate(),
      candidate({ title: "Duplicate listing of the same page" }),
      candidate({ sourceUrl: "https://other.example/job", state: "NH" }),
      candidate({ sourceUrl: "http://insecure.example/job" }),
      candidate({ sourceUrl: "https://expired.example/job", deadline: "2026-01-01" }),
      candidate({ sourceUrl: "https://ok2.example/job", minAge: null }),
    ],
    "MA",
    ctx,
  );
  assert.deepEqual(rows.map((r) => r.source_url), ["https://pinelakecamp.example/staff", "https://ok2.example/job"]);
  assert.equal(rows[1].min_age, 18);
  assert.deepEqual(dropped, { "unknown state": 1, "no https source link": 1, "deadline already passed": 1 });
  assert.ok(rows.every((r) => r.status === "pending" && r.verified === false && r.source === "web_search"));
});

test("saving uses ignore-duplicates so reviewed postings are never overwritten", async () => {
  const { rows } = prepareRows([candidate(), candidate({ sourceUrl: "https://b.example/job" })], "MA", ctx);
  const db = fakeDb({ postings: [{ source: "web_search", external_id: rows[0].external_id, status: "rejected" }] });

  const added = await saveCandidates(db, rows);
  assert.equal(added, 1, "only the genuinely new posting counts");
  const call = db.calls.find((c) => c.op === "upsert");
  assert.equal(call.options.ignoreDuplicates, true);
  assert.equal(call.options.onConflict, "source,external_id");
  assert.equal(await saveCandidates(db, []), 0);
});

test("a database failure while saving is raised", async () => {
  const { rows } = prepareRows([candidate()], "MA", ctx);
  await assert.rejects(() => saveCandidates(fakeDb({ failOn: "upsert" }), rows), /save failed/);
});

test("unset GitHub variables arrive as empty strings and must fall back to defaults", () => {
  assert.equal(envOr("", "claude-opus-5-5"), "claude-opus-5-5");
  assert.equal(envOr("   ", 6), 6);
  assert.equal(envOr(undefined, "medium"), "medium");
  assert.equal(envOr("low", "medium"), "low");
  assert.equal(envOr(" 3 ", 6), "3");
  assert.equal(Number(envOr("", 6)), 6, "an empty search limit must not become 0");
});
