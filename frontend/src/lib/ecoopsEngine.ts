import {
  CurtailmentWindow,
  ExecutorId,
  ForecastPoint,
  HourlyBreakdown,
  JobStatus,
  PeakPeriod,
  ScheduleRequest,
  ScheduleResponse,
  ScheduleWindow,
  ScheduledJob,
  TelemetryPoint,
} from '../types/ecoops';

export const FALLBACK_TELEMETRY: TelemetryPoint[] = (
  [
    [0, 55, 'Wind', 0.55],
    [1, 45, 'Wind', 0.55],
    [2, 40, 'Wind', 0.55],
    [3, 42, 'Wind', 0.55],
    [4, 50, 'Wind/Hydro', 0.55],
    [5, 65, 'Hydro', 0.55],
    [6, 85, 'Hydro', 0.55],
    [7, 95, 'Hydro', 0.55],
    [8, 80, 'Solar/Hydro', 0.55],
    [9, 60, 'Solar', 0.55],
    [10, 45, 'Solar', 0.55],
    [11, 35, 'Solar Surplus', 0.55],
    [12, 25, 'Solar Surplus', 0.55],
    [13, 30, 'Solar Surplus', 0.55],
    [14, 40, 'Solar', 0.55],
    [15, 55, 'Solar/Hydro', 0.55],
    [16, 75, 'Hydro', 0.55],
    [17, 110, 'Hydro/Thermal', 0.55],
    [18, 185, 'Gas Thermal Peaker', 1.65],
    [19, 220, 'Gas Thermal Peaker', 1.65],
    [20, 205, 'Gas Thermal Peaker', 1.65],
    [21, 160, 'Gas/Hydro', 1.65],
    [22, 95, 'Hydro/Wind', 0.55],
    [23, 70, 'Wind', 0.55],
  ] as const
).map(([hour, ci, src, tar]) => ({
  hour,
  carbon_intensity_g_kwh: ci,
  primary_source: src,
  tariff_brl_kwh: tar,
}));

export const PRESETS = [
  { id: 'ia', name: 'Treino de modelo de IA', dur: 4, dl: 24, kw: 40 },
  { id: 'etl', name: 'ETL diário de faturamento', dur: 2, dl: 12, kw: 15 },
  { id: 'bkp', name: 'Backup completo', dur: 3, dl: 18, kw: 8 },
  { id: 'rnd', name: 'Renderização 3D', dur: 6, dl: 36, kw: 60 },
] as const;

export const EXEC_LABELS: Record<ExecutorId, string> = {
  celery: 'Celery',
  rq: 'RQ',
  sidekiq: 'Sidekiq',
  k8s: 'Kubernetes CronJob',
  airflow: 'Apache Airflow',
};


export const CLEAN_CI = 60; // gCO2/kWh: hora "verde" nos relatórios
export const RISK_WINDOW = 0.5; // probabilidade mínima de corte para marcar uma janela

export const SRC_MAP: Record<string, string> = {
  'Gas Thermal Peaker': 'Térmica a gás (pico)',
  'Solar Surplus': 'Excedente solar',
  Thermal: 'Térmica',
  Wind: 'Eólica',
  Hydro: 'Hídrica',
  Solar: 'Solar',
  Gas: 'Gás',
};

export const CAT_COLOR: Record<string, string> = {
  Solar: '#31F79F',
  'Eólica': '#8FE9C2',
  'Hídrica': '#0F7A4F',
  'Térmica fóssil': '#FFC53D',
};

export const AVATAR_PALETTES: Array<[string, string]> = [
  ['#06291D', '#31F79F'],
  ['#C9FCE3', '#06291D'],
  ['#31F79F', '#06291D'],
  ['#0F7A4F', '#FFFFFF'],
];

export const JOB_STATUS_META: Record<JobStatus, [string, string]> = {
  wait: ['Aguardando janela', 'ghost'],
  run: ['Executando', 'neon'],
  done: ['Concluída', 'menta'],
};

export const VIEWS_META = {
  agendador: [
    'Agendador',
    'Painel Principal'
  ],
  previsao: [
    'Previsão de curtailment · 48 h',
    'Previsões'
  ],
  relatorios: [
    'Gere Relatórios',
    'Relatórios'
  ],
  integracao: [
    'Conecte-se com a API',
    'Integração'
  ],
} as const;

