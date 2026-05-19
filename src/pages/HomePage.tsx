import { useEffect, useState } from 'react';
import { EodCard } from '../components/EodCard';
import { EodForm } from '../components/EodForm';
import { ErrorBanner } from '../components/ErrorBanner';
import { Spinner } from '../components/Spinner';
import { createReport, listReports } from '../lib/api';
import { formatReportDate, todayLocalIso } from '../lib/dates';
import { getMyName, setMyName } from '../lib/me';
import type { EodPayload, EodReport } from '../lib/types';

export function HomePage() {
  const today = todayLocalIso();

  const [reports, setReports] = useState<EodReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [justSubmittedId, setJustSubmittedId] = useState<number | null>(null);

  const [myName, setMyNameState] = useState<string>(() => getMyName());

  // Canonical "fetch on mount / on filter change" pattern. The synchronous
  // resets to loading/error are intentional: we want a spinner while a new
  // request is in flight.
  useEffect(() => {
    let active = true;
    setLoading(true); // eslint-disable-line react-hooks/set-state-in-effect
    setListError(null);

    listReports({ date: today })
      .then((data) => {
        if (active) setReports(data);
      })
      .catch((err: unknown) => {
        if (active) {
          setListError(
            err instanceof Error ? err.message : 'Failed to load reports.',
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [today]);

  async function handleSubmit(payload: EodPayload) {
    setSubmitError(null);
    setSubmitting(true);
    try {
      const created = await createReport({ ...payload, report_date: today });
      setReports((prev) => [created, ...prev]);
      setJustSubmittedId(created.id);
      setMyName(created.user_name);
      setMyNameState(created.user_name);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Failed to submit report.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleUpdated(updated: EodReport) {
    setReports((prev) =>
      prev.map((r) => (r.id === updated.id ? updated : r)),
    );
  }

  function handleDeleted(id: number) {
    setReports((prev) => prev.filter((r) => r.id !== id));
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr]">
      <section>
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Submit today's EOD
              </h2>
              <p className="text-sm text-slate-500">
                {formatReportDate(today)}
              </p>
            </div>
          </div>

          <EodForm
            mode="create"
            key={justSubmittedId ?? 'fresh'}
            defaultName={myName}
            submitting={submitting}
            errorMessage={submitError ?? undefined}
            onSubmit={handleSubmit}
          />
        </div>

        {justSubmittedId !== null && (
          <p className="mt-3 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-800">
            Saved. Your report is at the top of today's feed.
          </p>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-lg font-semibold text-slate-900">
            Today's reports
          </h2>
          <span className="text-xs text-slate-500">
            {reports.length} {reports.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        {loading && <Spinner label="Loading today's reports…" />}

        {listError && (
          <ErrorBanner
            message={listError}
            onDismiss={() => setListError(null)}
          />
        )}

        {!loading && !listError && reports.length === 0 && (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="text-sm text-slate-500">
              No reports yet today. Be the first to submit one!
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
      </section>
    </div>
  );
}
