# TeenCareer

Career-readiness website for teens ages 14 to 18: first resume, interview practice, and (later) job and internship matches.

## Status

- Landing page
- First-resume builder at `/resume` (saves in the browser only, print or save as PDF)
- Work rules guide at `/jobs-guide` for every state. It always shows the federal rules (`data/federal-rules.ts`, from U.S. Department of Labor Fact Sheet #43). A state with verified detailed rules (`data/state-rules.ts`, currently only Massachusetts in `data/massachusetts-rules.ts`) shows those first. Any other state shows a notice plus links to that state's labor office and the DOL state table. Never add a state's numbers without reading its official pages.
- The state comes from the visitor's connection: `/api/geo` reads headers that Vercel (`x-vercel-ip-*`) or Cloudflare (`cf-ipcountry`, `cf-region-code`, with visitor location headers turned on) add. No third-party service is called and nothing is stored. It returns nothing on localhost or other hosts, and it is only a guess (VPNs and mobile networks can be wrong).
- Job and internship board at `/jobs`, filterable by interest (`category` in `data/jobs.ts`: art, sports, food, and so on), age, state, type, paid/unpaid, and city (it starts on the visitor's state). Every listing needs a `category`. Listings live in `data/jobs.ts`. **All current entries are sample data** (`sample: true`) and show a banner; replace them with confirmed openings. Listings past their deadline, or not re-confirmed (`lastConfirmed`) in 60 days, are hidden automatically.
- Every listing has a `state` (USPS code) and a `city`. For Massachusetts, the city filter lists all 351 cities and towns (`data/massachusetts-cities.ts`) and TypeScript checks the spelling. Other states list the cities that have listings. Use "Remote" or "Multiple cities" where they fit.
- Seasonal programs: a listing with `seasonal: true` shows only from `opens` through `deadline` (inclusive) and hides itself outside that window. With no dates it stays hidden. The check runs in the visitor's browser against today's date, so no redeploy is needed when a window opens or closes. No programs are on the site yet.

- Accounts (email and password, via Supabase). A logged-in teen's saved state decides which state's rules show. Logged-out visitors get the federal rules plus the IP-guessed state, and a prompt to log in. Pages: `/signup`, `/login`, `/account` (change state, change password, delete account), `/privacy`. Accounts stay off until Supabase keys are added (see below), and the rest of the site works without them.
- ZIP to state: the ZIP is converted in the browser using `data/zip-ranges.ts` (74 ranges built from the GeoNames US postal code file, CC BY 4.0, credited on `/privacy`). Only the state is saved on the account, never the ZIP. Rebuild the table with `scripts/generate-zip-ranges.mjs` (instructions are at the top of that file).

Planned: outreach scripts, application tracker, interview practice.

## Privacy

No ads and no tracking. Resume data lives only in the browser's `localStorage`. With an account, Supabase stores the email, a protected password, and the state (in the user's metadata). The ZIP code is never sent or saved. Review `app/privacy/page.tsx` and get legal advice before launch, because this site serves minors.

## Development

Requires Node.js 20 or newer.

```bash
npm install
npm run dev     # http://localhost:3000
npm run lint
npm run build
```

Built with Next.js (App Router), TypeScript and Tailwind CSS.

## Accounts setup (Supabase)

You create the Supabase project yourself and keep the keys private.

1. Create a free project at supabase.com.
2. In **Authentication**, make sure the Email provider is on, keep **Confirm email** on, and set the minimum password length to 8.
3. In **Authentication, URL Configuration**, set the Site URL to your site and add redirect URLs for `http://localhost:3000/**` and your live address followed by `/**`. Confirmation and password-reset links need these.
4. In the **SQL editor**, paste and run the whole file `supabase/schema.sql` once. It creates the postings table and its security rules, and the function that lets teens delete their own account. Running it again is safe.
5. Copy `.env.example` to `.env.local`. From **Project Settings, API**, paste the project URL and the publishable key (the older `anon` key also works, as `NEXT_PUBLIC_SUPABASE_ANON_KEY`). **Never use the `service_role` or secret key**, and never commit `.env.local`. Optionally set `NEXT_PUBLIC_CONTACT_EMAIL`.
6. Restart `npm run dev`. The Log in and Sign up links appear once the keys are set.

Supabase's built-in email sender is limited and meant for testing. Set up your own SMTP provider before launch. Env values are baked in at build time, so rebuild after changing them.

## Postings database and the daily search

Real postings live in the `postings` table in Supabase. The job board shows approved postings from there, and falls back to the sample listings until the first one is approved.

**Where postings come from**

| Source | How it gets in | Who approves |
| --- | --- | --- |
| Federal student internships | `scripts/import-usajobs.mjs` pulls them from the official USAJOBS API for the states where we have teen accounts | Published automatically (official government postings) |
| Employers and others | The `/post` form (needs an account, 10 postings per person per day) | You |
| The open web | `scripts/discover-postings.mjs` asks Claude to search the web each day, for each state with users, for openings on small business sites, community pages and free job boards | You. Always saved as **pending**. |

Teens never see a pending posting. The database enforces this, so even a bug in the website can't show one.

**Reviewing postings (a few minutes a day)**

1. In Supabase open **Table Editor, postings** and filter `status` = `pending`.
2. Open each `source_url`. Check that it is real and open, that it hires teens, and that the job is legal for the age (the `review_notes` column flags risky wording and any guessed fields).
3. Fix `min_age`, `pay` and so on if needed, then set `status` to `approved` and `verified` to `true`. Set `status` to `rejected` for anything else. Rejected rows stay in the table so the same page isn't suggested again.

**Turning on the daily jobs** (GitHub, repository **Settings, Secrets and variables, Actions**)

Add these as **secrets**: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`, `USAJOBS_API_KEY`, `USAJOBS_EMAIL`.

- The service-role key can read and write everything. It belongs only in GitHub secrets, never in `.env.local` or the website.
- Request a free USAJOBS key at developer.usajobs.gov. Use the same email as `USAJOBS_EMAIL`.
- A job whose secrets are missing skips itself and says so in the log.
- Add **variables** (optional) to control cost: `DISCOVERY_MAX_STATES` (default 8, busiest states first), `DISCOVERY_MAX_SEARCHES` (web searches per state, default 6), `DISCOVERY_MODEL` (default `claude-opus-5-5`) and `DISCOVERY_EFFORT` (default `medium`).
- Web search is billed per search on top of model usage. Check Anthropic's current pricing, start with `DISCOVERY_MAX_STATES=2`, and watch the first few days.
- The workflow is `.github/workflows/daily-postings.yml`. Run it by hand from the Actions tab to try it. GitHub pauses scheduled workflows in a repository with no activity for 60 days.

**Trying it on your computer**

```bash
npm run test:scripts                 # no keys needed
node scripts/discover-postings.mjs --dry-run --state=MA   # needs ANTHROPIC_API_KEY, writes nothing
```

The scripts need Node 22.18 or newer (they import the site's TypeScript data files).

**What this does not do.** It doesn't scrape Indeed, LinkedIn and similar sites, because their terms forbid it. The web search finds postings the way a search engine does, we store only a short summary in our own words, and every card links back to the original. Always check a web-found posting before approving it.

## Admins and the review page

Admins are rows in the `public.admins` table, kept separate from normal accounts. They can't be added or removed from the website. Every admin action is checked inside the database (so a hidden page is not the only protection) and written to `public.admin_actions` with the admin's email.

**Make yourself the first admin.** Re-run `supabase/schema.sql` in the SQL editor (safe to repeat), sign up on the site, then run:

```sql
insert into public.admins (user_id, note)
select id, 'owner' from auth.users where email = 'you@example.com';
```

Add another admin the same way with their email. Remove one with `delete from public.admins where user_id = '...';`.

**The `/admin` page** (an Admin link appears in the menu for admins only):
- **Review postings**: see postings waiting for review, approved, or rejected. Approve or reject one at a time, tick several and approve or reject them together, or use **Approve all without warnings**. Postings with a warning (risky wording, or a guessed age or pay) are never included in the bulk buttons. Each one needs its own click and a confirmation. You can also fix a posting's youngest age before approving it.
- **Sign-ins**: every account with its email, state, join date and most recent login (not a full history). Admins only, and each view is written to the activity log. Needs `supabase/schema.sql` to be re-run once.
- **Admins**: who the admins are.
- **Activity**: a log of who approved, rejected or edited what, and when.

Test the security rules with `npm run test:db` (80 checks, no keys needed).