export const nf = (v: number, d = 0): string =>
  Number(v).toLocaleString('pt-BR', {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });

export const brl = (v: number): string => 'R$ ' + nf(v, 2);

export const kg = (g: number): number => g / 1000;

export const clamp = (v: number, a = 0, b = 1): number =>
  Math.max(a, Math.min(b, v));

export const r2 = (v: number): number => Math.round(v * 100) / 100;
export const r4 = (v: number): number => Math.round(v * 10000) / 10000;

export const mod24 = (h: number): number => ((h % 24) + 24) % 24;

export const hh = (h: number): string => String(mod24(h)).padStart(2, '0') + 'h';

export const DAY_BASE = (() => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
})();

export const absDate = (n: number): Date => new Date(DAY_BASE + n * 3600e3);

export const dayLbl = (n: number, now: number): string => {
  const d = Math.floor(n / 24) - Math.floor(now / 24);
  if (d === 0) return 'hoje';
  if (d === 1) return 'amanhã';
  if (d === -1) return 'ontem';
  return absDate(n).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
  });
};

export const fmtAbs = (n: number, now: number): string =>
  `${dayLbl(n, now)} · ${hh(n)}`;

export const tAt = (tel: TelemetryPoint[], h: number): TelemetryPoint =>
  tel.find((t) => t.hour === mod24(h)) || {
    hour: mod24(h),
    carbon_intensity_g_kwh: 0,
    primary_source: 'Desconhecida',
    tariff_brl_kwh: 0,
  };

export const ptSrc = (s: string): string =>
  String(s)
    .split('/')
    .map((x) => SRC_MAP[x.trim()] || x.trim())
    .join(' / ');

export const ptText = (s: string): string => {
  let o = String(s);
  Object.keys(SRC_MAP)
    .sort((a, b) => b.length - a.length)
    .forEach((k) => {
      o = o.split(k).join('\u0000' + k + '\u0000');
    });
  return o.replace(/\u0000([^\u0000]+)\u0000/g, (_, k) => SRC_MAP[k] || k);
};

export const srcCats = (s: string): string[] =>
  String(s)
    .split('/')
    .map((x) => {
      const lower = x.trim().toLowerCase();
      if (lower.includes('solar')) return 'Solar';
      if (lower.includes('wind')) return 'Eólica';
      if (lower.includes('hydro')) return 'Hídrica';
      return 'Térmica fóssil';
    });

export const initials = (s: string): string =>
  s
    .split(/\s+/)
    .filter((w) => w.length > 2)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('') || 'JB';

/* ---------------- solver: port 1:1 de backend/solver.py ---------------- */
function evalWindow(
  off: number,
  req: ScheduleRequest,
  tm: Record<number, TelemetryPoint>
): ScheduleWindow {
  const start = (req.current_hour + off) % 24;
  const end = (start + req.duration_hours) % 24;
  let tc = 0;
  let tk = 0;
  let ti = 0;
  const hb: HourlyBreakdown[] = [];
  for (let i = 0; i < req.duration_hours; i++) {
    const h = (start + i) % 24;
    const t = tm[h] || {
      hour: h,
      carbon_intensity_g_kwh: 0,
      primary_source: 'Desconhecida',
      tariff_brl_kwh: 0,
    };
    const ci = +t.carbon_intensity_g_kwh;
    const tar = +t.tariff_brl_kwh;
    const sc = req.estimated_power_kw * ci;
    const sk = req.estimated_power_kw * tar;
    tc += sc;
    tk += sk;
    ti += ci;
    hb.push({
      hour: h,
      primary_source: String(t.primary_source),
      carbon_intensity_g_kwh: r2(ci),
      tariff_brl_kwh: r4(tar),
      hourly_carbon_g: r2(sc),
      hourly_cost_brl: r2(sk),
    });
  }
  return {
    start_hour: start,
    end_hour: end,
    delay_hours: off,
    total_carbon_g: r2(tc),
    total_cost_brl: r2(tk),
    avg_carbon_intensity_g_kwh: r2(
      req.duration_hours ? ti / req.duration_hours : 0
    ),
    hourly_breakdown: hb,
  };
}

