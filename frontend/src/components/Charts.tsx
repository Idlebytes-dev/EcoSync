import React, { useState } from 'react';
import {
  brl,
  dayLbl,
  extractPeaks,
  extractWindows,
  fmtAbs,
  hh,
  mod24,
  nf,
  ptSrc,
} from '../lib/ecoopsEngine';
import { FlowChartOptions, ForecastPoint } from '../types/ecoops';

const MONO = 'Montserrat, system-ui, sans-serif';

function smoothPath(pts: Array<[number, number]>): string {
  if (pts.length < 2) return '';
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1: [number, number] = [
      p1[0] + (p2[0] - p0[0]) / 6,
      p1[1] + (p2[1] - p0[1]) / 6,
    ];
    const c2: [number, number] = [
      p2[0] - (p3[0] - p1[0]) / 6,
      p2[1] - (p3[1] - p1[1]) / 6,
    ];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(
      1
    )},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

interface XLabelItem {
  i: number;
  xPos: number;
  label: string;
  isDay: boolean;
}

function getXLabels(
  n: number,
  absStart: number,
  now: number,
  x: (i: number) => number,
  step: number
): XLabelItem[] {
  const items: XLabelItem[] = [];
  for (let i = 0; i <= n; i++) {
    const abs = absStart + i;
    const h = mod24(abs);
    if (i % step === 0 || h === 0) {
      const isDay = h === 0 && i > 0 && i < n;
      const dist = Math.min(h, 24 - h);
      const mid = h < 12 ? i - h : i + 24 - h;
      if (!isDay && dist > 0 && dist < step / 1.5 && mid > 0 && mid < n) {
        continue;
      }
      items.push({
        i,
        xPos: x(i),
        label: isDay ? dayLbl(abs, now) : hh(h),
        isDay,
      });
    }
  }
  return items;
}

