export type ViewId = 'agendador' | 'previsao' | 'relatorios' | 'integracao';

export type ExecutorId = 'celery' | 'rq' | 'sidekiq' | 'k8s' | 'airflow';

export type JobSource = 'exemplo' | 'local' | 'api';

export type JobStatus = 'wait' | 'run' | 'done';

export type SnippetMode = 'curl' | 'exec';

export interface TelemetryPoint {
  hour: number;
  carbon_intensity_g_kwh: number;
  primary_source: string;
  tariff_brl_kwh: number;
}

export interface ScheduleRequest {
  task_name: string;
  duration_hours: number;
  deadline_hours_from_now: number;
  estimated_power_kw: number;
  current_hour: number;
}

export interface HourlyBreakdown {
  hour: number;
  primary_source: string;
  carbon_intensity_g_kwh: number;
  tariff_brl_kwh: number;
  hourly_carbon_g: number;
  hourly_cost_brl: number;
}

export interface ScheduleWindow {
  start_hour: number;
  end_hour: number;
  delay_hours: number;
  total_carbon_g: number;
  total_cost_brl: number;
  avg_carbon_intensity_g_kwh: number;
  hourly_breakdown: HourlyBreakdown[];
}

export interface ScheduleSavings {
  carbon_saved_g: number;
  carbon_saved_percent: number;
  cost_saved_brl: number;
  cost_saved_percent: number;
}

export interface ScheduleResponse {
  task_name: string;
  duration_hours: number;
  estimated_power_kw: number;
  total_energy_kwh: number;
  immediate_schedule: ScheduleWindow;
  optimal_schedule: ScheduleWindow;
  savings: ScheduleSavings;
  recommendation_summary: string;
}

export interface ScheduledJob {
  id: string;
  req: ScheduleRequest;
  res: ScheduleResponse;
  created: number;
  startAbs: number;
  endAbs: number;
  deadlineAbs: number;
  source: JobSource;
  exec: ExecutorId;
}

export interface ForecastPoint {
  t: number;
  abs: number;
  h: number;
  ci: number;
  src: string;
  tar: number;
  p: number;
  mw: number;
  ene: number;
  cnf: number;
  ext: number;
}

export interface CurtailmentWindow {
  a: number;
  b: number;
  peak: number;
  peakT: number;
  mwh: number;
  ene: number;
  cnf: number;
  ext: number;
  src: Record<string, number>;
}

export interface PeakPeriod {
  a: number;
  b: number;
}

export interface RequestLogEntry {
  id: string;
  time: Date;
  method: string;
  path: string;
  status: number | string;
  ms: number;
}

export interface SchedulerFormState {
  name: string;
  dur: number | string;
  dl: number | string;
  kw: number | string;
  exec: ExecutorId;
}

export interface ChartJobLane {
  a: number;
  b: number;
  label: string;
  lane: number;
  fill?: string;
  text?: string;
  ghost?: boolean;
}

export interface FlowChartOptions {
  h?: number;
  jobs?: ChartJobLane[];
  arrow?: {
    from: [number, number];
    to: [number, number];
  };
  sla?: number | null;
}
