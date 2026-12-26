import React from 'react';
import { Link } from 'react-router-dom';

export type StoneState = 'done' | 'now' | 'next';
export interface Stop { label: string; state: StoneState; count?: number; to?: string }

// One flat projection for the whole scene: x runs along the road, y runs away from the viewer, z is up.
type Pt = [x: number, y: number];
const p = (x: number, y: number, z = 0): Pt => [118 + x + y * 0.5, 418 - x * 0.1 - y * 0.36 - z];
const path = (pts: Pt[]) => `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;
const LENGTH = 1010;
const FACE = 92;
const DEEP = 38;
const R = FACE / 2;
const STAND = 34;
const CAP = 10;

const front = (x: number, h: number, from: number, to: number, y = STAND): Pt[] => {
  const top = h - R;
  const arc = Array.from({ length: 19 }, (_, i) => { const a = Math.PI - (i / 18) * Math.PI; return p(x + R + Math.cos(a) * R, y, top + Math.sin(a) * R); });
  return to >= h ? [p(x, y, from), ...arc, p(x + FACE, y, from)] : [p(x, y, from), p(x, y, to), p(x + FACE, y, to), p(x + FACE, y, from)];
};

/** A painted milestone with real thickness. A taller stone holds more surveys. */
const Stone3d: React.FC<{ x: number; h: number; state: StoneState; count?: number }> = ({ x, h, state, count }) => {
  const cut = h - R - CAP;
  const near = front(x, h, cut, h);
  const far = front(x, h, cut, h, STAND + DEEP);
  const right = (from: number, to: number) => path([p(x + FACE, STAND, from), p(x + FACE, STAND, to), p(x + FACE, STAND + DEEP, to), p(x + FACE, STAND + DEEP, from)]);
  const [cx, cy] = p(x + R, STAND, cut / 2);
  return (
    <g className={`iso-stone is-${state}`}>
      <path className="iso-side" d={right(0, cut)} />
      {near.slice(1).map((a, i) => <path key={i} className="iso-cap-side" d={path([near[i], a, far[i + 1], far[i]])} />)}
      <path className="iso-face" d={path(front(x, h, 0, cut))} />
      <path className="iso-cap" d={path(near)} />
      {count !== undefined && <text className="iso-count" transform={`matrix(1 -.1 0 1 ${cx} ${cy + 17})`} textAnchor="middle">{count}</text>}
    </g>
  );
};

// Shops behind the road, in line only: x, width, height
const SHOPS = [[-20, 74, 62], [70, 58, 96], [142, 88, 54], [246, 62, 118], [322, 78, 70], [414, 54, 88], [482, 92, 58], [588, 60, 104], [662, 82, 66], [758, 56, 90], [828, 86, 56], [926, 64, 100]];
const Shop: React.FC<{ at: number[] }> = ({ at: [x, w, h] }) => {
  const y = 128;
  const d = 46;
  const line = (a: Pt, b: Pt) => `M${a.join(' ')}L${b.join(' ')}`;
  return (
    <g className="iso-shop">
      <path d={path([p(x + w, y), p(x + w, y, h), p(x + w, y + d, h), p(x + w, y + d)])} />
      <path d={path([p(x, y, h), p(x + w, y, h), p(x + w, y + d, h), p(x, y + d, h)])} />
      <path d={path([p(x, y), p(x, y, h), p(x + w, y, h), p(x + w, y)])} />
      <path d={path([p(x + 6, y, 30), p(x + w - 6, y, 30), p(x + w - 1, y - 12, 24), p(x + 1, y - 12, 24)])} />
      <path d={line(p(x + w * 0.62, y), p(x + w * 0.62, y, 24)) + line(p(x + w * 0.86, y), p(x + w * 0.86, y, 24))} />
      {h > 80 && <path d={path([p(x + 12, y, h - 34), p(x + 12, y, h - 16), p(x + w - 12, y, h - 16), p(x + w - 12, y, h - 34)])} />}
    </g>
  );
};

/** The survey's road from the surveyor to the reward, past the shops it is about. */
export const IsoRoad: React.FC<{ stops: Stop[]; className?: string; label?: string }> = ({ stops, className = '', label }) => {
  const most = Math.max(1, ...stops.map((s) => s.count ?? 0));
  const gap = (LENGTH - FACE) / stops.length;
  const at = (i: number) => 28 + i * (gap + 8);
  return (
    <svg viewBox="40 52 1180 440" className={`iso ${className}`} role={label ? 'img' : 'group'} aria-label={label}>
      <g aria-hidden="true">
        {SHOPS.map((s) => <Shop key={s[0]} at={s} />)}
        <g className="iso-road">
          <path className="iso-tar" d={path([p(-60, -62), p(-60, 22), p(LENGTH + 190, 22), p(LENGTH + 190, -62)])} />
          <path className="iso-kerb" d={path([p(-60, -62), p(LENGTH + 190, -62), p(LENGTH + 190, -62, -9), p(-60, -62, -9)])} />
          <path className="iso-dash" d={`M${p(-52, -20).join(' ')}L${p(LENGTH + 184, -20).join(' ')}`} />
        </g>
      </g>
      {stops.map((s, i) => {
        const h = s.count === undefined ? 132 : 124 + Math.sqrt(s.count / most) * 92;
        const [lx, ly] = p(at(i) + R, -62, -36);
        const body = (
          <>
            <Stone3d x={at(i)} h={h} state={s.state} count={s.count} />
            <text className="iso-label" transform={`matrix(1 -.1 0 1 ${lx} ${ly})`} textAnchor="middle">{s.label}</text>
          </>
        );
        const style = { '--i': i } as React.CSSProperties;
        return s.to
          ? <Link key={s.label} to={s.to} className={`iso-stop is-${s.state}`} style={style} aria-label={`${s.label}: ${s.count} surveys`}>{body}</Link>
          : <g key={s.label} className={`iso-stop is-${s.state}`} style={style}>{body}</g>;
      })}
    </svg>
  );
};
