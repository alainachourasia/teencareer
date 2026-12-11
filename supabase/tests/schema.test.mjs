// Database security tests. Run with: npm run test:db
// Uses an in-memory Postgres (PGlite) with Supabase's roles and default grants simulated.
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const schema = readFileSync(new URL("../schema.sql", import.meta.url), "utf8");
const db = new PGlite();

// Mimic Supabase: roles, an auth schema, and its generous default grants.
await db.exec(`
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}'::jsonb,
    created_at timestamptz default now(), last_sign_in_at timestamptz, email_confirmed_at timestamptz);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`);

await db.exec(schema);
await db.exec(schema); // running it twice must work

const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  -> " + detail : ""}`); };

async function as(role, sub, fn) {
  await db.exec(`set role ${role}; select set_config('request.jwt.claim.sub', '${sub ?? ""}', false);`);
  try { return await fn(); } finally { await db.exec("reset role;"); }
}
async function fails(role, sub, sql, params = []) {
  try { await as(role, sub, () => db.query(sql, params)); return null; } catch (e) { return e.message; }
}
async function runs(role, sub, sql, params = []) {
  return as(role, sub, () => db.query(sql, params));
}

const alice = "11111111-1111-1111-1111-111111111111";
const bob = "22222222-2222-2222-2222-222222222222";
await db.exec(`insert into auth.users (id, email, raw_user_meta_data) values
  ('${alice}', 'alice@example.test', '{"state":"MA"}'),
  ('${bob}', 'bob@example.test', '{"state":"ma"}'),
  (gen_random_uuid(), 'carol@example.test', '{"state":"TX"}'),
  (gen_random_uuid(), 'dan@example.test', '{}');`);

const base = {
  category: "retail", title: "Grocery Bagger", employer: "Sample Market", type: "job",
  description: "Bag groceries and help customers.", min_age: 14, state: "MA", city: "Springfield",
  paid: true, hours: "After school", apply_url: "https://example.test/apply",
};
const cols = (o) => Object.keys(o);
const vals = (o) => Object.values(o);
const insertSql = (o) => `insert into public.postings (${cols(o).join(",")}) values (${cols(o).map((_, i) => "$" + (i + 1)).join(",")})`;
const submission = (extra = {}) => ({ status: "pending", source: "submission", verified: false, ...base, ...extra });

// 1. Submitting
const firstError = await fails("authenticated", alice, insertSql(submission()), vals(submission()));
check("signed-in user can submit a pending posting", firstError === null, firstError ?? "");
check("submission is stored as pending with the user's id",
  (await db.query("select status, submitted_by from public.postings where title='Grocery Bagger'")).rows[0].submitted_by === alice);
check("submitter id defaults to the signed-in user", (async () => true)() && (await fails("authenticated", bob, insertSql(submission({ title: "Default Owner" })), vals(submission({ title: "Default Owner" })))) === null
  && (await db.query("select submitted_by from public.postings where title='Default Owner'")).rows[0].submitted_by === bob);
const err = (name, e) => check(name, e !== null, e ? e.split("\n")[0].slice(0, 90) : "NOT BLOCKED");
err("cannot self-approve", await fails("authenticated", alice, insertSql(submission({ status: "approved", title: "Self approve" })), vals(submission({ status: "approved", title: "Self approve" }))));
err("cannot mark own posting verified", await fails("authenticated", alice, insertSql(submission({ verified: true, title: "Self verify" })), vals(submission({ verified: true, title: "Self verify" }))));
err("cannot submit as another user", await fails("authenticated", alice, insertSql({ ...submission({ title: "Impersonate" }), submitted_by: bob }), vals({ ...submission({ title: "Impersonate" }), submitted_by: bob })));
err("cannot pretend to be a USAJOBS import", await fails("authenticated", alice, insertSql(submission({ source: "usajobs", title: "Fake gov" })), vals(submission({ source: "usajobs", title: "Fake gov" }))));
err("cannot set private columns (review_notes)", await fails("authenticated", alice, insertSql({ ...submission({ title: "Notes" }), review_notes: "x" }), vals({ ...submission({ title: "Notes" }), review_notes: "x" })));
err("anonymous visitors cannot submit", await fails("anon", null, insertSql(submission({ title: "Anon" })), vals(submission({ title: "Anon" }))));

