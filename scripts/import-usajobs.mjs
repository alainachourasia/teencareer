// Imports federal student internships from USAJOBS for the states where we have
// teen users. Official government postings are published right away.
//
//   node scripts/import-usajobs.mjs [--dry-run]
//
// Needs: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, USAJOBS_API_KEY, USAJOBS_EMAIL.
// (Request a free key at https://developer.usajobs.gov/apirequest/ and use the
// same email as the User-Agent.) Without them the script just says so and exits.

import { pathToFileURL } from "node:url";
import { adminClient, chunks, targetStates, todayIso } from "./lib/db.mjs";
import { fetchStudentPostings, mapUsajobsItem } from "./lib/usajobs.mjs";

/**
 * Adds new postings and refreshes the ones we already have. A posting you
 * rejected or are still reviewing is never changed or re-approved.
 */
export async function syncUsajobsRows(db, rows, { today, nowIso }) {
  const result = { inserted: 0, refreshed: 0, leftAlone: 0 };
  if (rows.length === 0) return result;

  const existing = new Map();
  for (const ids of chunks(rows.map((r) => r.external_id), 100)) {
    const { data, error } = await db
      .from("postings")
      .select("id, external_id, status")
      .eq("source", "usajobs")
      .in("external_id", ids);
    if (error) throw new Error(`lookup failed: ${error.message}`);
    for (const row of data ?? []) existing.set(row.external_id, row);
  }

  const fresh = rows.filter((r) => !existing.has(r.external_id));
  for (const batch of chunks(fresh, 100)) {
    const { error } = await db.from("postings").insert(batch);
    if (error) throw new Error(`insert failed: ${error.message}`);
    result.inserted += batch.length;
  }

  for (const row of rows) {
    const found = existing.get(row.external_id);
    if (!found) continue;
    if (found.status !== "approved") {
      result.leftAlone++;
      continue;
    }
    // Still listed today, so keep it fresh and pick up any changed dates or pay.
    const { error } = await db
      .from("postings")
      .update({
        last_confirmed: today,
        retrieved_at: nowIso,
        deadline: row.deadline,
        opens: row.opens,
        pay: row.pay,
        paid: row.paid,
      })
      .eq("id", found.id);
    if (error) throw new Error(`refresh failed: ${error.message}`);
    result.refreshed++;
  }
  return result;
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const { USAJOBS_API_KEY: apiKey, USAJOBS_EMAIL: email } = process.env;
  const db = adminClient();

  if (!db || !apiKey || !email) {
    console.log("USAJOBS import skipped: set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, USAJOBS_API_KEY and USAJOBS_EMAIL.");
    return;
  }

  const states = await targetStates(db, { max: 60 });
  if (states.length === 0) {
    console.log("USAJOBS import skipped: no teen accounts have a state yet.");
    return;
  }
  const targets = new Set(states.map((s) => s.state));
  console.log(`Looking for federal student internships in: ${[...targets].join(", ")}`);

  const items = await fetchStudentPostings({ apiKey, email });
  const today = todayIso();
  const nowIso = new Date().toISOString();
  const rows = items.flatMap((item) => mapUsajobsItem(item, { today, nowIso, targetStates: targets }));
  console.log(`USAJOBS returned ${items.length} student postings; ${rows.length} are in our states and still open.`);

  if (dryRun) {
    for (const row of rows.slice(0, 10)) console.log(`  [dry run] ${row.state} ${row.city}: ${row.title} (${row.employer})`);
    return;
  }
  const result = await syncUsajobsRows(db, rows, { today, nowIso });
  console.log(`Done: ${result.inserted} added, ${result.refreshed} refreshed, ${result.leftAlone} left alone (not approved).`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(`USAJOBS import failed: ${error.message}`);
    process.exit(1);
  });
}
