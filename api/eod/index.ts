import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSql } from '../../lib/db.js';
import { validateEodInput } from '../../lib/validation.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
) {
  try {
    if (req.method === 'GET') {
      return await listReports(req, res);
    }
    if (req.method === 'POST') {
      return await createReport(req, res);
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  } catch (err) {
    console.error('[api/eod] unhandled error', err);
    return res.status(500).json({ error: 'Internal server error.' });
  }
}

async function listReports(req: VercelRequest, res: VercelResponse) {
  const sql = getSql();

  const dateParam = singleParam(req.query.date);
  const userParam = singleParam(req.query.user);

  if (dateParam && !DATE_RE.test(dateParam)) {
    return res
      .status(400)
      .json({ error: 'date query must be in YYYY-MM-DD format.' });
  }

  const userPattern = userParam ? `%${userParam}%` : null;

  const rows = await sql/*sql*/ `
    SELECT id, user_name, report_date, completed_today, blockers,
           planned_tomorrow, created_at
    FROM eod_reports
    WHERE (${dateParam}::date IS NULL OR report_date = ${dateParam}::date)
      AND (${userPattern}::text IS NULL OR user_name ILIKE ${userPattern})
    ORDER BY report_date DESC, created_at DESC
    LIMIT 500
  `;

  return res.status(200).json({ reports: rows });
}

async function createReport(req: VercelRequest, res: VercelResponse) {
  const parsed = validateEodInput(req.body);
  if (!parsed.ok) {
    return res.status(400).json({ error: parsed.error });
  }

  const sql = getSql();
  const { user_name, completed_today, planned_tomorrow, blockers, report_date } =
    parsed.value;

  const rows = await sql/*sql*/ `
    INSERT INTO eod_reports
      (user_name, completed_today, blockers, planned_tomorrow, report_date)
    VALUES (
      ${user_name},
      ${completed_today},
      ${blockers},
      ${planned_tomorrow},
      COALESCE(${report_date}::date, CURRENT_DATE)
    )
    RETURNING id, user_name, report_date, completed_today, blockers,
              planned_tomorrow, created_at
  `;

  return res.status(201).json({ report: rows[0] });
}

function singleParam(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) return value[0]?.trim() || null;
  if (typeof value === 'string') return value.trim() || null;
  return null;
}