// 2. Data rules
err("http:// apply links are rejected", await fails("authenticated", alice, insertSql(submission({ apply_url: "http://insecure.test", title: "Http" })), vals(submission({ apply_url: "http://insecure.test", title: "Http" }))));
err("javascript: links are rejected", await fails("authenticated", alice, insertSql(submission({ apply_url: "javascript:alert(1)", title: "Js" })), vals(submission({ apply_url: "javascript:alert(1)", title: "Js" }))));
err("min age 13 is rejected", await fails("authenticated", alice, insertSql(submission({ min_age: 13, title: "Age13" })), vals(submission({ min_age: 13, title: "Age13" }))));
err("must have an apply link or a note", await fails("authenticated", alice, insertSql(submission({ apply_url: null, title: "NoApply" })), vals(submission({ apply_url: null, title: "NoApply" }))));
err("unknown category is rejected", await fails("authenticated", alice, insertSql(submission({ category: "crime", title: "Cat" })), vals(submission({ category: "crime", title: "Cat" }))));
err("lowercase state is rejected", await fails("authenticated", alice, insertSql(submission({ state: "ma", title: "St" })), vals(submission({ state: "ma", title: "St" }))));
err("description over 1500 chars is rejected", await fails("authenticated", alice, insertSql(submission({ description: "x".repeat(1501), title: "Long" })), vals(submission({ description: "x".repeat(1501), title: "Long" }))));

// 3. Daily cap (alice has 1 so far; allow 9 more, the 11th must fail)
let capError = null;
for (let i = 0; i < 10; i++) {
  const e = await fails("authenticated", alice, insertSql(submission({ title: `Bulk posting ${i}` })), vals(submission({ title: `Bulk posting ${i}` })));
  if (e) { capError = { at: i, message: e }; break; }
}
check("11th submission in a day is blocked", capError !== null && capError.at === 9, capError ? `blocked at extra #${capError.at + 1}: ${capError.message.slice(0, 60)}` : "never blocked");

// 4. Reading
await db.query("insert into public.postings (status, source, source_url, external_id, category, title, employer, type, description, min_age, state, city, paid, hours, apply_url, verified) values ('approved','usajobs','https://www.usajobs.gov/job/1','1','office','Student Intern','Dept of Example','internship','A federal student internship.',16,'MA','Boston',true,'Full time','https://www.usajobs.gov/job/1',true)");
const publicCols = "id, title, employer, state, min_age, apply_url, verified";
const anonRows = (await runs("anon", null, `select ${publicCols} from public.postings`)).rows;
check("anonymous visitors see only approved postings", anonRows.length === 1 && anonRows[0].title === "Student Intern", `${anonRows.length} row(s)`);
err("public cannot read submitted_by", await fails("anon", null, "select submitted_by from public.postings"));
err("public cannot read review_notes", await fails("authenticated", alice, "select review_notes from public.postings"));
err("select * is not allowed for the public (must list columns)", await fails("anon", null, "select * from public.postings"));
check("even the submitter cannot see their own pending postings (only the 1 approved row is visible)", (await runs("authenticated", alice, "select id from public.postings")).rows.length === 1);

// 5. Tampering
err("users cannot update postings", await fails("authenticated", alice, "update public.postings set status = 'approved'"));
err("users cannot delete postings", await fails("authenticated", alice, "delete from public.postings"));
err("anonymous cannot update postings", await fails("anon", null, "update public.postings set title = 'hacked'"));