export function localSchedule(
  req: ScheduleRequest,
  tel: TelemetryPoint[]
): ScheduleResponse {
  const tm: Record<number, TelemetryPoint> = {};
  tel.forEach((t) => {
    tm[t.hour] = t;
  });
  const imm = evalWindow(0, req, tm);
  let best = imm;
  for (let o = 0; o <= req.deadline_hours_from_now - req.duration_hours; o++) {
    const c = evalWindow(o, req, tm);
    const better =
      c.total_carbon_g < best.total_carbon_g ||
      (c.total_carbon_g === best.total_carbon_g &&
        c.total_cost_brl < best.total_cost_brl) ||
      (c.total_carbon_g === best.total_carbon_g &&
        c.total_cost_brl === best.total_cost_brl &&
        c.delay_hours < best.delay_hours);
    if (better) best = c;
  }
  const cs = Math.max(0, r2(imm.total_carbon_g - best.total_carbon_g));
  const ks = Math.max(0, r2(imm.total_cost_brl - best.total_cost_brl));
  const cp = imm.total_carbon_g > 0 ? r2((cs / imm.total_carbon_g) * 100) : 0;
  const kp = imm.total_cost_brl > 0 ? r2((ks / imm.total_cost_brl) * 100) : 0;
  let rec: string;
  if (best.delay_hours === 0 || (cs === 0 && ks === 0)) {
    rec = `Execute a tarefa '${req.task_name}' imediatamente às ${String(
      best.start_hour
    ).padStart(
      2,
      '0'
    )}:00. A janela atual já é a opção mais eficiente em carbono.`;
  } else {
    const srcs = [
      ...new Set(best.hourly_breakdown.map((s) => s.primary_source)),
    ].join(', ');
    rec = `Desloque a tarefa '${req.task_name}' em ${
      best.delay_hours
    }h para iniciar às ${String(best.start_hour).padStart(
      2,
      '0'
    )}:00 (término às ${String(best.end_hour).padStart(
      2,
      '0'
    )}:00). Isso evita o horário de pico de carbono, reduzindo emissões em ${cp.toFixed(
      1
    )}% (${cs.toFixed(1)}g CO2eq) e custos em ${kp.toFixed(
      1
    )}% (R$ ${ks.toFixed(2)}) aproveitando a geração por ${srcs}.`;
  }
  return {
    task_name: req.task_name,
    duration_hours: req.duration_hours,
    estimated_power_kw: req.estimated_power_kw,
    total_energy_kwh: r2(req.duration_hours * req.estimated_power_kw),
    immediate_schedule: imm,
    optimal_schedule: best,
    savings: {
      carbon_saved_g: cs,
      carbon_saved_percent: cp,
      cost_saved_brl: ks,
      cost_saved_percent: kp,
    },
    recommendation_summary: rec,
  };
}

export function validateScheduleReq(q: ScheduleRequest): string | null {
  if (!q.task_name.trim()) return 'Dê um nome para a tarefa.';
  if (
    Number.isNaN(q.duration_hours) ||
    !(q.duration_hours >= 1 && q.duration_hours <= 24)
  ) {
    return 'A duração deve ficar entre 1 e 24 horas.';
  }
  if (
    Number.isNaN(q.deadline_hours_from_now) ||
    !(q.deadline_hours_from_now >= 1 && q.deadline_hours_from_now <= 48)
  ) {
    return 'O prazo (SLA) deve ficar entre 1 e 48 horas.';
  }
  if (q.deadline_hours_from_now < q.duration_hours) {
    return 'O prazo precisa ser maior ou igual à duração.';
  }
  if (Number.isNaN(q.estimated_power_kw) || !(q.estimated_power_kw >= 0)) {
    return 'A potência não pode ser negativa.';
  }
  return null;
}

