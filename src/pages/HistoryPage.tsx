import { useEffect, useState } from 'react';
import { EodCard } from '../components/EodCard';
import { ErrorBanner } from '../components/ErrorBanner';
import { Spinner } from '../components/Spinner';
import { listReports } from '../lib/api';
import { getMyName } from '../lib/me';
import type { EodReport } from '../lib/types';

export function HistoryPage() {
  const [dateFilter, setDateFilter] = useState<string>('');
  const [userFilter, setUserFilter] = useState<string>('');
  const [appliedDate, setAppliedDate] = useState<string>('');
  const [appliedUser, setAppliedUser] = useState<string>('');

  const [reports, setReports] = useState<EodReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const myName = getMyName();

  // Canonical "fetch on mount / on filter change" pattern. The synchronous
  // resets to loading/error are intentional: we want a spinner while a new
  // request is in flight.
  useEffect(() => {
    let active = true;
    setLoading(true); // eslint-disable-line react-hooks/set-state-in-effect
    setError(null);

    listReports({
      date: appliedDate || undefined,
      user: appliedUser || undefined,
    })
      .then((data) => {
        if (active) setReports(data);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Failed to load history.',
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [appliedDate, appliedUser]);

  function applyFilters(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAppliedDate(dateFilter.trim());
    setAppliedUser(userFilter.trim());
  }

  function clearFilters() {
    setDateFilter('');
    setUserFilter('');
    setAppliedDate('');
    setAppliedUser('');
  }

  function handleUpdated(updated: EodReport) {
    setReports((prev) =>
      prev.map((r) => (r.id === updated.id ? updated : r)),
    );
  }

  function handleDeleted(id: number) {
    setReports((prev) => prev.filter((r) => r.id !== id));
  }

  const hasActiveFilter = appliedDate !== '' || appliedUser !== '';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">History</h2>
        <p className="text-sm text-slate-500">
          Browse past EOD reports. Filter by date and/or name.
        </p>
      </div>

      <form
        onSubmit={applyFilters}
        className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-[1fr_1fr_auto_auto]"
      >
        <div>
          <label htmlFor="filter-date" className="field-label">
            Date
          </label>
          <input
            id="filter-date"
            type="date"
            className="field-input"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="filter-user" className="field-label">
            Name contains
          </label>
          <input
            id="filter-user"
            type="text"
            className="field-input"
            value={userFilter}
            onChange={(e) => setUserFilter(e.target.value)}
            placeholder="e.g. alex"
            maxLength={80}
          />
        </div>
        <div className="flex items-end">
          <button type="submit" className="btn-primary w-full sm:w-auto">
            Apply
          </button>
        </div>
        <div className="flex items-end">
          <button
            type="button"
            onClick={clearFilters}
            className="btn-secondary w-full sm:w-auto"
            disabled={!hasActiveFilter && !dateFilter && !userFilter}
          >
            Clear
          </button>
        </div>
      </form>

      {loading && <Spinner label="Loading history…" />}

      {error && (
        <ErrorBanner message={error} onDismiss={() => setError(null)} />
      )}

      {!loading && !error && reports.length === 0 && (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm text-slate-500">
            {hasActiveFilter
              ? 'No reports match your filters.'
              : 'No reports yet.'}
          </p>
        </div>
      )}

      <div className="space-y-4">
        {reports.map((r) => (
          <EodCard
            key={r.id}
            report={r}
            myName={myName}
            onUpdated={handleUpdated}
            onDeleted={handleDeleted}
          />
        ))}
      </div>
    </div>
  );
}
