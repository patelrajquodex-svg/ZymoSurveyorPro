import React from 'react';

// Fixed drawing sizes; the SVGs scale to their container.
const W = 900;
const H = 270;
const L = 34;
const B = 26;
const grid = 'var(--line)';
const tick = { fontSize: 11, fontFamily: '"Azeret Mono Variable", monospace', fill: 'var(--muted)' };

export interface Day {
  date: string;
  shop: number;
  independent: number;
}

const shortDay = (iso: string) => new Date(`${iso}T00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const niceMax = (v: number) => Math.max(2, Math.ceil(v / 2) * 2);

const Frame: React.FC<{ days: Day[]; max: number; children: React.ReactNode; label: string }> = ({ days, max, children, label }) => {
  const every = Math.max(1, Math.ceil(days.length / 8));
  const step = Math.max(1, Math.ceil(max / 6));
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

export const LineChart: React.FC<{ days: Day[] }> = ({ days }) => {
  const max = niceMax(Math.max(0, ...days.map((d) => d.shop + d.independent)));
  const pts = days.map((d, i) => ({ d, x: xOf(i, days.length), y: yOf(d.shop + d.independent, max) }));
  return (
    <Frame days={days} max={max} label="Surveys recorded per day">
      <polyline fill="none" stroke="var(--accent)" strokeWidth="2" points={pts.map((p) => `${p.x},${p.y}`).join(' ')} />
      {pts.map((p) => <circle key={p.d.date} cx={p.x} cy={p.y} r="3" fill="var(--accent)"><title>{`${p.d.date}: ${p.d.shop + p.d.independent}`}</title></circle>)}
    </Frame>
  );
};

export const StackedBars: React.FC<{ days: Day[] }> = ({ days }) => {
  const max = niceMax(Math.max(0, ...days.map((d) => d.shop + d.independent)));
  const w = Math.min(24, (W - L) / days.length / 1.6);
  return (
    <div>
      <div className="mb-1 flex justify-center gap-4 text-xs">
        <span><i className="mr-1 inline-block h-2.5 w-2.5 bg-[var(--primary)]" />Shop</span>
        <span><i className="mr-1 inline-block h-2.5 w-2.5 bg-[var(--bar-quiet)]" />Independent</span>
      </div>
      <Frame days={days} max={max} label="Shop and independent surveys per day">
        {days.map((d, i) => {
          const x = xOf(i, days.length) - w / 2;
          const shopY = yOf(d.shop, max);
          const topY = yOf(d.shop + d.independent, max);
          return (
            <g key={d.date}>
              <title>{`${d.date}: shop ${d.shop}, independent ${d.independent}`}</title>
              <rect x={x} y={shopY} width={w} height={yOf(0, max) - shopY} fill="var(--primary)" stroke="var(--edge)" />
              <rect x={x} y={topY} width={w} height={shopY - topY} fill="var(--bar-quiet)" />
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
            <strong className="w-8 text-right font-semibold tabular-nums">{p.value}</strong>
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
