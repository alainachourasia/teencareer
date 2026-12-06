// Daily web search for teen jobs and internships in the states where we have
// users. Finds postings on small business sites, community pages, and free job
// boards, and saves them as PENDING candidates. Nothing found here is shown to
// teens until a person approves it in the Supabase Table Editor.
//
//   node scripts/discover-postings.mjs [--dry-run] [--state=MA]
//
// Needs: ANTHROPIC_API_KEY, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
// Optional: DISCOVERY_MODEL (default claude-opus-5-5), DISCOVERY_EFFORT (default
// medium), DISCOVERY_MAX_SEARCHES per state (default 6), DISCOVERY_MAX_STATES (default 8).
// Web search is billed per search on top of token costs. Lower the limits above
// to spend less.

import Anthropic from "@anthropic-ai/sdk";
import { pathToFileURL } from "node:url";
import { adminClient, targetStates, todayIso } from "./lib/db.mjs";
import { DEFAULT_MODEL, discoverForState } from "./lib/discover.mjs";
import { STATE_NAME_BY_CODE, STATE_CODES, normalizeWebCandidate } from "./lib/postings.mjs";

/** GitHub passes unset variables as empty strings, so treat "" like "not set". */
export function envOr(value, fallback) {
  const text = typeof value === "string" ? value.trim() : "";
  return text === "" ? fallback : text;
}

/** Saves new candidates as pending. Anything already stored is left exactly as it is. */
export async function saveCandidates(db, rows) {
  if (rows.length === 0) return 0;
  const { data, error } = await db
    .from("postings")
    .upsert(rows, { onConflict: "source,external_id", ignoreDuplicates: true })
    .select("id");
  if (error) throw new Error(`save failed: ${error.message}`);
  return data?.length ?? 0;
}

/** Validates a state's candidates and returns the rows worth saving plus why others were dropped. */
export function prepareRows(candidates, stateCode, { today, nowIso }) {
  const rows = [];
  const dropped = {};
  const seen = new Set();
  for (const raw of candidates) {
    // The model must report the state we asked about, or we can't trust the row.
    const result = normalizeWebCandidate({ ...raw, state: raw.state === stateCode ? raw.state : "" }, { today, nowIso });
    if (!result.ok) {
      dropped[result.reason] = (dropped[result.reason] ?? 0) + 1;
      continue;
    }
    if (seen.has(result.row.external_id)) continue;
    seen.add(result.row.external_id);
    rows.push(result.row);
  }
  return { rows, dropped };
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const only = args.find((a) => a.startsWith("--state="))?.slice("--state=".length).toUpperCase();
  const env = process.env;

  if (!env.ANTHROPIC_API_KEY && !env.ANTHROPIC_AUTH_TOKEN) {
    console.log("Daily search skipped: set ANTHROPIC_API_KEY (plus SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY).");
    return;
  }
  const db = adminClient(env);
  if (!db && !(dryRun && only)) {
    console.log("Daily search skipped: set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
    return;
  }

  let states;
  if (only) {
    if (!STATE_CODES.includes(only)) throw new Error(`unknown state ${only}`);
    states = [{ state: only, users: 0 }];
  } else {
    states = await targetStates(db, { max: Number(envOr(env.DISCOVERY_MAX_STATES, 8)) });
  }
  if (states.length === 0) {
    console.log("Daily search skipped: no teen accounts have a state yet.");
    return;
  }

  const client = new Anthropic();
  const model = envOr(env.DISCOVERY_MODEL, DEFAULT_MODEL);
  const effort = envOr(env.DISCOVERY_EFFORT, "medium");
  const maxSearches = Number(envOr(env.DISCOVERY_MAX_SEARCHES, 6));
  const today = todayIso();
  const nowIso = new Date().toISOString();

  let failures = 0;
  let totalNew = 0;
  for (const { state, users } of states) {
    const stateName = STATE_NAME_BY_CODE.get(state);
    try {
      const { candidates, usage } = await discoverForState(client, {
        stateName,
        stateCode: state,
        today,
        model,
        effort,
        maxSearches,
      });
      const { rows, dropped } = prepareRows(candidates, state, { today, nowIso });
      const searches = usage?.server_tool_use?.web_search_requests ?? "?";
      const dropNote = Object.keys(dropped).length ? ` (dropped: ${JSON.stringify(dropped)})` : "";

      if (dryRun) {
        console.log(`${state} (${users} users): ${candidates.length} found, ${rows.length} usable, ${searches} searches${dropNote}`);
        for (const row of rows) console.log(`  [dry run] ${row.city}: ${row.title} (${row.employer}) ${row.source_url}`);
        continue;
      }
      const added = await saveCandidates(db, rows);
      totalNew += added;
      console.log(`${state} (${users} users): ${candidates.length} found, ${added} new pending, ${searches} searches${dropNote}`);
    } catch (error) {
      failures++;
      console.error(`${state}: failed: ${error.message}`);
    }
  }

  console.log(`Done: ${totalNew} new postings waiting for your review.`);
  if (failures === states.length) process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(`Daily search failed: ${error.message}`);
    process.exit(1);
  });
}
