import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AgendadorView } from './components/AgendadorView';
import { BrandSymbol, BrandWordmark, EcoIcon } from './components/Icons';
import { IntegracaoView } from './components/IntegracaoView';
import { PrevisaoView } from './components/PrevisaoView';
import { RelatoriosView } from './components/RelatoriosView';
import {
  FALLBACK_TELEMETRY,
  JOB_STATUS_META,
  PRESETS,
  VIEWS_META,
  absDate,
  buildForecast,
  computeReportData,
  createSeedExamples,
  extractWindows,
  fmtAbs,
  getJobStatus,
  hh,
  mkJob,
  mod24,
  validateScheduleReq,
} from './lib/ecoopsEngine';
import {
  RequestLogEntry,
  ScheduleRequest,
  ScheduleResponse,
  ScheduledJob,
  SchedulerFormState,
  SnippetMode,
  TelemetryPoint,
  ViewId,
} from './types/ecoops';

const DEFAULT_API = import.meta.env.PROD ? '' : 'http://localhost:8000';

const INITIAL_API_URL = (() => {
  const envUrl = import.meta.env.VITE_API_URL?.trim();
  if (envUrl) return envUrl;
  try {
    return localStorage.getItem('ecoops.api') || DEFAULT_API;
  } catch {
    return DEFAULT_API;
  }
})();