/* ---------------- previsão de curtailment ---------------- */
export function forecastAt(
  t: number,
  now: number,
  tel: TelemetryPoint[]
): ForecastPoint {
  const abs = now + t;
  const h = mod24(abs);
  const point = tAt(tel, h);
  const ci = +point.carbon_intensity_g_kwh;
  let s = clamp((105 - ci) / 80);
  if (Math.floor(abs / 24) !== Math.floor(now / 24)) {
    s = clamp(s * (1 + 0.07 * Math.sin(h * 1.3 + 0.5)));
  }
  const p = Math.round(Math.pow(s, 1.15) * 96) / 100;
  const src = String(point.primary_source).toLowerCase();
  const mix = src.includes('solar')
    ? [0.7, 0.21, 0.09]
    : src.includes('wind')
      ? [0.56, 0.31, 0.13]
      : [0.48, 0.3, 0.22];
  const mw = Math.round(p * p * 3400);
  return {
    t,
    abs,
    h,
    ci,
    src: point.primary_source,
    tar: +point.tariff_brl_kwh,
    p,
    mw,
    ene: mw * mix[0],
    cnf: mw * mix[1],
    ext: mw * mix[2],
  };
}

export function buildForecast(
  now: number,
  tel: TelemetryPoint[],
  n = 48
): ForecastPoint[] {
  return Array.from({ length: n }, (_, t) => forecastAt(t, now, tel));
}

export function extractWindows(fc: ForecastPoint[]): CurtailmentWindow[] {
  const out: CurtailmentWindow[] = [];
  let cur: CurtailmentWindow | null = null;
  fc.forEach((f) => {
    if (f.p >= RISK_WINDOW) {
      if (!cur) {
        cur = {
          a: f.t,
          b: f.t + 1,
          peak: 0,
          peakT: f.t,
          mwh: 0,
          ene: 0,
          cnf: 0,
          ext: 0,
          src: {},
        };
      }
      cur.b = f.t + 1;
      if (f.p > cur.peak) {
        cur.peak = f.p;
        cur.peakT = f.t;
      }
      cur.mwh += f.mw;
      cur.ene += f.ene;
      cur.cnf += f.cnf;
      cur.ext += f.ext;
      srcCats(f.src).forEach((c) => {
        if (cur) cur.src[c] = 1;
      });
    } else if (cur) {
      out.push(cur);
      cur = null;
    }
  });
  if (cur) out.push(cur);
  return out;
}

export function extractPeaks(fc: ForecastPoint[]): PeakPeriod[] {
  const out: PeakPeriod[] = [];
  let c: PeakPeriod | null = null;
  fc.forEach((f) => {
    if (f.tar > 0.6 || f.ci >= 150) {
      if (!c) c = { a: f.t, b: f.t + 1 };
      c.b = f.t + 1;
    } else if (c) {
      out.push(c);
      c = null;
    }
  });
  if (c) out.push(c);
  return out;
}

/* ---------------- jobs ---------------- */
export const getJobStatus = (j: ScheduledJob, now: number): JobStatus =>
  now < j.startAbs ? 'wait' : now < j.endAbs ? 'run' : 'done';

export function mkJob(
  req: ScheduleRequest,
  res: ScheduleResponse,
  created: number,
  source: ScheduledJob['source'],
  exec: ExecutorId
): ScheduledJob {
  const start = created + res.optimal_schedule.delay_hours;
  return {
    id: Math.random().toString(36).slice(2, 8),
    req,
    res,
    created,
    startAbs: start,
    endAbs: start + req.duration_hours,
    deadlineAbs: created + req.deadline_hours_from_now,
    source,
    exec,
  };
}

export function createSeedExamples(
  now: number,
  tel: TelemetryPoint[]
): ScheduledJob[] {
  const ex: Array<[string, number, number, number, number, ExecutorId]> = [
    ['Treino de modelo de recomendação', 4, 30, 45, 1, 'celery'],
    ['Backup incremental do data lake', 3, 20, 10, 2, 'k8s'],
    ['Fine-tuning do modelo de atendimento', 5, 30, 55, 140, 'celery'],
    ['ETL de faturamento mensal', 2, 12, 15, 118, 'airflow'],
    ['Backup para armazenamento frio', 3, 18, 8, 92, 'k8s'],
    ['Renderização do catálogo 3D', 6, 36, 60, 70, 'celery'],
    ['Reindexação de busca', 2, 10, 12, 40, 'sidekiq'],
    ['Treino do modelo de churn', 4, 24, 35, 26, 'celery'],
    ['Processamento de logs em lote', 2, 14, 20, 4, 'airflow'],
  ];
  return ex.map(([name, dur, dl, kw, ago, exec]) => {
    const created = now - ago;
    const req: ScheduleRequest = {
      task_name: name,
      duration_hours: dur,
      deadline_hours_from_now: dl,
      estimated_power_kw: kw,
      current_hour: mod24(created),
    };
    return mkJob(req, localSchedule(req, tel), created, 'exemplo', exec);
  });
}

