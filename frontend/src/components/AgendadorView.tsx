import React from 'react';
import {
  AVATAR_PALETTES,
  EXEC_LABELS,
  JOB_STATUS_META,
  PRESETS,
  brl,
  buildSnippets,
  dayLbl,
  fmtAbs,
  getJobStatus,
  hh,
  initials,
  kg,
  nf,
  ptSrc,
  ptText,
} from '../lib/ecoopsEngine';
import {
  CurtailmentWindow,
  ExecutorId,
  FlowChartOptions,
  ForecastPoint,
  JobStatus,
  ScheduleRequest,
  ScheduleResponse,
  ScheduledJob,
  SchedulerFormState,
  SnippetMode,
  ViewId,
} from '../types/ecoops';
import { FlowChart } from './Charts';
import { BrandSymbol, EcoIcon } from './Icons';

interface AgendadorViewProps {
  now: number;
  apiOnline: boolean;
  apiUrl: string;
  telSource: 'local' | 'api';
  form: SchedulerFormState;
  onFormChange: (patch: Partial<SchedulerFormState>) => void;
  onSelectPreset: (presetId: string) => void;
  formError: string | null;
  busy: boolean;
  onCalculate: () => void;
  onExample17h: () => void;
  result: ScheduleResponse | null;
  resultReq: ScheduleRequest | null;
  resultSource: 'local' | 'api' | null;
  resultAt: number | null;
  resultErr: string | null;
  onConfirmJob: () => void;
  onResetResult: () => void;
  snip: SnippetMode;
  onSnipChange: (mode: SnippetMode) => void;
  fc: ForecastPoint[];
  windows: CurtailmentWindow[];
  jobs: ScheduledJob[];
  includeExamples: boolean;
  onNavigate: (view: ViewId) => void;
}

