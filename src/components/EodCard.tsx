import { useState } from 'react';
import { deleteReport, updateReport } from '../lib/api';
import { formatReportDate, formatTimestamp } from '../lib/dates';
import { isMine } from '../lib/me';
import type { EodReport } from '../lib/types';
import { EodForm } from './EodForm';

type Props = {
  report: EodReport;
  myName: string;
  onUpdated: (report: EodReport) => void;
  onDeleted: (id: number) => void;
};

export function EodCard({ report, myName, onUpdated, onDeleted }: Props) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const owned = isMine(report.user_name, myName);

  async function handleSave(payload: {
    user_name: string;
    completed_today: string;
    blockers: string;
    planned_tomorrow: string;
  }) {
    setError(null);
    setSaving(true);
    try {
      const updated = await updateReport(report.id, {
        ...payload,
        user_name: report.user_name,
        report_date: report.report_date,
      });
      onUpdated(updated);
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!owned) return;
    const confirmed = window.confirm(
      'Delete this EOD report? This cannot be undone.',
    );
    if (!confirmed) return;
    setError(null);
    setDeleting(true);
    try {
      await deleteReport(report.id, myName);
      onDeleted(report.id);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to delete report.',
      );
      setDeleting(false);
    }
  }

  return (
    <article className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            {report.user_name}
          </h3>
          <p className="text-xs text-slate-500">
            <time dateTime={report.report_date}>
              {formatReportDate(report.report_date)}
            </time>
            <span className="px-1.5 text-slate-300">•</span>
            <span title={formatTimestamp(report.created_at)}>
              submitted {formatTimestamp(report.created_at)}
            </span>
          </p>
        </div>

        {owned && !editing && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="btn-secondary"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="btn-danger"
            >
              {deleting ? 'Deleting…' : 'Delete'}
            </button>
          </div>
        )}
      </header>

      {error && (
        <p className="mt-3 text-sm text-rose-600" role="alert">
          {error}
        </p>
      )}

      {editing ? (
        <div className="mt-4">
          <EodForm
            mode="edit"
            initial={report}
            lockName
            submitting={saving}
            onSubmit={handleSave}
            onCancel={() => {
              setEditing(false);
              setError(null);
            }}
          />
        </div>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Section title="Completed today" body={report.completed_today} />
          <Section
            title="Blockers"
            body={report.blockers || '—'}
            muted={!report.blockers}
          />
          <Section title="Planned for tomorrow" body={report.planned_tomorrow} />
        </div>
      )}
    </article>
  );
}

function Section({
  title,
  body,
  muted,
}: {
  title: string;
  body: string;
  muted?: boolean;
}) {
  return (
    <div>
      <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {title}
      </h4>
      <p
        className={`mt-1 whitespace-pre-wrap text-sm ${
          muted ? 'text-slate-400' : 'text-slate-800'
        }`}
      >
        {body}
      </p>
    </div>
  );
}
