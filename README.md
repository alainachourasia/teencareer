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
4. In the **SQL editor**, run this once so teens can delete their own account:

```sql
create or replace function public.delete_my_account()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.users where id = auth.uid();
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
```

5. Copy `.env.example` to `.env.local`. From **Project Settings, API**, paste the project URL and the `anon` (or publishable) key. **Never use the `service_role` or secret key**, and never commit `.env.local`. Optionally set `NEXT_PUBLIC_CONTACT_EMAIL`.
6. Restart `npm run dev`. The Log in and Sign up links appear once the keys are set.

Supabase's built-in email sender is limited and meant for testing. Set up your own SMTP provider before launch. Env values are baked in at build time, so rebuild after changing them.