export default function App() {
  const [view, setView] = useState<ViewId>('agendador');
  const [now, setNow] = useState<number>(() => new Date().getHours());

  const [apiUrl, setApiUrl] = useState<string>(INITIAL_API_URL);
  const [apiOnline, setApiOnline] = useState<boolean>(false);
  const [apiVersion, setApiVersion] = useState<string | null>(null);
  const [apiChecked, setApiChecked] = useState<boolean>(false);

  const [tel, setTel] = useState<TelemetryPoint[]>(FALLBACK_TELEMETRY);
  const [telSource, setTelSource] = useState<'local' | 'api'>('local');

  const [form, setForm] = useState<SchedulerFormState>({
    name: PRESETS[0].name,
    dur: PRESETS[0].dur,
    dl: PRESETS[0].dl,
    kw: PRESETS[0].kw,
    exec: 'celery',
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState<boolean>(false);

  const [result, setResult] = useState<ScheduleResponse | null>(null);
  const [resultReq, setResultReq] = useState<ScheduleRequest | null>(null);
  const [resultSource, setResultSource] = useState<'local' | 'api' | null>(null);
  const [resultAt, setResultAt] = useState<number | null>(null);
  const [resultErr, setResultErr] = useState<string | null>(null);
  const [snip, setSnip] = useState<SnippetMode>('curl');

  const [jobs, setJobs] = useState<ScheduledJob[]>(() => {
    const initialNow = new Date().getHours();
    return createSeedExamples(initialNow, FALLBACK_TELEMETRY);
  });
  const [includeExamples, setIncludeExamples] = useState<boolean>(true);
  const [log, setLog] = useState<RequestLogEntry[]>([]);

  const [connOpen, setConnOpen] = useState<boolean>(false);
  const [modalUrl, setModalUrl] = useState<string>(INITIAL_API_URL);

  const [toastMsg, setToastMsg] = useState<string>('');
  const [toastVisible, setToastVisible] = useState<boolean>(false);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMsg(message);
    setToastVisible(true);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastVisible(false);
    }, 2800);
  }, []);

  const pushLog = useCallback((entry: RequestLogEntry) => {
    setLog((prev) => [entry, ...prev].slice(0, 40));
  }, []);

  const callApi = useCallback(
    async <T,>(
      baseUrl: string,
      method: string,
      path: string,
      body?: unknown
    ): Promise<T> => {
      const url = baseUrl.replace(/\/+$/, '') + path;
      const t0 = performance.now();
      const ctl = new AbortController();
      const timeout = window.setTimeout(() => ctl.abort(), 3500);
      const entry: RequestLogEntry = {
        id: Math.random().toString(36).slice(2, 9),
        time: new Date(),
        method,
        path,
        status: '—',
        ms: 0,
      };
      try {
        const res = await fetch(url, {
          method,
          headers: body ? { 'Content-Type': 'application/json' } : {},
          body: body ? JSON.stringify(body) : undefined,
          signal: ctl.signal,
        });
        entry.status = res.status;
        entry.ms = Math.round(performance.now() - t0);
        const data = await res.json().catch(() => null);
        pushLog(entry);
        if (!res.ok) {
          const err = new Error('HTTP ' + res.status) as Error & {
            status?: number;
            data?: unknown;
          };
          err.status = res.status;
          err.data = data;
          throw err;
        }
        return data as T;
      } catch (e) {
        if (entry.status === '—') {
          entry.status = 'falhou';
          entry.ms = Math.round(performance.now() - t0);
          pushLog(entry);
        }
        throw e;
      } finally {
        window.clearTimeout(timeout);
      }
    },
    [pushLog]
  );

  const connect = useCallback(
    async (targetUrl: string): Promise<boolean> => {
      setApiChecked(false);
      let online = false;
      try {
        const health = await callApi<{ version?: string }>(
          targetUrl,
          'GET',
          '/'
        );
        online = true;
        setApiOnline(true);
        setApiVersion(health?.version ?? null);
        try {
          const telemetry = await callApi<TelemetryPoint[]>(
            targetUrl,
            'GET',
            '/api/grid-telemetry'
          );
          if (Array.isArray(telemetry) && telemetry.length > 0) {
            setTel(telemetry.slice().sort((a, b) => a.hour - b.hour));
            setTelSource('api');
          }
        } catch {
          // keep local telemetry if endpoint fails
        }
      } catch {
        online = false;
        setApiOnline(false);
        setApiVersion(null);
        setTel(FALLBACK_TELEMETRY);
        setTelSource('local');
      }
      setApiChecked(true);
      return online;
    },
    [callApi]
  );

  useEffect(() => {
    void connect(apiUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fc = useMemo(() => buildForecast(now, tel, 48), [now, tel]);
  const windows = useMemo(() => extractWindows(fc), [fc]);

  const navigate = useCallback((nextView: ViewId) => {
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleFormChange = useCallback((patch: Partial<SchedulerFormState>) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setFormError(null);
  }, []);

  const handleSelectPreset = useCallback((presetId: string) => {
    const p = PRESETS.find((x) => x.id === presetId);
    if (!p) return;
    setForm((prev) => ({
      ...prev,
      name: p.name,
      dur: p.dur,
      dl: p.dl,
      kw: p.kw,
    }));
    setFormError(null);
    setResult(null);
    setResultErr(null);
  }, []);

  // const runScheduleCalculation = useCallback(
  //   async (targetForm: SchedulerFormState, targetNow: number) => {
  //     const req: ScheduleRequest = {
  //       task_name: targetForm.name.trim(),
  //       duration_hours: parseInt(String(targetForm.dur), 10),
  //       deadline_hours_from_now: parseInt(String(targetForm.dl), 10),
  //       estimated_power_kw: parseFloat(String(targetForm.kw)),
  //       current_hour: mod24(targetNow),
  //     };
  //     const validationMsg = validateScheduleReq(req);
  //     if (validationMsg) {
  //       setFormError(validationMsg);
  //       return;
  //     }
  //     setFormError(null);
  //     setBusy(true);
  //     setResultErr(null);

  //     let res: ScheduleResponse | null = null;
  //     let src: 'local' | 'api' = 'local';

  //     if (apiOnline) {
  //       try {
  //         res = await callApi<ScheduleResponse>(
  //           apiUrl,
  //           'POST',
  //           '/api/schedule',
  //           req
  //         );
  //         src = 'api';
  //       } catch (err) {
  //         const typedErr = err as {
  //           status?: number;
  //           data?: { detail?: Array<{ msg?: string }> };
  //         };
  //         if (typedErr.status === 422) {
  //           setBusy(false);
  //           setResult(null);
  //           const msg =
  //             typedErr.data?.detail?.[0]?.msg || 'validação falhou';
  //           setResultErr('A API recusou os dados: ' + msg);
  //           return;
  //         }
  //         setApiOnline(false);
  //         showToast('A API não respondeu: calculado no navegador');
  //       }
  //     }
  //     setResult(res);
  //     setResultReq(req);
  //     setResultSource(src);
  //     setResultAt(targetNow);
  //     setBusy(false);

  //     if (window.innerWidth < 1180) {
  //       window.setTimeout(() => {
  //         document
  //           .getElementById('res-panel')
  //           ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  //       }, 50);
  //     }
  //   },
  //   [apiOnline, apiUrl, callApi, showToast, tel]
  // );

const runScheduleCalculation = useCallback(
  async (targetForm: SchedulerFormState, targetNow: number) => {
    const req: ScheduleRequest = {
      task_name: targetForm.name.trim(),
      duration_hours: parseInt(String(targetForm.dur), 10),
      deadline_hours_from_now: parseInt(String(targetForm.dl), 10),
      estimated_power_kw: parseFloat(String(targetForm.kw)),
      current_hour: mod24(targetNow),
    };

    const validationMsg = validateScheduleReq(req);

    if (validationMsg) {
      setFormError(validationMsg);
      return;
    }

    setFormError(null);
    setBusy(true);
    setResult(null);
    setResultErr(null);

    try {
      const res = await callApi<ScheduleResponse>(
        apiUrl,
        'POST',
        '/api/schedule',
        req
      );

      setResult(res);
      setResultReq(req);
      setResultSource('api');
      setResultAt(targetNow);
    } catch (err) {
      const typedErr = err as {
        status?: number;
        data?: {
          detail?: Array<{ msg?: string }> | string;
        };
      };

      if (typedErr.status === 422) {
        const detail = typedErr.data?.detail;
        const msg = Array.isArray(detail)
          ? detail[0]?.msg
          : detail;

        setResultErr('A API recusou os dados: ' + (msg || 'validação falhou'));
      } else {
        if (!typedErr.status) {
          setApiOnline(false);
        }

        setResultErr(
          'Não foi possível obter o cálculo. Verifique se o backend está funcionando.'
        );
      }
    } finally {
      setBusy(false);
    }

    if (window.innerWidth < 1180) {
      window.setTimeout(() => {
        document
          .getElementById('res-panel')
          ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 50);
    }
  },
  [apiUrl, callApi]
);

  const handleCalculate = useCallback(() => {
    void runScheduleCalculation(form, now);
  }, [form, now, runScheduleCalculation]);

  const handleExample17h = useCallback(() => {
    const nextNow = Math.floor(now / 24) * 24 + 17;
    const nextForm: SchedulerFormState = {
      ...form,
      name: PRESETS[0].name,
      dur: 4,
      dl: 24,
      kw: 40,
    };
    setNow(nextNow);
    setForm(nextForm);
    setResult(null);
    setResultErr(null);
    void runScheduleCalculation(nextForm, nextNow);
  }, [form, now, runScheduleCalculation]);

  const handleConfirmJob = useCallback(() => {
    if (!result || !resultReq || resultAt === null || !resultSource) return;
    const newJob = mkJob(
      resultReq,
      result,
      resultAt,
      resultSource,
      form.exec
    );
    setJobs((prev) => [...prev, newJob]);
    setResult(null);
    showToast(
      `“${newJob.req.task_name}” na fila para ${fmtAbs(newJob.startAbs, now)}`
    );
  }, [form.exec, now, result, resultAt, resultReq, resultSource, showToast]);

  const handleScheduleWindow = useCallback(
    (a: number, b: number) => {
      const currentDur = parseInt(String(form.dur), 10) || 1;
      const newDur = Math.max(1, Math.min(currentDur, b - a));
      const newDl = Math.min(48, Math.max(newDur, b));
      setForm((prev) => ({ ...prev, dur: newDur, dl: newDl }));
      setResult(null);
      setResultErr(null);
      navigate('agendador');
      showToast(`Prazo ajustado para cobrir a janela até ${hh(now + b)}`);
    },
    [form.dur, navigate, now, showToast]
  );

  const handleExportCSV = useCallback(() => {
    const D = computeReportData(jobs, includeExamples, tel);
    const rows: Array<Array<string | number>> = [
      [
        'tarefa',
        'inicio',
        'fim',
        'status',
        'kwh',
        'gco2e_ecoops',
        'gco2e_imediato',
        'evitado_pct',
        'custo_brl',
        'custo_imediato_brl',
        'origem',
      ],
    ];
    D.js.forEach((j) =>
      rows.push([
        j.req.task_name,
        absDate(j.startAbs).toISOString(),
        absDate(j.endAbs).toISOString(),
        JOB_STATUS_META[getJobStatus(j, now)][0],
        j.res.total_energy_kwh,
        j.res.optimal_schedule.total_carbon_g,
        j.res.immediate_schedule.total_carbon_g,
        j.res.savings.carbon_saved_percent,
        j.res.optimal_schedule.total_cost_brl,
        j.res.immediate_schedule.total_cost_brl,
        j.source,
      ])
    );
    const csv = rows
      .map((r) =>
        r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')
      )
      .join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' }));
    a.download = 'ecoops-relatorio.csv';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }, [includeExamples, jobs, now, tel]);

  const handleSaveUrl = useCallback(
    (rawUrl: string) => {
      let u = (rawUrl || '').trim() || 'http://localhost:8000';
      if (!/^https?:\/\//.test(u)) u = 'http://' + u;
      u = u.replace(/\/+$/, '');
      setApiUrl(u);
      try {
        localStorage.setItem('ecoops.api', u);
      } catch {
        // ignore storage errors
      }
      void connect(u).then((ok) =>
        showToast(
          ok ? 'API conectada' : 'A API não respondeu: modo demonstração'
        )
      );
    },
    [connect, showToast]
  );

  const handleRetryConn = useCallback(() => {
    void connect(apiUrl).then((ok) =>
      showToast(ok ? 'API conectada' : 'A API não respondeu')
    );
  }, [apiUrl, connect, showToast]);

  const clockLabel =
    absDate(now)
      .toLocaleDateString('pt-BR', {
        weekday: 'short',
        day: '2-digit',
        month: '2-digit',
      })
      .replace('.', '') +
    ' · ' +
    hh(now).replace('h', ':00');

  const [eyebrow, headline, subtitle] = VIEWS_META[view];

  const connLabel = !apiChecked
    ? 'Conectando…'
    : apiOnline
      ? `API conectada · v${apiVersion || '?'}`
      : 'Modo demonstração';

  const dotClass =
    'dot' + (apiChecked ? (apiOnline ? ' on' : ' demo') : '');

  return (
    <>
      <header className="topbar">
        <div className="brand">
          <span className="badge" aria-hidden="true">
            <BrandSymbol />
          </span>
          <BrandWordmark className="word" />
        </div>

        <nav className="tabs" aria-label="Seções">
          <button
            type="button"
            className={`tab ${view === 'agendador' ? 'on' : ''}`}
            onClick={() => navigate('agendador')}
          >
            <EcoIcon name="tabAgendador" />
            Agendador
          </button>
          <button
            type="button"
            className={`tab ${view === 'previsao' ? 'on' : ''}`}
            onClick={() => navigate('previsao')}
          >
            <EcoIcon name="tabPrevisao" />
            Previsão de curtailment
          </button>
          <button
            type="button"
            className={`tab ${view === 'relatorios' ? 'on' : ''}`}
            onClick={() => navigate('relatorios')}
          >
            <EcoIcon name="tabRelatorios" />
            Relatórios
          </button>
          <button
            type="button"
            className={`tab ${view === 'integracao' ? 'on' : ''}`}
            onClick={() => navigate('integracao')}
          >
            <EcoIcon name="tabIntegracao" />
            Integração
          </button>
        </nav>

        <div className="status">
          <button
            type="button"
            className="conn"
            title="Conexão com a API do protótipo"
            onClick={() => {
              setModalUrl(apiUrl);
              setConnOpen(true);
            }}
          >
            <span className={dotClass} />
            <span className="lbl">{connLabel}</span>
          </button>
        </div>
      </header>

      <main>
        <div className="phead">
          <div>
            <div className="eyebrow">{eyebrow}</div>
            <h1>{headline}</h1>
            <p>{subtitle}</p>
          </div>
          <div
            className="clock"
            title="Relógio da simulação: avance as horas para ver as tarefas andarem na fila"
          >
            <button
              type="button"
              className="ib"
              aria-label="Voltar 1 hora"
              onClick={() => {
                setNow((prev) => prev - 1);
                setResult(null);
              }}
            >
              ‹
            </button>
            <div className="t">
              <small>Relógio da simulação</small>
              <b>{clockLabel}</b>
            </div>
            <button
              type="button"
              className="ib"
              aria-label="Avançar 1 hora"
              onClick={() => {
                setNow((prev) => prev + 1);
                setResult(null);
              }}
            >
              ›
            </button>
            <button
              type="button"
              className="btn sm"
              onClick={() => {
                setNow(new Date().getHours());
                setResult(null);
              }}
            >
              Agora
            </button>
          </div>
        </div>

        {view === 'agendador' && (
          <AgendadorView
            now={now}
            apiOnline={apiOnline}
            apiUrl={apiUrl}
            telSource={telSource}
            form={form}
            onFormChange={handleFormChange}
            onSelectPreset={handleSelectPreset}
            formError={formError}
            busy={busy}
            onCalculate={handleCalculate}
            onExample17h={handleExample17h}
            result={result}
            resultReq={resultReq}
            resultSource={resultSource}
            resultAt={resultAt}
            resultErr={resultErr}
            onConfirmJob={handleConfirmJob}
            onResetResult={() => setResult(null)}
            snip={snip}
            onSnipChange={setSnip}
            fc={fc}
            windows={windows}
            jobs={jobs}
            includeExamples={includeExamples}
            onNavigate={navigate}
          />
        )}

        {view === 'previsao' && (
          <PrevisaoView
            now={now}
            fc={fc}
            windows={windows}
            onScheduleWindow={handleScheduleWindow}
          />
        )}

        {view === 'relatorios' && (
          <RelatoriosView
            now={now}
            jobs={jobs}
            tel={tel}
            includeExamples={includeExamples}
            onToggleExamples={() => setIncludeExamples((v) => !v)}
            onExportCSV={handleExportCSV}
            onPrint={() => window.print()}
          />
        )}

        {view === 'integracao' && (
          <IntegracaoView
            apiOnline={apiOnline}
            apiUrl={apiUrl}
            telSource={telSource}
            log={log}
            onSaveUrl={handleSaveUrl}
            onRetry={handleRetryConn}
          />
        )}
      </main>

      {connOpen && (
        <div
          className="dlg-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dlg-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConnOpen(false);
          }}
        >
          <div className="dlg-card">
            <div className="eyebrow">Conexão</div>
            <h2
              id="dlg-title"
              className="mf"
              style={{ fontSize: 22, margin: '6px 0' }}
            >
              API do protótipo
            </h2>
            <p
              style={{
                margin: '0 0 14px',
                color: 'var(--txt2)',
                fontSize: 14,
              }}
            >
              Rode o backend do repositório com{' '}
              <code className="code">uvicorn backend.main:app --port 8000</code>{' '}
              e aponte para ele. Sem a API, a plataforma usa no navegador o
              mesmo algoritmo do <code className="code">solver.py</code>.
            </p>
            <label className="fld">
              <small>URL base</small>
              <input
                value={modalUrl}
                onChange={(e) => setModalUrl(e.target.value)}
                placeholder="http://localhost:8000"
              />
            </label>
            <div
              style={{
                display: 'flex',
                gap: 8,
                justifyContent: 'flex-end',
                flexWrap: 'wrap',
                marginTop: 16,
              }}
            >
              <button
                type="button"
                className="btn"
                onClick={() => setConnOpen(false)}
              >
                Fechar
              </button>
              <button
                type="button"
                className="btn neon"
                onClick={() => {
                  handleSaveUrl(modalUrl);
                  setConnOpen(false);
                }}
              >
                Testar e conectar
              </button>
            </div>
          </div>
        </div>
      )}

      <div className={`toast ${toastVisible ? 'on' : ''}`} role="status">
        <i />
        <span>{toastMsg}</span>
      </div>
    </>
  );
}
