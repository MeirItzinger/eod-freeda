export const LIMITS = {
  user_name: 80,
  completed_today: 4000,
  blockers: 4000,
  planned_tomorrow: 4000,
} as const;

export type EodInput = {
  user_name: string;
  completed_today: string;
  blockers?: string | null;
  planned_tomorrow: string;
  report_date?: string | null;
};

export type ValidationResult =
  | { ok: true; value: EodInput }
  | { ok: false; error: string };

function asTrimmedString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function validateEodInput(body: unknown): ValidationResult {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }

  const raw = body as Record<string, unknown>;

  const user_name = asTrimmedString(raw.user_name);
  const completed_today = asTrimmedString(raw.completed_today);
  const planned_tomorrow = asTrimmedString(raw.planned_tomorrow);
  const blockers = asTrimmedString(raw.blockers);
  const report_date = asTrimmedString(raw.report_date);

  if (!user_name) return { ok: false, error: 'user_name is required.' };
  if (user_name.length > LIMITS.user_name) {
    return {
      ok: false,
      error: `user_name must be ${LIMITS.user_name} characters or fewer.`,
    };
  }

  if (!completed_today) {
    return { ok: false, error: 'completed_today is required.' };
  }
  if (completed_today.length > LIMITS.completed_today) {
    return {
      ok: false,
      error: `completed_today must be ${LIMITS.completed_today} characters or fewer.`,
    };
  }

  if (!planned_tomorrow) {
    return { ok: false, error: 'planned_tomorrow is required.' };
  }
  if (planned_tomorrow.length > LIMITS.planned_tomorrow) {
    return {
      ok: false,
      error: `planned_tomorrow must be ${LIMITS.planned_tomorrow} characters or fewer.`,
    };
  }

  if (blockers.length > LIMITS.blockers) {
    return {
      ok: false,
      error: `blockers must be ${LIMITS.blockers} characters or fewer.`,
    };
  }

  if (report_date && !DATE_RE.test(report_date)) {
    return {
      ok: false,
      error: 'report_date must be in YYYY-MM-DD format.',
    };
  }

  return {
    ok: true,
    value: {
      user_name,
      completed_today,
      planned_tomorrow,
      blockers: blockers || null,
      report_date: report_date || null,
    },
  };
}