// 6. Service role (the daily jobs) and the user counts function
check("service role can insert an approved USAJOBS posting",
  (await fails("service_role", null, insertSql({ status: "approved", source: "usajobs", external_id: "2", source_url: "https://www.usajobs.gov/job/2", ...base, title: "Another Intern", verified: true }), vals({ status: "approved", source: "usajobs", external_id: "2", source_url: "https://www.usajobs.gov/job/2", ...base, title: "Another Intern", verified: true }))) === null);
check("two states of one posting can share a source_url", (await fails("service_role", null, insertSql({ status: "approved", source: "usajobs", external_id: "2:NH", source_url: "https://www.usajobs.gov/job/2", ...base, state: "NH", title: "Another Intern (NH)", verified: true }), vals({ status: "approved", source: "usajobs", external_id: "2:NH", source_url: "https://www.usajobs.gov/job/2", ...base, state: "NH", title: "Another Intern (NH)", verified: true }))) === null);
err("the same source + external id cannot be stored twice", await fails("service_role", null, insertSql({ status: "pending", source: "usajobs", external_id: "2", ...base, title: "Dupe2" }), vals({ status: "pending", source: "usajobs", external_id: "2", ...base, title: "Dupe2" })));
const counts = (await runs("service_role", null, "select state, users from public.user_state_counts() order by state")).rows;
check("service role gets per-state user counts (case-normalized, blanks ignored)",
  JSON.stringify(counts.map((r) => [r.state, Number(r.users)])) === JSON.stringify([["MA", 2], ["TX", 1]]), JSON.stringify(counts));
err("signed-in users cannot call user_state_counts", await fails("authenticated", alice, "select * from public.user_state_counts()"));
err("anonymous cannot call user_state_counts", await fails("anon", null, "select * from public.user_state_counts()"));

// 7. Account deletion
await runs("authenticated", bob, "select public.delete_my_account()");
check("delete_my_account removes only the caller", (await db.query("select count(*)::int as n from auth.users where id = $1", [bob])).rows[0].n === 0 && (await db.query("select count(*)::int as n from auth.users")).rows[0].n === 3);
err("anonymous cannot call delete_my_account", await fails("anon", null, "select public.delete_my_account()"));
check("deleting a user keeps their postings (submitted_by becomes null)", (await db.query("select count(*)::int as n from public.postings where title = 'Default Owner' and submitted_by is null")).rows[0].n === 1);


// ---------------------------------------------------------------- admins
const root = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
const mod = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";
const teen = "cccccccc-cccc-cccc-cccc-cccccccccccc";
await db.exec(`insert into auth.users (id, email, raw_user_meta_data) values
  ('${root}', 'owner@example.test', '{"state":"MA"}'),
  ('${mod}', 'mod@example.test', '{"state":"TX"}'),
  ('${teen}', 'teen@example.test', '{"state":"MA"}');
  insert into public.admins (user_id, note) values ('${root}', 'owner'), ('${mod}', 'helper');`);

const pendingRows = (await db.query("select id from public.postings where status = 'pending' order by created_at limit 3")).rows.map((r) => r.id);
check("setup: there are pending postings to review", pendingRows.length === 3);

