import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { batchInfo, batchSurveys } from '../data/model';
import type { Batch, Database } from '../data/types';

export type StoneState = 'done' | 'now' | 'next';
const CAP: Record<StoneState, string> = { done: 'var(--primary)', now: 'var(--signal)', next: 'var(--stone-idle)' };

/** The painted highway milestone. The cap shows the state: green is passed, yellow is where the work is now. */
export const Stone: React.FC<{ state: StoneState; className?: string }> = ({ state, className = 'h-[21px] w-4' }) => (
  <svg viewBox="0 0 40 52" className={`shrink-0 ${className}`} aria-hidden="true">
    <path d="M1.5 51V20a18.5 18.5 0 0 1 37 0v31z" fill="var(--stone)" />
    <path d="M1.5 23v-3a18.5 18.5 0 0 1 37 0v3z" fill={CAP[state]} style={{ transition: 'fill .3s var(--ease)' }} />
    <path d="M1.5 51V20a18.5 18.5 0 0 1 37 0v31z" fill="none" stroke="var(--stone-line)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
  </svg>
);

const STAGES: Batch['stage'][] = ['PENDING', 'SUBMITTED FOR APPROVAL', 'VALIDATOR REVIEW COMPLETED', 'BATCH REVIEW COMPLETED', 'REWARD CREDITED'];

/** One batch on its way from the surveyor to the reward. */
export const BatchRoute: React.FC<{ batch: Batch; info: ReturnType<typeof batchInfo>; /** Draws itself from the surveyor on when it opens. */ drawn?: boolean }> = ({ batch, info, drawn }) => {
  const at = STAGES.indexOf(batch.stage);
  const checked = at === 1 ? info.total - info.validatorPending : at === 2 ? info.total - info.adminPending : 0;
  const steps: [role: string, who: string][] = [['Surveyor', info.surveyor], ['Validator', info.validator], ['Admin', info.admin], ['Reward', at === 4 ? 'Credited' : at === 3 ? 'Awaiting credit' : 'Not yet']];
  return (
    <span className={`route ${drawn ? 'drawn' : ''}`} role="img" aria-label={`Stage: ${info.workflow}. ${steps.map(([r, w]) => `${r}: ${w}`).join(', ')}`}>
      {steps.map(([role, who], i) => {
        const fill = i < at ? 1 : i === at && info.total ? checked / info.total : 0;
        return (
          <span key={role} className="route-step" data-full={fill === 1 || undefined} data-next={(i === at + 1 && info.total > 0 && at > 0 && checked === info.total) || undefined} style={{ '--fill': fill, '--i': i } as React.CSSProperties}>
            <Stone state={i < at ? 'done' : i === at ? 'now' : 'next'} />
            <span className="route-role">{role}</span>
            <span className="route-who">{who}</span>
          </span>
        );
      })}
    </span>
  );
};

const STOPS: [label: string, tab: string, staffTab: string][] = [['With surveyor', 'all', 'review'], ['With validator', 'active', 'review'], ['With admin', 'active', 'review'], ['Awaiting credit', 'reward-ready', 'completed'], ['Rewarded', 'completed', 'completed']];

