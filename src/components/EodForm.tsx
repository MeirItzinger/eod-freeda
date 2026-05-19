import { useState } from 'react';
import type { EodPayload, EodReport } from '../lib/types';

type Props = {
  mode: 'create' | 'edit';
  initial?: EodReport;
  defaultName?: string;
  lockName?: boolean;
  submitting?: boolean;
  errorMessage?: string;
  onSubmit: (payload: EodPayload) => void | Promise<void>;
  onCancel?: () => void;
};

export function EodForm({
  mode,
  initial,
  defaultName,
  lockName,
  submitting,
  errorMessage,
  onSubmit,
  onCancel,
}: Props) {
  const [name, setName] = useState(
    initial?.user_name ?? defaultName ?? '',
  );
  const [completed, setCompleted] = useState(initial?.completed_today ?? '');
  const [blockers, setBlockers] = useState(initial?.blockers ?? '');
  const [planned, setPlanned] = useState(initial?.planned_tomorrow ?? '');
  const [localError, setLocalError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLocalError(null);

    if (!name.trim()) return setLocalError('Please enter your name.');
    if (!completed.trim())
      return setLocalError('Please describe what you did today.');
    if (!planned.trim())
      return setLocalError('Please describe what you plan to do tomorrow.');

    void onSubmit({
      user_name: name.trim(),
      completed_today: completed.trim(),
      blockers: blockers.trim(),
      planned_tomorrow: planned.trim(),
      ...(initial ? { report_date: initial.report_date } : {}),
    });
  }

  const error = errorMessage || localError;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="user_name" className="field-label">
          Your name
        </label>
        <input
          id="user_name"
          className="field-input"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          placeholder="e.g. Alex Kim"
          disabled={lockName}
          required
        />
        {lockName && (
          <p className="mt-1 text-xs text-slate-500">
            Name can't be changed when editing — it's used as the owner.
          </p>
        )}
      </div>

      <div>
        <label htmlFor="completed_today" className="field-label">
          What did you do today? <span className="text-rose-600">*</span>
        </label>
        <textarea
          id="completed_today"
          className="field-textarea"
          value={completed}
          onChange={(e) => setCompleted(e.target.value)}
          maxLength={4000}
          placeholder="Bullet points work great. List the things you completed today."
          rows={4}
          required
        />
      </div>

      <div>
        <label htmlFor="blockers" className="field-label">
          Any blockers?{' '}
          <span className="text-xs font-normal text-slate-500">(optional)</span>
        </label>
        <textarea
          id="blockers"
          className="field-textarea"
          value={blockers}
          onChange={(e) => setBlockers(e.target.value)}
          maxLength={4000}
          placeholder="Anything getting in your way?"
          rows={3}
        />
      </div>

      <div>
        <label htmlFor="planned_tomorrow" className="field-label">
          What will you do tomorrow? <span className="text-rose-600">*</span>
        </label>
        <textarea
          id="planned_tomorrow"
          className="field-textarea"
          value={planned}
          onChange={(e) => setPlanned(e.target.value)}
          maxLength={4000}
          placeholder="Your plan for the next workday."
          rows={3}
          required
        />
      </div>

      {error && (
        <p className="text-sm text-rose-600" role="alert">
          {error}
        </p>
      )}

      <div className="flex items-center justify-end gap-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="btn-secondary"
            disabled={submitting}
          >
            Cancel
          </button>
        )}
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting
            ? mode === 'edit'
              ? 'Saving…'
              : 'Submitting…'
            : mode === 'edit'
              ? 'Save changes'
              : 'Submit EOD'}
        </button>
      </div>
    </form>
  );
}