export const AgendadorView: React.FC<AgendadorViewProps> = ({
  now,
  apiOnline,
  apiUrl,
  telSource,
  form,
  onFormChange,
  onSelectPreset,
  formError,
  busy,
  onCalculate,
  onExample17h,
  result,
  resultReq,
  resultSource,
  resultAt,
  resultErr,
  onConfirmJob,
  onResetResult,
  snip,
  onSnipChange,
  fc,
  windows,
  jobs,
  includeExamples,
  onNavigate,
}) => {
  const next = windows[0];
  const all = jobs.filter((j) => includeExamples || j.source !== 'exemplo');
  const avoided = all.reduce((s, j) => s + j.res.savings.carbon_saved_g, 0);
  const saved = all.reduce((s, j) => s + j.res.savings.cost_saved_brl, 0);
  const mx = fc.reduce((a, b) => (b.p > a.p ? b : a), fc[0]);
  const nextTxt = !next
    ? '—'
    : next.a === 0
      ? `agora → ${hh(now + next.b)}`
      : `${hh(now + next.a)} → ${hh(now + next.b)}`;

  const cols: Record<JobStatus, ScheduledJob[]> = {
    wait: [],
    run: [],
    done: [],
  };
  jobs.forEach((j) => cols[getJobStatus(j, now)].push(j));
  cols.wait.sort((a, b) => a.startAbs - b.startAbs);
  cols.run.sort((a, b) => a.endAbs - b.endAbs);
  cols.done.sort((a, b) => b.endAbs - a.endAbs);

  const live = [...cols.run, ...cols.wait];
  const lanes = live.map((j, i) => ({
    a: j.startAbs - now,
    b: j.endAbs - now,
    label: j.req.task_name.split(' ').slice(0, 2).join(' '),
    lane: i % 2,
    fill: getJobStatus(j, now) === 'run' ? '#06291D' : '#C9FCE3',
    text: getJobStatus(j, now) === 'run' ? '#31F79F' : '#06291D',
  }));

  let chartOpts: FlowChartOptions = { jobs: lanes };
  if (result && resultReq && resultAt === now) {
    const o = result.optimal_schedule;
    chartOpts = {
      jobs: [
        {
          a: 0,
          b: resultReq.duration_hours,
          label: 'agora',
          ghost: true,
          lane: 0,
        },
        {
          a: o.delay_hours,
          b: o.delay_hours + resultReq.duration_hours,
          label: 'nova tarefa',
          lane: o.delay_hours > 0 && o.delay_hours < resultReq.duration_hours ? 1 : 0,
          fill: '#31F79F',
          text: '#06291D',
        },
      ],
      arrow: {
        from: [0, resultReq.duration_hours],
        to: [o.delay_hours, o.delay_hours + resultReq.duration_hours],
      },
      sla: resultReq.deadline_hours_from_now,
    };
  }

  const renderJobCard = (j: ScheduledJob) => {
    const st = getJobStatus(j, now);
    const [lbl, cls] = JOB_STATUS_META[st];
    const c = AVATAR_PALETTES[j.req.task_name.length % AVATAR_PALETTES.length];
    const prog =
      st === 'run' ? (now - j.startAbs) / (j.endAbs - j.startAbs) : 0;
    return (
      <div className="job" key={j.id}>
        <div className="top">
          <span className="av" style={{ background: c[0], color: c[1] }}>
            {initials(j.req.task_name)}
          </span>
          <div style={{ minWidth: 0 }}>
            <b>{j.req.task_name}</b>
            <div className="w">
              {fmtAbs(j.startAbs, now)} → {hh(j.endAbs)}
            </div>
          </div>
        </div>
        <div className="m">
          <div>
            {nf(j.res.total_energy_kwh)}
            <span>kWh</span>
          </div>
          <div className="g">
            −{nf(j.res.savings.carbon_saved_percent, 0)}%
            <span>CO₂</span>
          </div>
          <div>
            {brl(j.res.savings.cost_saved_brl)}
            <span>economia</span>
          </div>
        </div>
        {st === 'run' && (
          <div className="bar">
            <span style={{ width: `${Math.round(prog * 100)}%` }} />
          </div>
        )}
        <div className="ft">
          <span className={`chip ${cls}`}>{lbl}</span>
          <span className="chip ghost">
            {EXEC_LABELS[j.exec] || j.exec}
          </span>
          {j.source === 'exemplo' && (
            <span className="chip ghost">exemplo</span>
          )}
          {j.source === 'api' && <span className="chip menta">via API</span>}
        </div>
      </div>
    );
  };

  const renderKanbanCol = (
    key: JobStatus,
    title: string,
    color: string,
    list: ScheduledJob[]
  ) => (
    <div className="col" key={key}>
      <div className="colh">
        <span>
          <span className="sq" style={{ background: color }} />
          {title}
        </span>
        <span className="n">{list.length}</span>
      </div>
      <div className="jobs">
        {list.length ? (
          list.slice(0, key === 'done' ? 4 : 8).map(renderJobCard)
        ) : (
          <div className="empty">
            {key === 'wait' ? (
              <>
                Nenhuma tarefa aguardando.
                <br />
                Calcule e confirme uma ao lado.
              </>
            ) : key === 'run' ? (
              <>
                Nada rodando agora.
                <br />
                Avance o relógio.
              </>
            ) : (
              'Sem tarefas concluídas.'
            )}
          </div>
        )}
        {key === 'done' && list.length > 4 && (
          <button
            type="button"
            className="btn sm"
            style={{ marginTop: 10, alignSelf: 'flex-start' }}
            onClick={() => onNavigate('relatorios')}
          >
            Ver todas no relatório →
          </button>
        )}
      </div>
    </div>
  );

  // EXEMPLO DE RESULTADO
  const renderResultBlock = () => {
    if (resultErr) {
      return (
        <div className="res">
          <b className="mf" style={{ color: 'var(--carbono)' }}>
            Não foi possível calcular
          </b>
          <p style={{ marginTop: 6 }}>{resultErr}</p>
        </div>
      );
    }
    if (!result || !resultReq || resultAt === null) return null;

    const o = result.optimal_schedule;
    const im = result.immediate_schedule;
    const startAbs = resultAt + o.delay_hours;
    const sn = buildSnippets(resultReq, result, startAbs, apiUrl);

    // RETORNO DA JANELA ÓTIMA DE EXECUÇÃO
    return (
      <div className="res" id="res-panel">
        {/* Tag para notificar se desloca ou executa agora */}
        <span className="chip neon">
          {o.delay_hours ? `DESLOCAR ${o.delay_hours} H` : 'EXECUTAR AGORA'}
        </span>

        {/* Tag que mostra horário de início e fim da tarefa no dia respectivo */}
        <div className="k">
          {hh(o.start_hour)} → {hh(o.end_hour)} · {dayLbl(startAbs, now)}
        </div>

        {/* Texto explicando a recomendação  */}
        <p>{ptText(result.recommendation_summary)}</p>

        <div className="row">
          <div>
            <b>−{nf(result.savings.carbon_saved_percent, 1)}%</b>
            <span>CO₂ · {nf(kg(result.savings.carbon_saved_g), 2)} kg evitados</span>
          </div>
          <div>
            <b>{brl(result.savings.cost_saved_brl)}</b>
            <span>
              economia na fatura ({nf(result.savings.cost_saved_percent, 1)}%)
            </span>
          </div>
          <div>
            <b>
              {nf(im.avg_carbon_intensity_g_kwh, 0)} →{' '}
              {nf(o.avg_carbon_intensity_g_kwh, 0)}
            </b>
            <span>gCO₂/kWh médio</span>
          </div>
          <div>
            <b>Dentro do SLA</b>
            <span>
              termina em {o.delay_hours + resultReq.duration_hours} h de{' '}
              {resultReq.deadline_hours_from_now} h
            </span>
          </div>
        </div>

        <div className="acts">
          {/* Botões de confirmar na fila e descartar tarefa */}
          <button type="button" className="btn neon" onClick={onConfirmJob}>
            <EcoIcon name="play" />
            Confirmar na fila
          </button>

          <button type="button" className="btn" onClick={onResetResult}>
            Descartar
          </button>
        </div>

        <details>
          <summary>Hora a hora</summary>
          <div className="tw" style={{ marginTop: 8 }}>
            <table>
              <thead>
                <tr>
                  <th>Janela</th>
                  <th>Hora</th>
                  <th>Fonte</th>
                  <th className="num">gCO₂/kWh</th>
                  <th className="num">R$</th>
                </tr>
              </thead>
              <tbody>
                {(
                  [
                    ['Agora', im],
                    ['ECOOPS', o],
                  ] as const
                ).map(([label, win]) =>
                  win.hourly_breakdown.map((s, i) => (
                    <tr key={`${label}-${i}`}>
                      <td>{i ? '' : label}</td>
                      <td>{hh(s.hour)}</td>
                      <td>{ptSrc(s.primary_source)}</td>
                      <td className="num">{nf(s.carbon_intensity_g_kwh)}</td>
                      <td className="num">{nf(s.hourly_cost_brl, 2)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </details>

        <details>
          <summary>Como despachar para o executor</summary>
          <div
            style={{
              display: 'flex',
              gap: 6,
              marginTop: 8,
              flexWrap: 'wrap',
            }}
          >
            <button
              type="button"
              className={`btn sm ${snip === 'curl' ? 'neon' : ''}`}
              onClick={() => onSnipChange('curl')}
            >
              cURL · API
            </button>
            <button
              type="button"
              className={`btn sm ${snip !== 'curl' ? 'neon' : ''}`}
              onClick={() => onSnipChange('exec')}
            >
              {EXEC_LABELS[form.exec]}
            </button>
          </div>
          <pre>
            {snip === 'curl' ? (
              <>
                <span className="c"># 1) pergunte à ECOOPS quando rodar</span>
                {'\n'}
                {`curl -X POST ${sn.apiUrl}/api/schedule \\\n  -H "Content-Type: application/json" \\\n  -d '${sn.curlBody}'\n\n`}
                <span className="c">
                  {`# → start_hour = ${sn.startHour}, delay_hours = ${sn.delayHours}`}
                </span>
              </>
            ) : form.exec === 'celery' ? (
              <>
                <span className="c">
                  # a ECOOPS decide o horário; o Celery executa
                </span>
                {'\n'}
                {`from datetime import datetime\nfrom tasks import ${sn.fn}\n\n${sn.fn}.apply_async(eta=datetime.fromisoformat(`}
                <span className="s">{`"${sn.iso}"`}</span>
                {`))`}
              </>
            ) : form.exec === 'rq' ? (
              <>
                <span className="c">
                  # a ECOOPS decide o horário; o RQ executa
                </span>
                {'\n'}
                {`from datetime import datetime\nfrom redis import Redis\nfrom rq import Queue\nfrom jobs import ${sn.fn}\n\nQueue(connection=Redis()).enqueue_at(datetime.fromisoformat(`}
                <span className="s">{`"${sn.iso}"`}</span>
                {`), ${sn.fn})`}
              </>
            ) : form.exec === 'sidekiq' ? (
              <>
                <span className="c">
                  # a ECOOPS decide o horário; o Sidekiq executa
                </span>
                {'\n'}
                {`${sn.camelFn}Job.perform_at(Time.iso8601(`}
                <span className="s">{`"${sn.iso}"`}</span>
                {`))`}
              </>
            ) : form.exec === 'k8s' ? (
              <>
                <span className="c">
                  # operador Kubernetes no roadmap (Fase 3)
                </span>
                {'\n'}
                {`apiVersion: batch/v1\nkind: CronJob\nmetadata:\n  name: ${sn.fn.replace(
                  /_/g,
                  '-'
                )}\n  annotations:\n    ecoops.io/window: `}
                <span className="s">{`"${sn.iso}"`}</span>
                {`\nspec:\n  schedule: `}
                <span className="s">{`"0 ${sn.d.getHours()} ${sn.d.getDate()} ${
                  sn.d.getMonth() + 1
                } *"`}</span>
              </>
            ) : (
              <>
                <span className="c">
                  # sensor para Apache Airflow no roadmap (Fase 3)
                </span>
                {'\n'}
                {`from datetime import datetime\nfrom airflow.sensors.date_time import DateTimeSensor\n\nespera_janela = DateTimeSensor(\n    task_id=`}
                <span className="s">{`"espera_janela_limpa"`}</span>
                {`,\n    target_time=datetime.fromisoformat(`}
                <span className="s">{`"${sn.iso}"`}</span>
                {`),\n)`}
              </>
            )}
          </pre>
        </details>

        <details>
          <summary>Payload trocado com a API</summary>
          <pre>
            <span className="c"># POST /api/schedule</span>
            {'\n'}
            {JSON.stringify(resultReq, null, 2)}
            {'\n\n'}
            <span className="c"># resposta resumida</span>
            {'\n'}
            {JSON.stringify(
              {
                optimal_schedule: {
                  start_hour: o.start_hour,
                  end_hour: o.end_hour,
                  delay_hours: o.delay_hours,
                  total_carbon_g: o.total_carbon_g,
                },
                savings: result.savings,
              },
              null,
              2
            )}
          </pre>
        </details>
      </div>
    );
  };

  return (
    <div className="ws view-anim">
      <aside className="card pad panel">
        <div className="hd" style={{ marginBottom: 12 }}>
          <div>
            <h3>Agendar tarefa</h3>
          </div>
        </div>

        <div className="stage">
          <div className="box">
            <div className="lab">
              <span>Tarefa</span>
              <em className="req">obrigatório</em>
            </div>
            <label className="fld">
              <small>Nome</small>
              <input
                value={form.name}
                maxLength={80}
                onChange={(e) => onFormChange({ name: e.target.value })}
              />
            </label>
          </div>
        </div>

        <div className="stage">
          <div className="box">
            <div className="lab">
              <span>Janela</span>
            </div>
            <div className="two">
              <label className="fld">
                <small>Duração (1–24 h)</small>
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={form.dur}
                  onChange={(e) => onFormChange({ dur: e.target.value })}
                />
              </label>
              <label className="fld">
                <small>Prazo SLA (até 48 h)</small>
                <input
                  type="number"
                  min={1}
                  max={48}
                  value={form.dl}
                  onChange={(e) => onFormChange({ dl: e.target.value })}
                />
              </label>
            </div>
          </div>
        </div>

        <div className="stage last">
          <div className="box">
            <div className="lab">
              <span>Carga</span>
            </div>
            <div className="two">
              <label className="fld">
                <small>Potência (kW)</small>
                <input
                  type="number"
                  min={0}
                  step={0.5}
                  value={form.kw}
                  onChange={(e) => onFormChange({ kw: e.target.value })}
                />
              </label>
              <label className="fld">
                <small>Executor</small>
                <select
                  value={form.exec}
                  onChange={(e) =>
                    onFormChange({ exec: e.target.value as ExecutorId })
                  }
                >
                  {(Object.entries(EXEC_LABELS) as Array<[ExecutorId, string]>).map(
                    ([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    )
                  )}
                </select>
              </label>
            </div>
          </div>
        </div>

        {formError && <p className="err">{formError}</p>}

        <button
          type="button"
          className="btn neon wide"
          disabled={busy}
          onClick={onCalculate}
        >
          {busy ? (
            'Calculando…'
          ) : (
            <>
              <EcoIcon name="bolt" />
              Calcular janela limpa
            </>
          )}
        </button>

        <button
          type="button"
          className="btn wide"
          style={{ marginTop: 8 }}
          onClick={onExample17h}
        >
          Ver exemplo: treino de IA às 17h
        </button>

        {renderResultBlock()}
      </aside>

      <div>
        <div className="card">
          <div className="pad" style={{ paddingBottom: 0 }}>
            <div className="hd">
              <div>
                <h3>Janelas de energia limpa</h3>
              </div>
              <div className="filters">
                <div className="seg">
                  {(['NE', 'SE/CO', 'S', 'N'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      className={r === 'NE' ? 'on' : ''}
                      disabled={r !== 'NE'}
                      title={
                        r !== 'NE'
                          ? 'Expansão para os 4 subsistemas do SIN no roadmap'
                          : undefined
                      }
                    >
                      {r}
                    </button>
                  ))}
                </div>
                <span className="chip ghost">
                  {telSource === 'api'
                    ? '● telemetria da API'
                    : '○ telemetria local'}
                </span>
              </div>
            </div>
          </div>

          <div
            className="kpis"
            style={{
              borderTop: '1px solid var(--line)',
              borderBottom: '1px solid var(--line)',
            }}
          >
            <div className="kpi hero">
              <div className="l">
                <EcoIcon name="windows" />
                Próxima janela limpa
              </div>
              <div className="v">{nextTxt}</div>
              <p>
                {next
                  ? `${dayLbl(now + next.a, now)} · risco de corte até ${Math.round(
                      next.peak * 100
                    )}%`
                  : 'sem janela nas próximas 48 h'}
              </p>
            </div>
            <div className="kpi">
              <div className="l">
                <EcoIcon name="alert" />
                Risco máximo
              </div>
              <div className="v">{Math.round(mx.p * 100)}%</div>
              <p>
                {fmtAbs(mx.abs, now)} · {ptSrc(mx.src)}
              </p>
            </div>
            <div className="kpi">
              <div className="l">
                <EcoIcon name="leaf" />
                CO₂ evitado
              </div>
              <div className="v">
                {nf(kg(avoided), 1)}
                <small>kg</small>
              </div>
              <p>{all.length} tarefas vs. horário fixo</p>
            </div>
            <div className="kpi">
              <div className="l">
                <EcoIcon name="coin" />
                Economia na fatura
              </div>
              <div className="v">{brl(saved)}</div>
              <p>sempre dentro do SLA</p>
            </div>
          </div>

          <div className="pad">
            <FlowChart fc={fc} now={now} options={chartOpts} />
            <div className="legend">
              <span>
                <i style={{ background: '#31F79F' }} />
                Razão energética (sobra de energia)
              </span>
              <span>
                <i style={{ background: '#0F7A4F' }} />
                Confiabilidade elétrica
              </span>
              <span>
                <i style={{ background: '#06291D' }} />
                Indisponibilidade externa
              </span>
              <span>
                <i style={{ background: 'rgba(255,197,61,.45)' }} />
                Pico térmico
              </span>
              <span>
                <i
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid #06291D',
                  }}
                />
                % = risco de corte no pico da janela
              </span>
            </div>
          </div>
        </div>

        <div className="sp" />

        <div className="kanban">
          {renderKanbanCol('wait', 'Aguardando janela', '#C9FCE3', cols.wait)}
          {renderKanbanCol('run', 'Executando', '#31F79F', cols.run)}
          {renderKanbanCol('done', 'Concluídas', '#06291D', cols.done)}
        </div>
      </div>

      {/* Subtle brand symbol mark retained for visual continuity */}
      <BrandSymbol className="hidden" />
    </div>
  );
};
