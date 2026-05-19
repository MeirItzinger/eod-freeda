#!/usr/bin/env node
/**
 * Seeds the eod_reports table with realistic-feeling sample data.
 *
 * Usage:
 *   node scripts/seed.mjs            # appends sample data
 *   node scripts/seed.mjs --reset    # truncates the table first
 */

import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { neon } from '@neondatabase/serverless';

async function loadEnv() {
  const here = dirname(fileURLToPath(import.meta.url));
  const root = resolve(here, '..');
  for (const name of ['.env.local', '.env']) {
    try {
      const raw = await readFile(resolve(root, name), 'utf8');
      for (const line of raw.split(/\r?\n/)) {
        const t = line.trim();
        if (!t || t.startsWith('#')) continue;
        const eq = t.indexOf('=');
        if (eq === -1) continue;
        const k = t.slice(0, eq).trim();
        let v = t.slice(eq + 1).trim();
        if (
          (v.startsWith('"') && v.endsWith('"')) ||
          (v.startsWith("'") && v.endsWith("'"))
        ) {
          v = v.slice(1, -1);
        }
        if (!(k in process.env)) process.env[k] = v;
      }
    } catch {
      /* ignore */
    }
  }
}

function isoNDaysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Each entry: [daysAgo, user_name, completed_today, blockers, planned_tomorrow]
 * Weekends (Sat/Sun) are intentionally sparse.
 */
