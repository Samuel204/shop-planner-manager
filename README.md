# Shop Planner

A personal purchase planner that helps you plan what to buy and when. Schedule
purchases across the next 12 months, set a monthly limit, and save ideas for
later.

The app interface is in Italian.

## Features

- **12-month board:** plan purchases month by month.
- **Monthly limit:** choose how many purchases to schedule each month.
- **Ideas backlog:** save individual products or grouped lists for later.
- **Installments:** split a purchase across consecutive months.
- **Purchase details:** track prices, links, stores, and planned dates.
- **Spending totals:** see planned spending by month and across the board.
- **Mobile navigation:** browse the board one month at a time.
- **Optional cloud sync:** keep your planner in sync across devices.

## Getting Started

You’ll need [Node.js](https://nodejs.org/) and npm.

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite. The planner works locally without cloud sync.

## Cloud Sync (local development)

The sync API (`/api/gist`) is a Vercel serverless function. It is **not** served
by `npm run dev` (Vite), and `npm run build` only produces the frontend bundle.
To test sync locally, run the project with the Vercel CLI instead:

```bash
npx vercel env pull
npx vercel dev
```

1. `npx vercel env pull` downloads the project's environment variables into a
   local `.env.local` file. If the project isn't linked yet, the CLI will ask
   you to log in and link it first.
2. `npx vercel dev` starts the frontend and the `/api` functions together and
   prints the local URL (usually `http://localhost:3000`). Open that URL, not
   the one from `npm run dev`.
3. Copy that URL into the `PLANNER_ORIGIN` environment variable on Vercel, for
   the **Development** environment only (Project Settings → Environment
   Variables). It must match exactly, with no path and no trailing slash.
4. Run `npx vercel env pull` again, then restart `npx vercel dev`.

Notes:

- `PLANNER_ORIGIN` is checked on login and save requests. If it doesn't match
  the URL in the browser, the planner shows "Origine non consentita".
- Keep the production value of `PLANNER_ORIGIN` on the **Production**
  environment. Don't overwrite it with the localhost URL.
- If `vercel dev` starts on a different port, update `PLANNER_ORIGIN` and pull
  again.
- Don't commit `.env.local`: it contains secrets.
- Run `npx vercel env pull` again whenever the variables change on Vercel.
```

## Project Checks