export const FlowChart: React.FC<{
  fc: ForecastPoint[];
  now: number;
  options?: FlowChartOptions;
}> = ({ fc, now, options = {} }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const W = 860;
  const H = options.h || 330;
  const pl = 46;
  const pr = 14;
  const pt = 26;
  const pb = 32;
  const iw = W - pl - pr;
  const ih = H - pt - pb;
  const n = fc.length;

  const yMax = Math.max(
    3500,
    Math.ceil(Math.max(...fc.map((f) => f.mw)) / 500) * 500
  );
  const x = (i: number) => pl + (i * iw) / n;
  const y = (v: number) => pt + ih - (v / yMax) * ih;

  const yTicks: number[] = [];
  for (let v = 0; v <= yMax; v += 1000) yTicks.push(v);

  const peakPeriods = extractPeaks(fc);
  const winList = extractWindows(fc);
  const xLabelItems = getXLabels(n, fc[0]?.abs ?? now, now, x, 6);

  // Stacked area layers: externa (base), confiabilidade, energética (topo)
  const layerSpec: Array<[keyof Pick<ForecastPoint, 'ext' | 'cnf' | 'ene'>, string, number]> = [
    ['ext', '#06291D', 0.9],
    ['cnf', '#0F7A4F', 0.85],
    ['ene', '#31F79F', 0.95],
  ];
  let acc = fc.map(() => 0);
  const layerPaths = layerSpec.map(([k, c, op]) => {
    const lower = acc.slice();
    acc = acc.map((v, i) => v + fc[i][k]);
    const top = acc.map((v, i): [number, number] => [x(i + 0.5), y(v)]);
    const bot = lower
      .map((v, i): [number, number] => [x(i + 0.5), y(v)])
      .reverse();
    const d = `${smoothPath(top)} L${bot
      .map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`)
      .join(' L')} Z`;
    return { k, c, op, d };
  });

  const lanes = options.jobs || [];
  const ly = pt + 22;

  let arrowPath: string | null = null;
  if (options.arrow) {
    const [fa, fb] = options.arrow.from;
    const [ta, tb] = options.arrow.to;
    if (ta !== fa && ta < n) {
      const x1 = x((fa + Math.min(fb, n)) / 2);
      const x2 = x((ta + Math.min(tb, n)) / 2);
      const yy = ly + 28;
      arrowPath = `M${x1},${yy + 22} C${x1},${yy + 60} ${x2},${
        yy + 60
      } ${x2},${ly + 24}`;
    }
  }

  const hovered = hoverIdx !== null ? fc[hoverIdx] : null;

  return (
    <div className="chartwrap" onMouseLeave={() => setHoverIdx(null)}>
      {hovered && (
        <div
          style={{
            position: 'absolute',
            top: 4,
            right: 14,
            background: '#06291D',
            color: '#FFFFFF',
            padding: '5px 10px',
            borderRadius: 8,
            fontSize: 12,
            fontFamily: MONO,
            pointerEvents: 'none',
            zIndex: 5,
            display: 'flex',
            gap: 10,
            alignItems: 'center',
          }}
        >
          <strong style={{ color: '#31F79F' }}>{fmtAbs(hovered.abs, now)}</strong>
          <span>risco {Math.round(hovered.p * 100)}%</span>
          <span>{nf(hovered.mw)} MWmed</span>
          <span>{hovered.ci} gCO₂/kWh</span>
          <span>{ptSrc(hovered.src)}</span>
          <span>{brl(hovered.tar)}/kWh</span>
        </div>
      )}
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Excedente renovável previsto nas próximas 48 horas, por causa de corte"
      >
        <defs>
          <marker
            id="ecoops-ar"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M0 0L10 5L0 10z" fill="#06291D" />
          </marker>
        </defs>

        {yTicks.map((v) => (
          <g key={v}>
            <line
              x1={pl}
              x2={W - pr}
              y1={y(v)}
              y2={y(v)}
              stroke="#E3F6EC"
            />
            <text
              x={pl - 8}
              y={y(v) + 4}
              textAnchor="end"
              fontSize="11"
              fill="#5E7A6D"
              fontFamily={MONO}
            >
              {nf(v)}
            </text>
          </g>
        ))}

        <text
          x={pl}
          y={pt - 10}
          fontSize="11"
          fill="#5E7A6D"
          fontFamily={MONO}
          fontWeight="600"
        >
          MWmed com risco de corte · Nordeste
        </text>

        {peakPeriods.map((p, idx) => {
          const w = x(p.b) - x(p.a);
          return (
            <g key={idx}>
              <rect
                x={x(p.a)}
                y={pt}
                width={w}
                height={ih}
                fill="#FFC53D"
                fillOpacity=".16"
              />
              {w > 50 && (
                <text
                  x={(x(p.a) + x(p.b)) / 2}
                  y={pt + 14}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="700"
                  fill="#8A5A00"
                  fontFamily={MONO}
                >
                  pico térmico
                </text>
              )}
            </g>
          );
        })}

        {layerPaths.map((lp) => (
          <path key={lp.k} d={lp.d} fill={lp.c} fillOpacity={lp.op} />
        ))}

        <line
          x1={pl}
          x2={W - pr}
          y1={y(0)}
          y2={y(0)}
          stroke="#06291D"
          strokeOpacity=".35"
        />

        {winList.map((w, idx) => {
          const cx = x(w.peakT + 0.5);
          const cy = y(fc[w.peakT].mw);
          return (
            <g key={idx}>
              <line
                x1={cx}
                x2={cx}
                y1={cy}
                y2={y(0)}
                stroke="#FFFFFF"
                strokeWidth="1.5"
                strokeOpacity=".9"
              />
              <rect
                x={cx - 27}
                y={cy - 30}
                width="54"
                height="22"
                rx="11"
                fill="#FFFFFF"
                stroke="#06291D"
                strokeOpacity=".2"
              />
              <text
                x={cx}
                y={cy - 15}
                textAnchor="middle"
                fontSize="11.5"
                fontWeight="700"
                fill="#06291D"
                fontFamily={MONO}
              >
                {Math.round(w.peak * 100)}%
              </text>
            </g>
          );
        })}

        {xLabelItems.map((xl) => (
          <g key={xl.i}>
            <text
              x={xl.xPos}
              y={H - 10}
              textAnchor="middle"
              fontSize="11"
              fill={xl.isDay ? '#06291D' : '#5E7A6D'}
              fontWeight={xl.isDay ? 700 : 500}
              fontFamily={MONO}
            >
              {xl.label}
            </text>
            {xl.isDay && (
              <line
                x1={xl.xPos}
                x2={xl.xPos}
                y1="22"
                y2={H - 30}
                stroke="#06291D"
                strokeOpacity=".12"
              />
            )}
          </g>
        ))}

        <line
          x1={x(0)}
          x2={x(0)}
          y1={pt - 4}
          y2={y(0)}
          stroke="#06291D"
          strokeWidth="1.5"
        />
        <circle cx={x(0)} cy={pt - 4} r="3.5" fill="#06291D" />

        {lanes.map((j, idx) => {
          const a = Math.max(0, j.a);
          const b = Math.min(n, j.b);
          if (b <= a) return null;
          const w = x(b) - x(a);
          const yy = ly + (j.lane || 0) * 28;
          const lbl =
            j.label.length * 6.6 + 12 < w ? j.label : w > 34 ? 'job' : '';
          return (
            <g key={idx}>
              {j.ghost ? (
                <rect
                  x={x(a) + 1}
                  y={yy}
                  width={Math.max(2, w - 2)}
                  height="22"
                  rx="7"
                  fill="#FFFFFF"
                  fillOpacity=".85"
                  stroke="#06291D"
                  strokeDasharray="4 3"
                />
              ) : (
                <rect
                  x={x(a) + 1}
                  y={yy}
                  width={Math.max(2, w - 2)}
                  height="22"
                  rx="7"
                  fill={j.fill || '#06291D'}
                  stroke="#06291D"
                  strokeWidth="1.2"
                />
              )}
              {lbl && (
                <text
                  x={x(a) + w / 2}
                  y={yy + 15}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill={j.ghost ? '#06291D' : j.text || '#31F79F'}
                  fontFamily={MONO}
                >
                  {lbl}
                </text>
              )}
            </g>
          );
        })}

        {arrowPath && (
          <path
            d={arrowPath}
            fill="none"
            stroke="#06291D"
            strokeWidth="1.8"
            markerEnd="url(#ecoops-ar)"
          />
        )}

        {options.sla != null && options.sla <= n && (
          <g>
            <line
              x1={x(options.sla)}
              x2={x(options.sla)}
              y1={pt}
              y2={y(0)}
              stroke="#06291D"
              strokeDasharray="3 4"
              strokeWidth="1.6"
            />
            <text
              x={x(options.sla) + (options.sla > n - 4 ? -6 : 6)}
              y={y(0) - 8}
              textAnchor={options.sla > n - 4 ? 'end' : 'start'}
              fontSize="11"
              fontWeight="700"
              fill="#06291D"
              fontFamily={MONO}
            >
              limite do SLA
            </text>
          </g>
        )}

        {hoverIdx !== null && (
          <line
            x1={x(hoverIdx + 0.5)}
            x2={x(hoverIdx + 0.5)}
            y1={pt}
            y2={y(0)}
            stroke="#06291D"
            strokeOpacity=".35"
            strokeDasharray="2 2"
          />
        )}

        {fc.map((f, i) => (
          <rect
            key={f.t}
            x={x(i)}
            y={pt}
            width={iw / n}
            height={ih}
            fill="transparent"
            onMouseEnter={() => setHoverIdx(i)}
          >
            <title>{`${fmtAbs(f.abs, now)} · risco de corte ${Math.round(
              f.p * 100
            )}% · ${nf(f.mw)} MWmed · ${f.ci} gCO₂/kWh · ${ptSrc(
              f.src
            )} · ${brl(f.tar)}/kWh`}</title>
          </rect>
        ))}
      </svg>
    </div>
  );
};

export const StackChart: React.FC<{
  fc: ForecastPoint[];
  now: number;
}> = ({ fc, now }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const W = 860;
  const H = 280;
  const pl = 46;
  const pr = 14;
  const pt = 26;
  const pb = 32;
  const iw = W - pl - pr;
  const ih = H - pt - pb;
  const n = fc.length;

  const yMax = Math.max(
    4000,
    Math.ceil(Math.max(...fc.map((f) => f.mw)) / 1000) * 1000
  );
  const x = (i: number) => pl + (i * iw) / n;
  const y = (v: number) => pt + ih - (v / yMax) * ih;
  const bw = iw / n - 2.5;

  const yTicks: number[] = [];
  for (let v = 0; v <= yMax; v += 1000) yTicks.push(v);

  const xLabelItems = getXLabels(n, fc[0]?.abs ?? now, now, x, 6);
  const probLine = smoothPath(
    fc.map((f, i): [number, number] => [x(i + 0.5), pt + ih - f.p * ih])
  );

  const hovered = hoverIdx !== null ? fc[hoverIdx] : null;

  return (
    <div className="chartwrap" onMouseLeave={() => setHoverIdx(null)}>
      {hovered && (
        <div
          style={{
            position: 'absolute',
            top: 4,
            left: '50%',
            transform: 'translateX(-50%)',
            background: '#06291D',
            color: '#FFFFFF',
            padding: '5px 10px',
            borderRadius: 8,
            fontSize: 12,
            fontFamily: MONO,
            pointerEvents: 'none',
            zIndex: 5,
            display: 'flex',
            gap: 10,
            alignItems: 'center',
            whiteSpace: 'nowrap',
          }}
        >
          <strong style={{ color: '#31F79F' }}>{fmtAbs(hovered.abs, now)}</strong>
          <span>risco {Math.round(hovered.p * 100)}%</span>
          <span>{nf(hovered.mw)} MWmed</span>
          <span>Energética {nf(hovered.ene)}</span>
          <span>Confiab. {nf(hovered.cnf)}</span>
        </div>
      )}
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Curtailment previsto por causa nas próximas 48 horas"
      >
        {yTicks.map((v) => (
          <g key={v}>
            <line
              x1={pl}
              x2={W - pr}
              y1={y(v)}
              y2={y(v)}
              stroke="#E3F6EC"
            />
            <text
              x={pl - 8}
              y={y(v) + 4}
              textAnchor="end"
              fontSize="11"
              fill="#5E7A6D"
              fontFamily={MONO}
            >
              {nf(v)}
            </text>
          </g>
        ))}

        <text
          x={pl}
          y={pt - 10}
          fontSize="11"
          fill="#5E7A6D"
          fontFamily={MONO}
          fontWeight="600"
        >
          MWmed com risco de corte
        </text>

        {fc.map((f, i) => {
          let yy = y(0);
          const segs: Array<[keyof Pick<ForecastPoint, 'ene' | 'cnf' | 'ext'>, string]> = [
            ['ene', '#31F79F'],
            ['cnf', '#0F7A4F'],
            ['ext', '#06291D'],
          ];
          return (
            <g key={f.t}>
              {segs.map(([k, c]) => {
                const hg = (f[k] / yMax) * ih;
                if (hg <= 0) return null;
                yy -= hg;
                return (
                  <rect
                    key={k}
                    x={x(i) + 1.2}
                    y={yy}
                    width={bw}
                    height={hg}
                    fill={c}
                    opacity={hoverIdx === i ? 0.85 : 1}
                  />
                );
              })}
            </g>
          );
        })}

        <path
          d={probLine}
          fill="none"
          stroke="#8A5A00"
          strokeWidth="1.8"
          strokeDasharray="5 4"
        />

        <text
          x={W - pr}
          y={pt - 10}
          textAnchor="end"
          fontSize="11"
          fontWeight="600"
          fill="#8A5A00"
          fontFamily={MONO}
        >
          - - probabilidade de corte (0–100%)
        </text>

        <line
          x1={pl}
          x2={W - pr}
          y1={y(0)}
          y2={y(0)}
          stroke="#06291D"
          strokeOpacity=".35"
        />

        {xLabelItems.map((xl) => (
          <g key={xl.i}>
            <text
              x={xl.xPos}
              y={H - 10}
              textAnchor="middle"
              fontSize="11"
              fill={xl.isDay ? '#06291D' : '#5E7A6D'}
              fontWeight={xl.isDay ? 700 : 500}
              fontFamily={MONO}
            >
              {xl.label}
            </text>
            {xl.isDay && (
              <line
                x1={xl.xPos}
                x2={xl.xPos}
                y1="22"
                y2={H - 30}
                stroke="#06291D"
                strokeOpacity=".12"
              />
            )}
          </g>
        ))}

        {fc.map((f, i) => (
          <rect
            key={f.t}
            x={x(i)}
            y={pt}
            width={iw / n}
            height={ih}
            fill="transparent"
            onMouseEnter={() => setHoverIdx(i)}
          >
            <title>{`${fmtAbs(f.abs, now)} · risco ${Math.round(
              f.p * 100
            )}% · ${nf(f.mw)} MWmed\nRazão energética ${nf(
              f.ene
            )} · Confiabilidade ${nf(f.cnf)} · Externa ${nf(f.ext)}`}</title>
          </rect>
        ))}
      </svg>
    </div>
  );
};