// Non-admins
const approvedBefore = (await db.query("select count(*)::int as n from public.postings where status = 'approved'")).rows[0].n;
check("is_admin() is false for a normal signed-in user", (await runs("authenticated", teen, "select public.is_admin() as a")).rows[0].a === false);
check("is_admin() is true for an admin", (await runs("authenticated", root, "select public.is_admin() as a")).rows[0].a === true);
check("a user can see their own admin row and no one else's", (await runs("authenticated", mod, "select user_id from public.admins")).rows.length === 1);
check("a normal user sees no admin rows", (await runs("authenticated", teen, "select user_id from public.admins")).rows.length === 0);
err("a user cannot make themselves an admin", await fails("authenticated", teen, "insert into public.admins (user_id) values ($1)", [teen]));
err("an admin cannot add admins from the website either", await fails("authenticated", root, "insert into public.admins (user_id) values ($1)", [teen]));
err("an admin cannot remove admins from the website", await fails("authenticated", root, "delete from public.admins"));
err("nobody can read the audit table directly", await fails("authenticated", root, "select * from public.admin_actions"));
err("nobody can write the audit table directly", await fails("authenticated", root, "insert into public.admin_actions (action) values ('x')"));
err("non-admin cannot list postings for review", await fails("authenticated", teen, "select * from public.admin_list_postings('pending')"));
err("non-admin cannot approve postings", await fails("authenticated", teen, "select public.admin_review_postings($1::uuid[], 'approved')", [pendingRows]));
err("non-admin cannot edit postings", await fails("authenticated", teen, "select public.admin_update_posting($1::uuid, 16)", [pendingRows[0]]));
err("non-admin cannot list admins", await fails("authenticated", teen, "select * from public.admin_list_admins()"));
err("non-admin cannot read the audit log", await fails("authenticated", teen, "select * from public.admin_audit_log()"));
for (const call of [
  "select * from public.admin_list_postings('pending')",
  "select public.admin_review_postings(array[gen_random_uuid()], 'approved')",
  "select public.admin_update_posting(gen_random_uuid(), 16)",
  "select * from public.admin_list_admins()",
  "select * from public.admin_audit_log()",
  "select public.is_admin()",
]) err(`anonymous cannot call: ${call.slice(0, 48)}`, await fails("anon", null, call));
err("require_admin() is not callable from the website", await fails("authenticated", root, "select public.require_admin()"));
check("refused approvals changed nothing", (await db.query("select count(*)::int as n from public.postings where status = 'approved'")).rows[0].n === approvedBefore);

// Admins
const listed = (await runs("authenticated", root, "select * from public.admin_list_postings('pending')")).rows;
const pendingNow = (await db.query("select count(*)::int as n from public.postings where status = 'pending'")).rows[0].n;
check("an admin sees every pending posting, with review notes", listed.length === pendingNow && "review_notes" in listed[0]);
check("the admin list does not expose who submitted it", !("submitted_by" in listed[0]));
err("an invalid status is refused", await fails("authenticated", root, "select * from public.admin_list_postings('everything')"));

const changed = (await runs("authenticated", root, "select public.admin_review_postings($1::uuid[], 'approved') as n", [pendingRows])).rows[0].n;
check("an admin can approve postings in bulk", changed === 3, `changed ${changed}`);
const after = (await db.query("select status, verified, reviewed_at, last_confirmed from public.postings where id = $1", [pendingRows[0]])).rows[0];
check("approving marks them verified, reviewed and fresh", after.status === "approved" && after.verified === true && after.reviewed_at !== null && String(after.last_confirmed).length > 0);
check("approved postings become public", (await runs("anon", null, "select id from public.postings where id = $1", [pendingRows[0]])).rows.length === 1);
check("approving again changes nothing", (await runs("authenticated", root, "select public.admin_review_postings($1::uuid[], 'approved') as n", [pendingRows])).rows[0].n === 0);
check("an admin can reject (and it clears verified)", (await runs("authenticated", mod, "select public.admin_review_postings($1::uuid[], 'rejected') as n", [[pendingRows[2]]])).rows[0].n === 1
  && (await db.query("select verified from public.postings where id = $1", [pendingRows[2]])).rows[0].verified === false);
check("a rejected posting is not public", (await runs("anon", null, "select id from public.postings where id = $1", [pendingRows[2]])).rows.length === 0);
err("more than 200 at once is refused", await fails("authenticated", root, "select public.admin_review_postings(array(select gen_random_uuid() from generate_series(1, 201)), 'approved')"));
err("an empty selection is refused", await fails("authenticated", root, "select public.admin_review_postings('{}'::uuid[], 'approved')"));
err("an invalid review status is refused", await fails("authenticated", root, "select public.admin_review_postings($1::uuid[], 'deleted')", [pendingRows]));

