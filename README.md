# TeenCareer

Career-readiness website for teens ages 15 to 18: first resume, interview practice, and (later) job and internship matches.

## Status

- Landing page
- First-resume builder at `/resume` (saves in the browser only, print or save as PDF)
- Work rules guide at `/jobs-guide` for every state. It always shows the federal rules (`data/federal-rules.ts`, from U.S. Department of Labor Fact Sheet #43). A state with verified detailed rules (`data/state-rules.ts`, currently only Massachusetts in `data/massachusetts-rules.ts`) shows those first. Any other state shows a notice plus links to that state's labor office and the DOL state table. Never add a state's numbers without reading its official pages.
- The state comes from the visitor's connection: `/api/geo` reads headers that Vercel (`x-vercel-ip-*`) or Cloudflare (`cf-ipcountry`, `cf-region-code`, with visitor location headers turned on) add. No third-party service is called and nothing is stored. It returns nothing on localhost or other hosts, and it is only a guess (VPNs and mobile networks can be wrong).
- Job and internship board at `/jobs`, filterable by age, state, type, paid/unpaid, and city (it starts on the visitor's state). Listings live in `data/jobs.ts`. **All current entries are sample data** (`sample: true`) and show a banner; replace them with confirmed openings. Listings past their deadline, or not re-confirmed (`lastConfirmed`) in 60 days, are hidden automatically.
- Every listing has a `state` (USPS code) and a `city`. For Massachusetts, the city filter lists all 351 cities and towns (`data/massachusetts-cities.ts`) and TypeScript checks the spelling. Other states list the cities that have listings. Use "Remote" or "Multiple cities" where they fit.
- Seasonal programs: a listing with `seasonal: true` shows only from `opens` through `deadline` (inclusive) and hides itself outside that window. With no dates it stays hidden. The check runs in the visitor's browser against today's date, so no redeploy is needed when a window opens or closes. No programs are on the site yet.

Planned: accounts (email and password) so a teen's state follows them, outreach scripts, application tracker, interview practice.

## Privacy

No accounts, no tracking, and no server-side storage. Resume data lives in the browser's `localStorage`.

## Development

Requires Node.js 20 or newer.

```bash
npm install
npm run dev     # http://localhost:3000
npm run lint
npm run build
```

Built with Next.js (App Router), TypeScript and Tailwind CSS.