export interface ReportAggregate {
  js: ScheduledJob[];
  kwh: number;
  em: number;
  base: number;
  cost: number;
  costB: number;
  clean: number;
  cleanB: number;
  surplus: number;
  greenH: number;
  mix: Record<'Solar' | 'Eólica' | 'Hídrica' | 'Térmica fóssil', number>;
}

export function computeReportData(
  jobs: ScheduledJob[],
  includeExamples: boolean,
  tel: TelemetryPoint[]
): ReportAggregate {
  const js = jobs
    .filter((j) => includeExamples || j.source !== 'exemplo')
    .sort((a, b) => a.startAbs - b.startAbs);
  const riskByHour: Record<number, number> = {};
  for (let h = 0; h < 24; h++) {
    const ci = +tAt(tel, h).carbon_intensity_g_kwh;
    riskByHour[h] = Math.pow(clamp((105 - ci) / 80), 1.15) * 0.96;
  }
  let kwh = 0;
  let em = 0;
  let base = 0;
  let cost = 0;
  let costB = 0;
  let clean = 0;
  let cleanB = 0;
  let surplus = 0;
  let greenH = 0;
  const mix: Record<'Solar' | 'Eólica' | 'Hídrica' | 'Térmica fóssil', number> = {
    Solar: 0,
    'Eólica': 0,
    'Hídrica': 0,
    'Térmica fóssil': 0,
  };

  js.forEach((j) => {
    const P = j.req.estimated_power_kw;
    kwh += j.res.total_energy_kwh;
    em += j.res.optimal_schedule.total_carbon_g;
    base += j.res.immediate_schedule.total_carbon_g;
    cost += j.res.optimal_schedule.total_cost_brl;
    costB += j.res.immediate_schedule.total_cost_brl;
    j.res.optimal_schedule.hourly_breakdown.forEach((s) => {
      if (s.carbon_intensity_g_kwh <= CLEAN_CI) {
        clean += P;
        greenH++;
      }
      if (riskByHour[s.hour] >= RISK_WINDOW) surplus += P;
      const cs = srcCats(s.primary_source);
      cs.forEach((c) => {
        if (c in mix) {
          mix[c as keyof typeof mix] += P / cs.length;
        }
      });
    });
    j.res.immediate_schedule.hourly_breakdown.forEach((s) => {
      if (s.carbon_intensity_g_kwh <= CLEAN_CI) cleanB += P;
    });
  });

  return { js, kwh, em, base, cost, costB, clean, cleanB, surplus, greenH, mix };
}

export function buildSnippets(
  q: ScheduleRequest,
  res: ScheduleResponse,
  startAbs: number,
  apiUrl: string
) {
  const d = absDate(startAbs);
  const off = -d.getTimezoneOffset();
  const sign = off >= 0 ? '+' : '-';
  const oh = String(Math.floor(Math.abs(off) / 60)).padStart(2, '0');
  const om = String(Math.abs(off) % 60).padStart(2, '0');
  const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(d.getDate()).padStart(2, '0')}T${String(d.getHours()).padStart(
    2,
    '0'
  )}:00:00${sign}${oh}:${om}`;
  const fn =
    q.task_name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') || 'tarefa';

  const camelFn = fn.replace(/(^|_)(\w)/g, (_, __, b: string) => b.toUpperCase());

  return {
    iso,
    fn,
    camelFn,
    d,
    curlBody: JSON.stringify(q),
    apiUrl,
    startHour: res.optimal_schedule.start_hour,
    delayHours: res.optimal_schedule.delay_hours,
  };
}