await runs("authenticated", root, "select public.admin_update_posting($1::uuid, 17, null, null, '$16 an hour', null)", [pendingRows[1]]);
const edited = (await db.query("select min_age, pay, title from public.postings where id = $1", [pendingRows[1]])).rows[0];
check("an admin can edit a posting; blank arguments leave fields alone", edited.min_age === 17 && edited.pay === "$16 an hour" && edited.title.length > 0);
err("edits still obey the data rules (min age 13)", await fails("authenticated", root, "select public.admin_update_posting($1::uuid, 13)", [pendingRows[1]]));
err("editing a missing posting is refused", await fails("authenticated", root, "select public.admin_update_posting(gen_random_uuid(), 16)"));

const admins = (await runs("authenticated", mod, "select * from public.admin_list_admins()")).rows;
check("an admin can see who the admins are", admins.length === 2 && admins.some((a) => a.email === "owner@example.test"));

const log = (await runs("authenticated", mod, "select * from public.admin_audit_log(50)")).rows;
const approvals = log.filter((l) => l.action === "review_postings");
check("every admin action is logged with the admin's email", approvals.length >= 3 && approvals.every((l) => l.admin_email));
check("the log records who approved what", approvals.some((l) => l.admin_email === "owner@example.test" && l.details.status === "approved" && l.details.changed === 3)
  && approvals.some((l) => l.admin_email === "mod@example.test" && l.details.status === "rejected"));
check("refused actions are not logged as successes", !log.some((l) => l.admin_email === "teen@example.test"));
check("edits are logged too", log.some((l) => l.action === "update_posting" && l.details.min_age === 17));

// Removing an admin account keeps the history readable.
await db.exec(`delete from auth.users where id = '${mod}'`);
check("deleting an admin's account removes their admin row", (await db.query("select count(*)::int as n from public.admins where user_id = $1", [mod])).rows[0].n === 1 === false);
const kept = (await db.query("select admin_id, admin_email from public.admin_actions where admin_email = 'mod@example.test' limit 1")).rows[0];
check("their past actions stay in the log with their email", kept && kept.admin_id === null && kept.admin_email === "mod@example.test");
err("a removed admin loses access immediately", await fails("authenticated", mod, "select * from public.admin_list_postings('pending')"));

// ---------------------------------------------------------------- sign-ins list
await db.exec(`update auth.users set last_sign_in_at = now() - interval '2 days', email_confirmed_at = now() where id = '${teen}';
  update auth.users set last_sign_in_at = now(), email_confirmed_at = now() where id = '${root}';`);
err("non-admin cannot see who logs in", await fails("authenticated", teen, "select * from public.admin_list_signins()"));
err("anonymous cannot see who logs in", await fails("anon", null, "select * from public.admin_list_signins()"));
const viewsBefore = (await db.query("select count(*)::int as n from public.admin_actions where action = 'view_signins'")).rows[0].n;
check("refused attempts are not logged as views", viewsBefore === 0);
const signins = (await runs("authenticated", root, "select * from public.admin_list_signins()")).rows;
const everyone = (await db.query("select count(*)::int as n from auth.users")).rows[0].n;
check("an admin sees every account", signins.length === everyone, `${signins.length} of ${everyone}`);
check("the most recent login is listed first", signins[0].email === "owner@example.test" && signins[1].email === "teen@example.test");
const teenRow = signins.find((r) => r.email === "teen@example.test");
check("each row has state, last login, confirmed and admin flag", teenRow.state === "MA" && teenRow.last_sign_in_at !== null && teenRow.email_confirmed === true && teenRow.admin === false && signins[0].admin === true);
check("accounts that never logged in are listed too, with no login time", signins.some((r) => r.last_sign_in_at === null));
check("only these columns are returned (no passwords or tokens)", Object.keys(teenRow).sort().join() === "admin,email,email_confirmed,last_sign_in_at,signed_up_at,state,user_id");
check("viewing the list is logged with the admin's email", (await db.query("select admin_email from public.admin_actions where action = 'view_signins'")).rows[0]?.admin_email === "owner@example.test");

const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