const ENTRIES = [
  // ── 13 days ago — Wed ──────────────────────────────────────────────────────
  [
    13,
    'Jordan Park',
    "Kicked off the EOD portal project. Wrote the one-pager spec covering MVP scope (submit form, today's feed, history view, edit/delete). Scheduled a 30-min sync with engineering for tomorrow.",
    '',
    'Walk the team through the spec, lock down the data model, and decide on hosting.',
  ],
  [
    13,
    'Sofia Rodriguez',
    'First-pass wireframes for the home page and history view. Three layout options — split (form left / feed right), stacked, and tabbed.',
    'Need product to pick a direction before I start on hi-fi mocks.',
    'Hi-fi mock of the chosen layout, plus a card component spec.',
  ],

  // ── 12 days ago — Thu ──────────────────────────────────────────────────────
  [
    12,
    'Jordan Park',
    "Spec review went well. Team picked split layout. Agreed on Postgres for storage and Vercel for hosting. Filed tickets EOD-1 through EOD-12.",
    '',
    'Pair with Sofia on copy for the empty states.',
  ],
  [
    12,
    'Priya Patel',
    'Drafted the eod_reports schema (id, user_name, report_date, completed_today, blockers, planned_tomorrow, created_at). Added an index on report_date DESC.',
    '',
    'Spin up a Neon project and run the migration against it.',
  ],
  [
    12,
    'Alex Kim',
    'Set up the Vite + React + TS scaffold and committed Tailwind config. Built a Layout component with header + nav links for Today/History.',
    '',
    'Build the EodForm component with controlled inputs and basic validation.',
  ],
  [
    12,
    'Marcus Johnson',
    'Created the Vercel project and linked it to the repo. Confirmed the /api folder is detected as serverless functions.',
    "We're missing a shared DB connection helper — blocked on Priya finalizing the driver choice.",
    'Wire up DATABASE_URL secret in Vercel for Production/Preview/Dev once Priya is done.',
  ],
  [
    12,
    'Sofia Rodriguez',
    'Hi-fi mocks of the home page and card component. Picked an indigo accent and went with slate neutrals.',
    '',
    'Mock the empty / loading / error states and the edit-in-place flow on the card.',
  ],

  // ── 11 days ago — Fri ──────────────────────────────────────────────────────
  [
    11,
    'Priya Patel',
    'Picked @neondatabase/serverless (HTTP driver, no pooling headaches in lambdas). Wrote lib/db.ts with a cached client.',
    '',
    'Implement POST /api/eod with server-side validation.',
  ],
  [
    11,
    'Alex Kim',
    'Built EodForm: name + 3 textareas + character limits + inline error display. Submits a POST to /api/eod.',
    "API doesn't exist yet so I'm faking it with a setTimeout — will swap in once Priya merges her PR.",
    'Wire EodForm to the real endpoint, then build the EodCard component.',
  ],
  [
    11,
    'Marcus Johnson',
    'Added DATABASE_URL to all three Vercel environments. Verified `vercel dev` picks up .env.local correctly.',
    '',
    'Document the local dev setup in the README.',
  ],
  [
    11,
    'Daniel Cohen',
    'Drafted the test plan: happy-path POST, validation edge cases (empty strings, max length, missing fields), history filter combos, and owner-mismatch on edit/delete.',
    '',
    'Once POST lands, manually exercise the happy path and file bugs for anything weird.',
  ],
  [
    11,
    'Jordan Park',
    'Wrote launch comms for #engineering and updated the status doc. Synced with Sofia on the empty-state copy.',
    '',
    'Quiet Monday — async review of any PRs that land over the weekend.',
  ],

  // ── 10 days ago — Sat ──────────────────────────────────────────────────────
  [
    10,
    'Alex Kim',
    "Couldn't sleep — built the Spinner and ErrorBanner components. Pure cosmetic, no API needed.",
    '',
    "Take Sunday off. Pick up history page Monday.",
  ],

  // ── 9 days ago — Sun ── (intentionally empty)

  // ── 8 days ago — Mon ───────────────────────────────────────────────────────
  [
    8,
    'Priya Patel',
    'Shipped POST /api/eod and GET /api/eod (with date + user filters). Validation returns 400 with a clear message. Manually tested with curl, all looks good.',
    '',
    'Implement PUT and DELETE on /api/eod/[id] with the user_name ownership check.',
  ],
  [
    8,
    'Alex Kim',
    'Swapped the fake submit for real API calls. The home page now lists today\'s entries fetched from /api/eod?date=today.',
    'Date displays were off by a day in some timezones — need to fix the YYYY-MM-DD parser.',
    'Fix the timezone bug and build EodCard.',
  ],
  [
    8,
    'Sofia Rodriguez',
    'Finalized the history page filter bar design and the inline-edit interaction on cards.',
    '',
    'Audit spacing across all states (loading, error, empty, populated) and hand off final specs.',
  ],
  [
    8,
    'Daniel Cohen',
    "Smoke-tested POST and GET. Filed two bugs: filter `user` is case-sensitive (should be ILIKE), and `report_date` with bad shape returns 500 instead of 400.",
    '',
    'Retest once Priya picks up the two bug tickets.',
  ],

  // ── 7 days ago — Tue ───────────────────────────────────────────────────────
  [
    7,
    'Priya Patel',
    'Fixed the two bugs Daniel filed: user filter is now ILIKE %name%, and bad report_date is a 400 with a clear message. Also implemented PUT and DELETE with case-insensitive owner check.',
    '',
    'Add max-length validation on each text field (4000 chars). Code-review Alex\'s EodCard PR.',
  ],
  [
    7,
    'Alex Kim',
    'Built EodCard with three sections (Completed / Blockers / Planned). Inline-edit form swaps in when you click Edit. Delete uses window.confirm — good enough for MVP.',
    '',
    'Build the HistoryPage with the filter bar.',
  ],
  [
    7,
    'Marcus Johnson',
    'Added a vercel.json with a SPA-fallback rewrite so /history doesn\'t 404 on refresh.',
    '',
    'Set up preview deploys for PRs.',
  ],
  [
    7,
    'Daniel Cohen',
    'Retested filters end-to-end. Case-insensitive search works. report_date validation returns proper 400s.',
    '',
    'Test the edit/delete owner check thoroughly once the UI lands.',
  ],
  [
    7,
    'Jordan Park',
    'Demoed current state to the team. Lots of positive feedback. Three nits: card padding feels tight on mobile, delete needs an "are you sure", and the empty state could be more friendly.',
    '',
    'File the three nit tickets and groom backlog for next week.',
  ],

  // ── 6 days ago — Wed ───────────────────────────────────────────────────────
  [
    6,
    'Alex Kim',
    'Built the HistoryPage: date picker + name-contains input + Apply/Clear buttons. Reuses EodCard for the result list.',
    '',
    'Address Jordan\'s three nits: mobile padding, confirm dialog, friendlier empty state.',
  ],
  [
    6,
    'Priya Patel',
    'Added max-length validation (80 for user_name, 4000 for the rest). Refactored validation into lib/validation.ts so both POST and PUT share it.',
    '',
    'Write a short API reference for the README.',
  ],
  [
    6,
    'Sofia Rodriguez',
    'Tweaked card padding for small screens and proposed copy for the empty state ("No reports yet today. Be the first to submit one!").',
    '',
    'Review the deployed preview once it lands.',
  ],
  [
    6,
    'Daniel Cohen',
    'Edit/delete UX testing: confirmed that without setting your name first, you don\'t see Edit/Delete buttons on anyone\'s card. Good.',
    '',
    'Test what happens when two people share a first name — does the substring search get noisy?',
  ],

  // ── 5 days ago — Thu ───────────────────────────────────────────────────────
  [
    5,
    'Alex Kim',
    'Applied the three nits. Mobile spacing is fixed, delete now uses a confirm dialog, empty state has Sofia\'s copy.',
    '',
    'Add a "Saved" toast after a successful submit.',
  ],
  [
    5,
    'Priya Patel',
    'Wrote the API reference (endpoints, query params, status codes, payload shapes).',
    '',
    'Code-review whatever lands tomorrow.',
  ],
  [
    5,
    'Marcus Johnson',
    'Preview deploys are working. Every PR gets a unique URL.',
    '',
    'Add the migration script as part of `npm run db:migrate`.',
  ],
  [
    5,
    'Daniel Cohen',
    'Substring search test: confirmed multiple matches return correctly. Edge case: empty string filter is ignored (good).',
    '',
    'Cross-browser smoke test on the deployed preview (Chrome, Firefox, Safari).',
  ],

  // ── 4 days ago — Fri ───────────────────────────────────────────────────────
  [
    4,
    'Alex Kim',
    'Added an inline "Saved" banner under the form after a successful submit. Auto-clears when the user types again.',
    '',
    "Weekend off. Pick up the polish list on Monday.",
  ],
  [
    4,
    'Marcus Johnson',
    'Added scripts/migrate.mjs and a db:migrate npm script. Tested locally, idempotent re-runs are fine.',
    '',
    'Run the migration against the production Neon branch and verify.',
  ],
  [
    4,
    'Sofia Rodriguez',
    'Did a 30-minute walkthrough of the preview. Logged a tiny list of polish items: focus ring on inputs, button hover contrast, footer text color.',
    '',
    'Hand off final design tokens (colors / spacing scale) for the README.',
  ],
  [
    4,
    'Jordan Park',
    'Sent a "we\'re shipping next week" update to leadership. Started drafting the README.',
    '',
    'Async-only Monday — finishing the README.',
  ],

  // ── 3 days ago — Sat ── empty
  // ── 2 days ago — Sun ── empty

  // ── 1 day ago — Mon ────────────────────────────────────────────────────────
  [
    1,
    'Jordan Park',
    'Finished the README: Neon setup, migration command, local dev with `vercel dev`, deploy steps, API reference.',
    '',
    'Coordinate the launch: pick a deploy time, decide who runs the demo, line up the announcement.',
  ],
  [
    1,
    'Alex Kim',
    "Applied Sofia's polish list: focus rings on inputs/textareas, stronger hover on primary buttons, lighter slate for the footer.",
    '',
    "Final QA pass with Daniel before we deploy.",
  ],
  [
    1,
    'Priya Patel',
    'Ran the migration against the production Neon branch. Verified the table + index exist and the API works in the preview.',
    '',
    'On standby for the deploy. Will tail Vercel logs during the rollout.',
  ],
  [
    1,
    'Marcus Johnson',
    'Set up basic CI: build + lint on every PR. Tested it by opening a throwaway PR — green check shows up in ~90s.',
    '',
    'Press the deploy button tomorrow.',
  ],
  [
    1,
    'Daniel Cohen',
    'Full regression pass on preview. Found one cosmetic bug: very long words in completed_today don\'t wrap on narrow screens. Filed it as P3, not a blocker.',
    'None for launch.',
    'Sign off on the deploy.',
  ],
  [
    1,
    'Sofia Rodriguez',
    'Reviewed the polish PR — looks great. Approved.',
    '',
    'Take a look at the live URL once it\'s deployed.',
  ],

  // ── Today (day 0) ──────────────────────────────────────────────────────────
  [
    0,
    'Marcus Johnson',
    'Deployed v0.1.0 to production. Smoke test passed: submitted a real entry, refreshed, edited it, deleted it. All green.',
    '',
    'Watch logs over the next 24h and run a backup of the Neon DB.',
  ],
  [
    0,
    'Jordan Park',
    'Sent the launch announcement. Demoed at the all-hands. Already collected ~10 pieces of feedback for v0.2.',
    '',
    'Triage the feedback into a v0.2 backlog and re-prioritize.',
  ],
  [
    0,
    'Alex Kim',
    "Babysitting the launch — refreshing Vercel logs and the deployed URL. Fixed a tiny copy typo as a hot-fix.",
    '',
    "Start on the word-wrap bug Daniel filed and look at adding a 'submitted X minutes ago' relative time.",
  ],
  [
    0,
    'Priya Patel',
    'Tail-watching the API logs. No errors, p95 latency on POST is ~120ms (mostly Neon cold-start). Drafted a follow-up to look into edge-function deployment.',
    '',
    'Spike on running the functions on the Edge runtime to see if it shaves cold-start time.',
  ],
  [
    0,
    'Daniel Cohen',
    'Closed out the launch test plan. Production looks healthy. Filed three small polish bugs for v0.2 (relative timestamps, word-wrap, Firefox date-picker styling).',
    '',
    'Build a small Playwright smoke test for the happy path.',
  ],
];

