CREATE TABLE IF NOT EXISTS eod_reports (
  id SERIAL PRIMARY KEY,
  user_name TEXT NOT NULL,
  report_date DATE NOT NULL DEFAULT CURRENT_DATE,
  completed_today TEXT NOT NULL,
  blockers TEXT,
  planned_tomorrow TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_eod_date ON eod_reports(report_date DESC);