/** Every survey in the given batches, standing at the stage its batch has reached. */
export const SurveyRoad: React.FC<{ db: Database; batches: Batch[]; staff?: boolean }> = ({ db, batches, staff }) => {
  const counts = STAGES.map((stage) => batches.filter((b) => b.stage === stage).reduce((t, b) => t + batchSurveys(db, b.id).length, 0));
  const total = counts.reduce((t, n) => t + n, 0);
  const waiting = Math.max(counts[1], counts[2], counts[3]);
  const busiest = waiting ? counts.indexOf(waiting, 1) : -1;
  const where = ['', 'with validators', 'with admins', 'waiting for reward credit'][busiest] ?? '';
  return (
    <section aria-label="Surveys by stage">
      <p className="text-lg font-medium">{busiest > 0 ? <>{waiting} of {total} surveys are {where}</> : total ? 'No survey is waiting for review' : 'No surveys here yet'}</p>
      <p className="muted text-sm">Counted by the stage each batch has reached</p>
      <div className="road-stones">
        <svg className="road-band" viewBox="0 0 1000 44" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 24C120 10 210 36 330 24S560 12 680 24 890 34 1000 18" />
          <path className="dash" d="M0 24C120 10 210 36 330 24S560 12 680 24 890 34 1000 18" />
        </svg>
        {STOPS.map(([label, tab, staffTab], i) => (
          <Link key={label} to={`/batches?tab=${staff ? staffTab : tab}`} className="road-stone" style={{ '--i': i } as React.CSSProperties} aria-label={`${label}: ${counts[i]} surveys`}>
            <span className="relative block">
              <Stone state={i === busiest ? 'now' : counts[i] ? 'done' : 'next'} className="block h-[73px] w-[56px] sm:h-[117px] sm:w-[90px]" />
              <span className="road-count">{counts[i]}</span>
            </span>
            <span className="road-label">{label}</span>
          </Link>
        ))}
      </div>
    </section>
  );
};

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** A road down the page margin that is drawn by scrolling, with a milestone at each section to jump to. */
export const RoadRail: React.FC<{ sections: [id: string, label: string][] }> = ({ sections }) => {
  const rail = useRef<HTMLElement>(null);
  const drawn = useRef<HTMLSpanElement>(null);
  const [tops, setTops] = useState<number[]>([]);
  const [passed, setPassed] = useState(0);
  useEffect(() => {
    const el = rail.current;
    if (!el?.parentElement) return;
    let places: number[] = [];
    let frame = 0;
    const draw = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      // The road is drawn as far as a point 40% down the screen, so it always leads the reader.
      const p = atEnd ? 1 : clamp((window.innerHeight * 0.4 - box.top) / Math.max(1, box.height));
      if (drawn.current) drawn.current.style.clipPath = `inset(0 0 ${(1 - p) * 100}% 0)`;
      setPassed(places.filter((t) => t <= p * box.height).length);
    };
    const queue = () => { frame ||= requestAnimationFrame(draw); };
    const measure = () => {
      const top = el.getBoundingClientRect().top;
      places = sections.map(([id]) => (document.getElementById(id)?.getBoundingClientRect().top ?? top) - top);
      setTops(places);
      queue();
    };
    const watch = new ResizeObserver(measure);
    watch.observe(el.parentElement);
    window.addEventListener('scroll', queue, { passive: true });
    return () => { watch.disconnect(); window.removeEventListener('scroll', queue); cancelAnimationFrame(frame); };
  }, [sections]);
  const go = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 84, behavior: calm ? 'auto' : 'smooth' });
  };
  return (
    <nav ref={rail} className="rail" aria-label="Page sections">
      <span className="rail-road" />
      <span ref={drawn} className="rail-road rail-drawn" />
      {tops.length > 0 && sections.map(([id, label], i) => (
        <button key={id} type="button" className="rail-stop" style={{ top: tops[i] }} aria-current={passed === i + 1 ? 'location' : undefined} onClick={() => go(id)}>
          <Stone state={passed === i + 1 ? 'now' : passed > i ? 'done' : 'next'} className="h-[34px] w-[26px]" />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
};

const PATH = 'M-40 560C120 560 170 470 300 455S560 470 590 370 420 275 300 262 80 215 160 145 420 150 700 120';
const PLACES: [x: number, y: number, label: string, state: StoneState][] = [[112, 506, 'Surveyor', 'done'], [380, 424, 'Validator', 'done'], [452, 262, 'Admin', 'done'], [128, 204, 'Super Admin', 'now'], [520, 112, 'Reward', 'next']];
/** The Super Admin login scene: the whole road, with the Super Admin standing at the last check. */
export const RoadScene: React.FC = () => (
  <svg viewBox="0 0 640 600" className="scene" role="img" aria-label="A survey's road from the surveyor, through the validator and the admin, to the Super Admin and the reward.">
    <mask id="road-reveal" maskUnits="userSpaceOnUse" x="-60" y="-20" width="760" height="640"><path className="scene-reveal" pathLength="1" d={PATH} /></mask>
    <path d={PATH} className="scene-ghost" />
    <g mask="url(#road-reveal)"><path d={PATH} className="scene-road" /><path d={PATH} className="scene-dash" /></g>
    {PLACES.map(([x, y, label, state], i) => (
      <g key={label} className="scene-stone" style={{ '--i': i } as React.CSSProperties}>
        <svg x={x - 23} y={y - 42} width="46" height="60" viewBox="0 0 40 52">
          <path d="M1.5 51V20a18.5 18.5 0 0 1 37 0v31z" fill="#f4f3ec" />
          <path d="M1.5 23v-3a18.5 18.5 0 0 1 37 0v3z" fill={state === 'now' ? '#ffa01c' : state === 'done' ? '#94f002' : '#8b958f'} />
        </svg>
        <text x={state === 'now' ? x + 34 : x} y={state === 'now' ? y - 22 : y - 54} textAnchor={state === 'now' ? 'start' : 'middle'} className={state === 'now' ? 'now' : ''}>{label}</text>
      </g>
    ))}
  </svg>
);
