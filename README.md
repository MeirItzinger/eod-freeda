# EOD Reports Portal

A minimal End-of-Day reporting portal: each teammate submits a daily entry
(what they did, blockers, plans for tomorrow), everyone sees today's feed, and
you can filter past entries by date or person.

**Stack**

- [Vite](https://vitejs.dev/) + React + TypeScript
- [Tailwind CSS](https://tailwindcss.com/) for styling
- [React Router](https://reactrouter.com/) for routing (`/` and `/history`)
- [Vercel serverless functions](https://vercel.com/docs/functions) in `/api`
- [Neon](https://neon.tech/) Postgres via `@neondatabase/serverless`

There is **no authentication** in the MVP — the `user_name` field is treated
as the "owner" of a report, and edit/delete actions require the same name.

---

## Project structure

```
api/
  eod/
    index.ts        GET list, POST create
    [id].ts         GET one, PUT update, DELETE
lib/
  db.ts             Shared Neon client (reads DATABASE_URL)
  validation.ts     Server-side input validation
db/
  schema.sql        Initial migration
scripts/
  migrate.mjs       Runs db/schema.sql against DATABASE_URL
src/
  components/       UI building blocks (Layout, EodForm, EodCard, …)
  pages/            HomePage (today's feed + submit form), HistoryPage
  lib/              Frontend helpers: API client, date utils, "me" storage
  App.tsx           Router
  main.tsx          Entry point
.env.example
vercel.json
```

---

## 1. Create the Neon database

1. Sign in to [Neon](https://console.neon.tech/) and create a project.
2. Inside the project, open **Connection details** and copy the
   **Pooled connection** string (it should end with `?sslmode=require`).
3. Make a copy of `.env.example` named `.env.local` and paste the connection
   string in as `DATABASE_URL`:

   ```bash
   cp .env.example .env.local
   ```

   ```ini
   DATABASE_URL=postgres://USER:PASSWORD@HOST.neon.tech/DB?sslmode=require
   ```

## 2. Install and run the schema migration

```bash
npm install
npm run db:migrate
```

The migration script reads `db/schema.sql` and runs it against the database
in `DATABASE_URL`. It is idempotent (`IF NOT EXISTS`), so you can re-run it
safely.

You can also run the SQL directly from the Neon console by opening **SQL
Editor** and pasting the contents of `db/schema.sql`.

## 3. Run locally

Because the backend lives in Vercel serverless functions under `/api`, use the
Vercel CLI to run the full stack with one command:

```bash
npm install -g vercel
npm run dev:vercel   # alias for `vercel dev`
```

This serves the Vite frontend and the `/api/eod` functions together on a
single port (usually `http://localhost:3000`).

> Plain `npm run dev` will only serve the frontend; API calls will 404.
> Stick to `vercel dev` for local development.

## 4. Deploy to Vercel

1. Push the project to a Git repo (GitHub, GitLab, or Bitbucket).
2. In the Vercel dashboard, **Add New… → Project**, import the repo.
3. Vercel auto-detects the Vite framework. Leave the build/output settings as
   default (`npm run build`, output `dist`).
4. In **Settings → Environment Variables**, add `DATABASE_URL` (Production,
   Preview, and Development).
5. Click **Deploy**. The `vercel.json` rewrites all non-`/api/*` requests to
   `index.html` so React Router's client routes work on refresh.

---

## API reference

All endpoints return JSON. Successful responses use status `200` (or `201`
for create); validation errors use `400`; missing rows use `404`; owner
mismatches use `403`; unexpected errors use `500`.

### `GET /api/eod`

List reports, newest first. Optional query params:

| Param  | Meaning                                  | Example      |
| ------ | ---------------------------------------- | ------------ |
| `date` | Filter by `report_date` (YYYY-MM-DD)     | `2026-05-19` |
| `user` | Substring match on `user_name` (ILIKE)   | `alex`       |

Response: `{ "reports": EodReport[] }`

### `POST /api/eod`

Create a new report. JSON body:

```json
{
  "user_name": "Alex Kim",
  "completed_today": "Shipped the EOD MVP",
  "blockers": "",
  "planned_tomorrow": "Hook up authentication",
  "report_date": "2026-05-19"
}
```

`report_date` is optional and defaults to the server's `CURRENT_DATE`.
Required fields: `user_name`, `completed_today`, `planned_tomorrow`.
Max lengths: `user_name` 80, the three text fields 4000 each.

Response: `201` with `{ "report": EodReport }`.

### `GET /api/eod/:id`

Fetch a single report.

### `PUT /api/eod/:id`

Update a report. Body is the same shape as `POST`. The `user_name` in the
body must match the existing report's `user_name` (case-insensitive) — this
is the MVP's "ownership" check.

### `DELETE /api/eod/:id?user_name=...`

Delete a report. The `user_name` must be provided (as a query param or in a
JSON body) and must match the report's owner.

---

## What's intentionally left out (and easy to add later)

- **Auth.** Swap the `user_name` ownership check for something real (NextAuth,
  Clerk, Vercel's Auth, a header, etc.) by editing the two `sameOwner` checks
  in `api/eod/[id].ts`.
- **State management.** All data fetching is plain `fetch` in `useEffect`. If
  the app grows, drop in React Query / SWR with little churn.
- **Tests.** No test runner is configured. Vitest pairs nicely with Vite.
- **Slack / email notifications.** Add a side-effect in `POST /api/eod`.
