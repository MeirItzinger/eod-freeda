import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSql } from '../../lib/db.js';
import { validateEodInput } from '../../lib/validation.js';

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
) {
  try {
    const id = parseId(req.query.id);
    if (id === null) {
      return res.status(400).json({ error: 'Invalid id parameter.' });
    }

    if (req.method === 'GET') return await getOne(id, res);
    if (req.method === 'PUT') return await updateOne(id, req, res);
    if (req.method === 'DELETE') return await deleteOne(id, req, res);

    res.setHeader('Allow', 'GET, PUT, DELETE');
    return res.status(405).json({ error: 'Method not allowed.' });
  } catch (err) {
    console.error('[api/eod/:id] unhandled error', err);
    return res.status(500).json({ error: 'Internal server error.' });
  }
}

async function getOne(id: number, res: VercelResponse) {
  const sql = getSql();
  const rows = await sql/*sql*/ `
    SELECT id, user_name, report_date, completed_today, blockers,
           planned_tomorrow, created_at
    FROM eod_reports
    WHERE id = ${id}
    LIMIT 1
  `;

  if (rows.length === 0) {
    return res.status(404).json({ error: 'Report not found.' });
  }
  return res.status(200).json({ report: rows[0] });
}

async function updateOne(
  id: number,
  req: VercelRequest,
  res: VercelResponse,
) {
  const parsed = validateEodInput(req.body);
  if (!parsed.ok) {
    return res.status(400).json({ error: parsed.error });
  }

  const sql = getSql();

  const existing = await sql/*sql*/ `
    SELECT user_name FROM eod_reports WHERE id = ${id} LIMIT 1
  `;
  if (existing.length === 0) {
    return res.status(404).json({ error: 'Report not found.' });
  }

  if (!sameOwner(existing[0]?.user_name as string, parsed.value.user_name)) {
    return res.status(403).json({
      error: 'You can only edit reports submitted under your own name.',
    });
  }

  const { user_name, completed_today, planned_tomorrow, blockers, report_date } =
    parsed.value;

  const rows = await sql/*sql*/ `
    UPDATE eod_reports
    SET user_name = ${user_name},
        completed_today = ${completed_today},
        blockers = ${blockers},
        planned_tomorrow = ${planned_tomorrow},
        report_date = COALESCE(${report_date}::date, report_date)
    WHERE id = ${id}
    RETURNING id, user_name, report_date, completed_today, blockers,
              planned_tomorrow, created_at
  `;

  return res.status(200).json({ report: rows[0] });
}

async function deleteOne(
  id: number,
  req: VercelRequest,
  res: VercelResponse,
) {
  const owner = extractOwner(req);
  if (!owner) {
    return res.status(400).json({
      error:
        'Provide your name (user_name) as a query param or in the JSON body to delete a report.',
    });
  }

  const sql = getSql();
  const existing = await sql/*sql*/ `
    SELECT user_name FROM eod_reports WHERE id = ${id} LIMIT 1
  `;
  if (existing.length === 0) {
    return res.status(404).json({ error: 'Report not found.' });
  }

  if (!sameOwner(existing[0]?.user_name as string, owner)) {
    return res.status(403).json({
      error: 'You can only delete reports submitted under your own name.',
    });
  }

  await sql/*sql*/ `DELETE FROM eod_reports WHERE id = ${id}`;
  return res.status(200).json({ ok: true, id });
}

function parseId(raw: string | string[] | undefined): number | null {
  const v = Array.isArray(raw) ? raw[0] : raw;
  if (!v) return null;
  const n = Number.parseInt(v, 10);
  if (!Number.isInteger(n) || n <= 0) return null;
  return n;
}

function sameOwner(a: string | undefined, b: string | undefined): boolean {
  if (!a || !b) return false;
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

function extractOwner(req: VercelRequest): string | null {
  const fromQuery = req.query.user_name;
  const queryVal = Array.isArray(fromQuery) ? fromQuery[0] : fromQuery;
  if (typeof queryVal === 'string' && queryVal.trim()) return queryVal.trim();

  const body = req.body as { user_name?: unknown } | null | undefined;
  if (body && typeof body.user_name === 'string' && body.user_name.trim()) {
    return body.user_name.trim();
  }
  return null;
}
