import React from 'react';
import { fmtAbs, hh, nf, ptSrc } from '../lib/ecoopsEngine';
import { CurtailmentWindow, ForecastPoint } from '../types/ecoops';
import { StackChart } from './Charts';
import { EcoIcon } from './Icons';

interface PrevisaoViewProps {
  now: number;
  fc: ForecastPoint[];
  windows: CurtailmentWindow[];
  onScheduleWindow: (a: number, b: number) => void;
}

export const PrevisaoView: React.FC<PrevisaoViewProps> = ({
  now,
  fc,
  windows,
  onScheduleWindow,
}) => {
  const tot = { ene: 0, cnf: 0, ext: 0 };
  fc.forEach((f) => {
    tot.ene += f.ene;
    tot.cnf += f.cnf;
    tot.ext += f.ext;
  });
  const T = tot.ene + tot.cnf + tot.ext || 1;
  const mx = fc.reduce((a, f) => (f.p > a.p ? f : a), fc[0]);

  const causes: Array<
    ['ene' | 'cnf' | 'ext', string, string, string, string]
  > = [
    [
      'ene',
      '#31F79F',
      'Razão energética',
      'A geração renovável passa da demanda somada à capacidade de exportação. A energia sobra e é cortada.',
      'A ECOOPS ataca direto: leva a carga flexível até o excedente.',
    ],
    [
      'cnf',
      '#0F7A4F',
      'Confiabilidade elétrica',
      'Limites de transmissão e de estabilidade da rede impedem o escoamento da energia.',
      'Ajuda quando a carga está do lado que exporta, como data centers no Nordeste.',
    ],
    [
      'ext',
      '#06291D',
      'Indisponibilidade externa',
      'Equipamentos fora da usina indisponíveis, como linhas em manutenção.',
      'Previsível pelos cronogramas de intervenção: entra no roadmap.',
    ],
  ];

  return (
    <div className="view-anim">
      <div className="card">
        <div
          className="kpis"
          style={{
            borderTop: '1px solid var(--line)',
            borderBottom: '1px solid var(--line)',
          }}
        >
          <div className="kpi hero">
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
              <EcoIcon name="windows" />
              Janelas previstas
            </div>
            <div className="v">{windows.length}</div>
            <p>
              {nf(windows.reduce((s, w) => s + (w.b - w.a), 0))} horas com risco
              ≥ 50%
            </p>
          </div>
          <div className="kpi">
            <div className="l">
              <EcoIcon name="bolt" />
              Excedente estimado
            </div>
            <div className="v">
              {nf(fc.reduce((s, f) => s + f.mw, 0) / 1000, 1)}
              <small>GWh</small>
            </div>
            <p>com risco de corte em 48 h</p>
          </div>
          <div className="kpi">
            <div className="l">
              <EcoIcon name="grid" />
              Causa predominante
            </div>
            <div className="v" style={{ fontSize: 22, marginTop: 14 }}>
              Razão energética
            </div>
            <p>{nf((tot.ene / T) * 100, 0)}% do volume previsto</p>
          </div>
        </div>
      </div>

      <div className="sp" />

      <div className="card pad">
        <div className="hd">
          <div>
            <h3>Curtailment previsto por causa · 48 h</h3>
            <div className="sub">
              Barras empilhadas por hora; linha tracejada = probabilidade de
              corte
            </div>
          </div>
          <div className="seg">
            {(['Nordeste', 'SE/CO', 'Sul', 'Norte'] as const).map((r, i) => (
              <button
                key={r}
                type="button"
                className={i === 0 ? 'on' : ''}
                disabled={i !== 0}
                title={
                  i !== 0
                    ? 'Expansão para os 4 subsistemas do SIN no roadmap'
                    : undefined
                }
              >
                {r}
              </button>
            ))}
          </div>
        </div>
        <StackChart fc={fc} now={now} />
        <div className="legend">
          <span>
            <i style={{ background: '#31F79F' }} />
            Razão energética
          </span>
          <span>
            <i style={{ background: '#0F7A4F' }} />
            Confiabilidade elétrica
          </span>
          <span>
            <i style={{ background: '#06291D' }} />
            Indisponibilidade externa
          </span>
        </div>
      </div>

      <div className="sp" />

      <div className="callout">
        <div className="big">62,3%</div>
        <div>
          <p>
            dos cortes no 1º quadrimestre de 2026 foram por{' '}
            <b>razão energética</b>, a causa que mais cresce e a única sem
            ressarcimento às usinas. Linha nova de transmissão não resolve sobra
            de energia; demanda flexível resolve.
          </p>
          <small>Fonte: ONS, via Amatiri Energia (set/2026)</small>
        </div>
      </div>

      <div className="sp" />

      <div className="causes">
        {causes.map((c, i) => (
          <div className="card pad cause" key={c[0]}>
            <div className="rk">{i + 1}º motivo de corte (ONS)</div>
            <div className="t">
              <h3>
                <span className="sw" style={{ background: c[1] }} />
                {c[2]}
              </h3>
              <span className="pct">{nf((tot[c[0]] / T) * 100, 0)}%</span>
            </div>
            <p>{c[3]}</p>
            <p className="act">{c[4]}</p>
          </div>
        ))}
      </div>

      <div className="sp" />

      <div className="card pad">
        <div className="hd">
          <div>
            <h3>Janelas de curtailment = janelas de agendamento</h3>
            <div className="sub">
              Cada janela é energia que seria jogada fora e pode rodar carga
              flexível
            </div>
          </div>
        </div>
        <div className="tw">
          <table>
            <thead>
              <tr>
                <th>Janela</th>
                <th>Duração</th>
                <th className="num">Risco máx.</th>
                <th className="num">Excedente</th>
                <th>Fonte</th>
                <th>Causa principal</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {windows.length ? (
                windows.map((w, idx) => (
                  <tr key={idx}>
                    <td>
                      <b>
                        {fmtAbs(now + w.a, now)} → {hh(now + w.b)}
                      </b>
                    </td>
                    <td>{w.b - w.a} h</td>
                    <td className="num">{Math.round(w.peak * 100)}%</td>
                    <td className="num">{nf(w.mwh)} MWh</td>
                    <td>{Object.keys(w.src).join(', ')}</td>
                    <td>
                      Energética ({nf((w.ene / (w.ene + w.cnf + w.ext)) * 100, 0)}
                      %)
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn sm dark"
                        onClick={() => onScheduleWindow(w.a, w.b)}
                      >
                        Agendar nesta janela →
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7}>Nenhuma janela prevista.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="note">
          <b>Modelo demonstrativo.</b> O protótipo expõe hoje a telemetria
          horária (<span className="code">/api/grid-telemetry</span>). A
          probabilidade de corte e a divisão por causa são estimadas no
          navegador a partir dela, com incerteza maior no segundo dia, e os
          volumes em MW são ilustrativos. Na Fase 2 do roadmap, a previsão passa
          a vir do backend, com dados abertos do ONS e da CCEE.
        </p>
      </div>
    </div>
  );
};
