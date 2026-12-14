import React from 'react';
import {
  CAT_COLOR,
  CLEAN_CI,
  JOB_STATUS_META,
  brl,
  computeReportData,
  fmtAbs,
  getJobStatus,
  hh,
  kg,
  nf,
  ptSrc,
} from '../lib/ecoopsEngine';
import { ScheduledJob, TelemetryPoint } from '../types/ecoops';

interface RelatoriosViewProps {
  now: number;
  jobs: ScheduledJob[];
  tel: TelemetryPoint[];
  includeExamples: boolean;
  onToggleExamples: () => void;
  onExportCSV: () => void;
  onPrint: () => void;
}

export const RelatoriosView: React.FC<RelatoriosViewProps> = ({
  now,
  jobs,
  tel,
  includeExamples,
  onToggleExamples,
  onExportCSV,
  onPrint,
}) => {
  const D = computeReportData(jobs, includeExamples, tel);
  const al = D.kwh ? (D.clean / D.kwh) * 100 : 0;
  const alB = D.kwh ? (D.cleanB / D.kwh) * 100 : 0;
  const mxEm = Math.max(
    1,
    ...D.js.map((j) => j.res.immediate_schedule.total_carbon_g)
  );
  const mixT = Object.values(D.mix).reduce((a, b) => a + b, 0) || 1;

  return (
    <div className="view-anim">
      <div className="filters noprint" style={{ marginBottom: 16 }}>
        <button
          type="button"
          className={`btn ${includeExamples ? 'dark' : ''}`}
          onClick={onToggleExamples}
        >
          {includeExamples ? '✓ ' : ''}Incluir histórico de exemplo
        </button>
        <button type="button" className="btn" onClick={onExportCSV}>
          Exportar CSV
        </button>
        <button type="button" className="btn" onClick={onPrint}>
          Imprimir / salvar PDF
        </button>
      </div>

      <div className="g4">
        <div className="card mcard dark">
          <span className="chip neon">ALINHAMENTO RENOVÁVEL</span>
          <div className="v">{nf(al, 0)}%</div>
          <div className="gauge">
            <span style={{ width: `${al}%` }} />
          </div>
          <p>
            da energia consumida em horas limpas (≤ {CLEAN_CI} gCO₂/kWh). Sem a
            ECOOPS: {nf(alB, 0)}%
          </p>
        </div>
        <div className="card mcard">
          <span className="chip">EMISSÕES · ESCOPO 2</span>
          <div className="v">
            {nf(kg(D.em), 1)}
            <small>kgCO₂e</small>
          </div>
          <p>método location-based · {nf(D.kwh)} kWh consumidos</p>
        </div>
        <div className="card mcard">
          <span className="chip menta">CO₂ EVITADO</span>
          <div className="v">
            {nf(kg(D.base - D.em), 1)}
            <small>kg</small>
          </div>
          <p>
            {D.base ? nf(((D.base - D.em) / D.base) * 100, 1) : 0}% abaixo da
            execução imediata
          </p>
        </div>
        <div className="card mcard">
          <span className="chip solar">ENERGIA DE EXCEDENTE</span>
          <div className="v">
            {nf(D.surplus)}
            <small>kWh</small>
          </div>
          <p>consumidos em janelas de curtailment · {D.greenH} horas limpas</p>
        </div>
      </div>

      <div className="sp" />

      <div className="g21">
        <div className="card pad">
          <div className="hd">
            <div>
              <h3>Emissões por tarefa</h3>
              <div className="sub">
                Execução imediata vs. janela escolhida pela ECOOPS (gCO₂e)
              </div>
            </div>
          </div>
          <div className="hb">
            {D.js.length ? (
              D.js.map((j) => (
                <React.Fragment key={j.id}>
                  <div className="n" title={j.req.task_name}>
                    {j.req.task_name}
                  </div>
                  <div className="tr">
                    <div
                      className="b"
                      style={{
                        width: `${
                          (j.res.immediate_schedule.total_carbon_g / mxEm) * 100
                        }%`,
                        background: '#FFC53D',
                      }}
                      title={`Imediato: ${nf(
                        j.res.immediate_schedule.total_carbon_g
                      )} g`}
                    />
                    <div
                      className="b"
                      style={{
                        width: `${Math.max(
                          0.5,
                          (j.res.optimal_schedule.total_carbon_g / mxEm) * 100
                        )}%`,
                        background: '#0F7A4F',
                      }}
                      title={`ECOOPS: ${nf(
                        j.res.optimal_schedule.total_carbon_g
                      )} g`}
                    />
                  </div>
                </React.Fragment>
              ))
            ) : (
              <div className="empty" style={{ gridColumn: '1/-1' }}>
                Sem tarefas no período.
              </div>
            )}
          </div>
          <div className="legend">
            <span>
              <i style={{ background: '#FFC53D' }} />
              Executar agora
            </span>
            <span>
              <i style={{ background: '#0F7A4F' }} />
              Janela ECOOPS
            </span>
          </div>
        </div>

        <div className="card pad">
          <h3 className="mf" style={{ fontSize: 16 }}>
            Origem da energia
          </h3>
          <div className="sub" style={{ fontSize: 13, color: 'var(--mute)' }}>
            kWh das tarefas por fonte predominante na hora
          </div>
          <div className="mix">
            {Object.entries(D.mix).map(([k, v]) => (
              <span
                key={k}
                style={{
                  width: `${(v / mixT) * 100}%`,
                  background: CAT_COLOR[k],
                }}
                title={`${k}: ${nf(v)} kWh`}
              />
            ))}
          </div>
          {Object.entries(D.mix).map(([k, v]) => (
            <div className="li" key={k}>
              <span>
                <span className="sw" style={{ background: CAT_COLOR[k] }} />
                {k}
              </span>
              <b>{nf((v / mixT) * 100, 0)}%</b>
            </div>
          ))}
          <div className="li" style={{ marginTop: 12, border: 0 }}>
            <span>Fatura sem a ECOOPS</span>
            <b>{brl(D.costB)}</b>
          </div>
          <div className="li" style={{ border: 0 }}>
            <span>Fatura com a ECOOPS</span>
            <b style={{ color: 'var(--musgo)' }}>{brl(D.cost)}</b>
          </div>
        </div>
      </div>

      <div className="sp" />

      <div className="card pad">
        <div className="hd">
          <div>
            <h3>Registro de execuções</h3>
            <div className="sub">Base para auditoria GHG Protocol · Escopo 2</div>
          </div>
        </div>
        <div className="tw">
          <table>
            <thead>
              <tr>
                <th>Tarefa</th>
                <th>Janela</th>
                <th>Status</th>
                <th className="num">kWh</th>
                <th className="num">kgCO₂e</th>
                <th className="num">Evitado</th>
                <th className="num">R$</th>
                <th>Fonte</th>
                <th>Origem</th>
              </tr>
            </thead>
            <tbody>
              {D.js.length ? (
                D.js.map((j) => {
                  const [l, c] = JOB_STATUS_META[getJobStatus(j, now)];
                  return (
                    <tr key={j.id}>
                      <td>
                        <b>{j.req.task_name}</b>
                      </td>
                      <td>
                        {fmtAbs(j.startAbs, now)} → {hh(j.endAbs)}
                      </td>
                      <td>
                        <span className={`chip ${c}`}>{l}</span>
                      </td>
                      <td className="num">{nf(j.res.total_energy_kwh)}</td>
                      <td className="num">
                        {nf(kg(j.res.optimal_schedule.total_carbon_g), 2)}
                      </td>
                      <td className="num">
                        −{nf(j.res.savings.carbon_saved_percent, 0)}%
                      </td>
                      <td className="num">
                        {nf(j.res.optimal_schedule.total_cost_brl, 2)}
                      </td>
                      <td>
                        {[
                          ...new Set(
                            j.res.optimal_schedule.hourly_breakdown.map((s) =>
                              ptSrc(s.primary_source)
                            )
                          ),
                        ]
                          .slice(0, 2)
                          .join(', ')}
                      </td>
                      <td>
                        <span
                          className={`chip ${
                            j.source === 'api' ? 'neon' : 'ghost'
                          }`}
                        >
                          {j.source}
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={9}>Sem registros.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="note">
          <b>Prévia.</b> Emissões = potência × intensidade de carbono horária da
          telemetria (location-based). Relatórios auditáveis GHG Protocol Escopo
          2 estão na Fase 4 do roadmap. Linhas com origem <i>exemplo</i> são
          dados fictícios da demonstração.
        </p>
      </div>
    </div>
  );
};