async function main() {
  await loadEnv();
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error('DATABASE_URL is not set. Aborting.');
    process.exit(1);
  }

  const sql = neon(url);
  const reset = process.argv.includes('--reset');

  if (reset) {
    console.log('Resetting eod_reports (TRUNCATE)…');
    await sql`TRUNCATE TABLE eod_reports RESTART IDENTITY`;
  }

  console.log(`Inserting ${ENTRIES.length} sample reports…`);

  let inserted = 0;
  for (const [daysAgo, name, completed, blockers, planned] of ENTRIES) {
    const date = isoNDaysAgo(daysAgo);
    const blockersValue = blockers ? blockers : null;
    await sql`
      INSERT INTO eod_reports
        (user_name, report_date, completed_today, blockers, planned_tomorrow)
      VALUES (${name}, ${date}::date, ${completed}, ${blockersValue}, ${planned})
    `;
    inserted++;
  }

  const counts = await sql`
    SELECT report_date, count(*)::int AS n
    FROM eod_reports
    GROUP BY report_date
    ORDER BY report_date DESC
    LIMIT 20
  `;
  console.log(`Inserted ${inserted} rows. Per-day counts (most recent first):`);
  for (const row of counts) console.log(`  ${row.report_date}  ${row.n}`);

  const total = await sql`SELECT count(*)::int AS n FROM eod_reports`;
  console.log(`Total rows in table: ${total[0].n}`);
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
