import React, { useState } from 'react';

// Fixed drawing sizes; the SVGs scale to their container.
const W = 900;
const H = 540;
const L = 34;
const B = 26;
const grid = 'var(--line)';
const tick = { fontSize: 12.5, fontFamily: '"Azeret Mono Variable", monospace', fill: 'var(--muted)' };

export interface Day {
  date: string;
  shop: number;
  independent: number;
}

const shortDay = (iso: string) => new Date(`${iso}T00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const niceMax = (v: number) => Math.max(2, Math.ceil(v / 2) * 2);

const Frame: React.FC<{ days: Day[]; max: number; children: React.ReactNode; label: string }> = ({ days, max, children, label }) => {
  const every = Math.max(1, Math.ceil(days.length / 8));
  const step = Math.max(1, Math.ceil(max / 4));
  const lines = Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="w-full">
      {lines.map((v) => (
        <g key={v}>
          <line x1={L} x2={W - 6} y1={yOf(v, max)} y2={yOf(v, max)} stroke={grid} />
          <text x={L - 8} y={yOf(v, max) + 4} textAnchor="end" {...tick}>{v}</text>
        </g>
      ))}
      {days.map((d, i) => i % every === 0 && <text key={d.date} x={xOf(i, days.length)} y={H - 6} textAnchor="middle" {...tick}>{shortDay(d.date)}</text>)}
      {children}
    </svg>
  );
};
const yOf = (v: number, max: number) => H - B - (v / max) * (H - B - 10);
const xOf = (i: number, n: number) => L + 14 + (i * (W - L - 40)) / Math.max(1, n - 1);

/** The main chart. Pointing at a day reads it out in the heading, so nothing covers the bars. */
export const StackedBars: React.FC<{ days: Day[] }> = ({ days }) => {
  const [on, setOn] = useState(-1);
  const max = niceMax(Math.max(0, ...days.map((d) => d.shop + d.independent)));
  const slot = (W - L - 40) / Math.max(1, days.length - 1);
  const w = Math.min(26, slot * 0.68);
  const day = days[on];
  const shop = day ? day.shop : days.reduce((t, d) => t + d.shop, 0);
  const independent = day ? day.independent : days.reduce((t, d) => t + d.independent, 0);
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div><h3 className="font-medium">Survey activity</h3><p className="muted text-sm">{day ? shortDay(day.date) : 'Recorded per day'}</p></div>
        <dl className="flex gap-7">
          {([['Shop', shop, 'var(--primary)'], ['Independent', independent, 'var(--bar-quiet)']] as const).map(([k, v, c]) => (
            <div key={k}><dd className="text-[1.9rem] leading-none">{v}</dd><dt className="muted mt-1 flex items-center gap-1.5 text-sm"><span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: c }} />{k}</dt></div>
          ))}
        </dl>
      </div>
      <Frame days={days} max={max} label="Shop and independent surveys per day">
        {days.map((d, i) => {
          const x = xOf(i, days.length) - w / 2;
          const shopY = yOf(d.shop, max);
          const topY = yOf(d.shop + d.independent, max);
          return (
            <g key={d.date} onPointerEnter={() => setOn(i)} onPointerLeave={() => setOn(-1)}>
              <title>{`${d.date}: shop ${d.shop}, independent ${d.independent}`}</title>
              <rect x={x + w / 2 - slot / 2} y={4} width={slot} height={yOf(0, max) - 4} rx="6" fill={i === on ? 'var(--tint)' : 'transparent'} />
              {d.shop > 0 && <rect x={x} y={shopY} width={w} height={yOf(0, max) - shopY} rx="4" fill="var(--primary)" />}
              {d.independent > 0 && <rect x={x} y={topY} width={w} height={Math.max(2, shopY - topY - (d.shop ? 2 : 0))} rx="4" fill="var(--bar-quiet)" />}
            </g>
          );
        })}
      </Frame>
    </div>
  );
};

/** Share of the total per status: one stacked bar, then the figures. */
export const StatusShare: React.FC<{ parts: { label: string; value: number; color: string }[] }> = ({ parts }) => {
  const total = parts.reduce((t, p) => t + p.value, 0);
  return (
    <div>
      <div className="flex h-9 gap-[2px] overflow-hidden rounded-lg" role="img" aria-label={parts.map((p) => `${p.label} ${p.value}`).join(', ')} style={{ background: 'var(--chip)' }}>
        {parts.filter((p) => p.value > 0).map((p) => <span key={p.label} title={`${p.label}: ${p.value}`} style={{ flex: p.value, background: p.color }} />)}
      </div>
      <ul className="mt-3">
        {parts.map((p) => (
          <li key={p.label} className="flex items-center gap-2.5 py-2" style={{ borderBottom: `1px solid ${grid}` }}>
            <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: p.color }} />
            <span className="flex-1">{p.label}</span>
            <span className="muted text-sm tabular-nums">{total ? Math.round((p.value / total) * 100) : 0}%</span>
            <strong className="w-8 text-right font-medium">{p.value}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
};

export const Backlog: React.FC<{ rows: { label: string; value: number; color: string }[] }> = ({ rows }) => {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-5">
      {rows.map((r) => (
        <li key={r.label}>
          <span className="flex justify-between"><span>{r.label}</span><strong className="font-semibold tabular-nums">{r.value}</strong></span>
          <span className="mt-1.5 block h-3 overflow-hidden rounded-[4px]" style={{ background: 'var(--chip)' }}><span className="block h-full" style={{ width: `${(r.value / max) * 100}%`, background: r.color }} /></span>
        </li>
      ))}
    </ul>
  );
};
