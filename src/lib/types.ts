export type EodReport = {
  id: number;
  user_name: string;
  report_date: string;
  completed_today: string;
  blockers: string | null;
  planned_tomorrow: string;
  created_at: string;
};

export type EodPayload = {
  user_name: string;
  completed_today: string;
  blockers: string;
  planned_tomorrow: string;
  report_date?: string;
};
