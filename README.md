# KvK Prep Tracker

How our kingdom and NAP do in KvK prep. Next.js on the
[jeabslist](https://jeabslist.com) public API v1. Race and Ratings work on Jeabs
Plus; the Scout map needs Premium.

| Page | Shows |
| --- | --- |
| `/kingdom/2362/race` | Exact prep totals, NAP benchmarks, day by day, personal points. Rows expand. |
| `/kingdom/2362/ratings` | Ratings, savings, discipline, compliance, badges, season trend and a NAP Defaulters view (Bronze and below). Rows expand. |
| `/kingdom/2362/scout` | Map and target list of this season's opponent: coordinates, power, Mystic Trial, Town Center and prep filters. Needs Jeabs Plus+ Premium. Shields are not in the API, so the shield filter uses marks set by the viewer, kept in their browser for 8 hours. |

## Run locally

1. Put your jeabslist token in `.env.local` as `JEABSLIST_API_TOKEN=...`
2. `npm install && npm run dev`
3. Open <http://localhost:3000>

## Deploy to Vercel

1. Push this folder to its own GitHub repository.
2. Import it at <https://vercel.com/new>.
3. Add the environment variable `JEABSLIST_API_TOKEN` (no `NEXT_PUBLIC_` prefix).
4. Deploy.

## Rules

The NAP list, side events, deductions, weights, tiers and badges are all in
`lib/kvk/rules.ts`. They are this site's own rules: the official Prep Rating,
exact day boards and player history need Jeabs Plus+ Premium.

## Languages

All wording, including the floating button (`offBoardButton`), is in
`lib/i18n/en.ts` and `lib/i18n/ko.ts`. The header switch stores the choice in a
cookie. Korean side-event names are our translations and may differ from the game's.

## What the data can and cannot say

- Kingdom prep totals are exact.
- Personal points come from the combined top-200 board, so a governor missing
  from it is below its lowest score, not necessarily at zero.
- Daily gains compare the last capture of each day. Past seasons keep only a total.
- Power and alliance membership are today's.

## API budget

Requests are shared by all visitors: 1,000 a day on Jeabs Plus, 8,000 on Premium.
A cold Ratings page costs about 36 requests and a cold Scout page about 25; an open
Scout page re-reads positions every five minutes. Fresh map scans are limited to 6
an hour and 40 a day, and anyone with the address can press "Rescan this area".
