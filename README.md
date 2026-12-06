# TeenCareer

Career-readiness website for teens ages 15 to 18: first resume, interview practice, and (later) job and internship matches.

## Status

- Landing page
- First-resume builder at `/resume` (saves in the browser only, print or save as PDF)
- Massachusetts work rules guide at `/jobs-guide` (hours, work permit, banned jobs by age). Data lives in `data/massachusetts-rules.ts` with source links and a last-checked date; re-verify against mass.gov before editing.
- Job and internship board at `/jobs`, filterable by age, type, paid/unpaid, and Massachusetts city. Listings live in `data/jobs.ts`. **All current entries are sample data** (`sample: true`) and show a banner; replace them with confirmed openings. Listings past their deadline, or not re-confirmed (`lastConfirmed`) in 60 days, are hidden automatically.
- City filter lists all 351 Massachusetts cities and towns (`data/massachusetts-cities.ts`), plus "Remote" and "Multiple cities". A listing's `city` must match that spelling, which TypeScript enforces.
- Seasonal programs: a listing with `seasonal: true` shows only from `opens` through `deadline` (inclusive) and hides itself outside that window. With no dates it stays hidden. The check runs in the visitor's browser against today's date, so no redeploy is needed when a window opens or closes. No programs are on the site yet.

Planned: outreach scripts, application tracker, interview practice.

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
