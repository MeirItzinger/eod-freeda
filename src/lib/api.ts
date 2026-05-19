import type { EodPayload, EodReport } from './types';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function parse<T>(res: Response): Promise<T> {
  const text = await res.text();
  const data = text ? (JSON.parse(text) as unknown) : null;
  if (!res.ok) {
    const message =
      (data && typeof data === 'object' && 'error' in data
        ? String((data as { error?: unknown }).error)
        : '') || `Request failed (${res.status})`;
    throw new ApiError(message, res.status);
  }
  return data as T;
}

export type ListFilters = {
  date?: string;
  user?: string;
};

export async function listReports(
  filters: ListFilters = {},
): Promise<EodReport[]> {
  const params = new URLSearchParams();
  if (filters.date) params.set('date', filters.date);
  if (filters.user) params.set('user', filters.user);
  const qs = params.toString();
  const res = await fetch(`/api/eod${qs ? `?${qs}` : ''}`);
  const data = await parse<{ reports: EodReport[] }>(res);
  return data.reports;
}

export async function createReport(
  payload: EodPayload,
): Promise<EodReport> {
  const res = await fetch('/api/eod', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parse<{ report: EodReport }>(res);
  return data.report;
}

export async function updateReport(
  id: number,
  payload: EodPayload,
): Promise<EodReport> {
  const res = await fetch(`/api/eod/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parse<{ report: EodReport }>(res);
  return data.report;
}

export async function deleteReport(
  id: number,
  userName: string,
): Promise<void> {
  const res = await fetch(
    `/api/eod/${id}?user_name=${encodeURIComponent(userName)}`,
    { method: 'DELETE' },
  );
  await parse<{ ok: boolean }>(res);
}
