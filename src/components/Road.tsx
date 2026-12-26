import React from 'react';
import { Link } from 'react-router-dom';
import { IsoRoad } from './IsoRoad';
import type { StoneState, Stop } from './IsoRoad';
import { batchInfo, batchSurveys } from '../data/model';
import type { Batch, Database } from '../data/types';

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
export const BatchRoute: React.FC<{ batch: Batch; info: ReturnType<typeof batchInfo> }> = ({ batch, info }) => {
  const at = STAGES.indexOf(batch.stage);
  const checked = at === 1 ? info.total - info.validatorPending : at === 2 ? info.total - info.adminPending : 0;
  const steps: [role: string, who: string][] = [['Surveyor', info.surveyor], ['Validator', info.validator], ['Admin', info.admin], ['Reward', at === 4 ? 'Credited' : at === 3 ? 'Awaiting credit' : 'Not yet']];
  return (
    <span className="route" role="img" aria-label={`Stage: ${info.workflow}. ${steps.map(([r, w]) => `${r}: ${w}`).join(', ')}`}>
      {steps.map(([role, who], i) => {
        const fill = i < at ? 1 : i === at && info.total ? checked / info.total : 0;
        const state = i < at ? 'done' : i === at ? 'now' : 'next';
        return (
          <span key={role} className={`route-step is-${state}`} style={{ '--fill': fill } as React.CSSProperties}>
            <span className="route-bar" />
            <span className="route-text">
              <Stone state={state} className="h-[26px] w-5" />
              <span className="min-w-0"><span className="route-role">{role}</span><span className="route-who">{who}</span></span>
            </span>
          </span>
        );
      })}
    </span>
  );
};

const STOPS: [label: string, tab: string, staffTab: string][] = [['With surveyor', 'all', 'review'], ['With validator', 'active', 'review'], ['With admin', 'active', 'review'], ['Awaiting credit', 'reward-ready', 'completed'], ['Rewarded', 'completed', 'completed']];

/** Every survey in the given batches, standing at the stage its batch has reached. */
export const SurveyRoad: React.FC<{ db: Database; batches: Batch[]; title: string; staff?: boolean; aside?: React.ReactNode }> = ({ db, batches, title, staff, aside }) => {
  const counts = STAGES.map((stage) => batches.filter((b) => b.stage === stage).reduce((t, b) => t + batchSurveys(db, b.id).length, 0));
  const total = counts.reduce((t, n) => t + n, 0);
  const waiting = Math.max(counts[1], counts[2], counts[3]);
  const busiest = waiting ? counts.indexOf(waiting, 1) : -1;
  const where = ['', staff ? 'at the validator check' : 'with validators', staff ? 'at the admin check' : 'with admins', 'waiting for reward credit'][busiest] ?? '';
  const stops: Stop[] = STOPS.map(([label, tab, staffTab], i) => ({ label, count: counts[i], state: i === busiest ? 'now' : counts[i] ? 'done' : 'next', to: `/batches?tab=${staff ? staffTab : tab}` }));
  return (
    <section aria-label="Surveys by stage" className="stage ink">
      <div className="stage-head">
        <div>
          <h1 className="text-[.95rem] font-medium" style={{ color: 'var(--muted)' }}>{title}</h1>
          <p className="stage-line">{busiest > 0 ? <>{waiting} of {total} surveys are {where}</> : total ? 'No survey is waiting for review' : 'No surveys here yet'}</p>
        </div>
        {aside}
      </div>
      <IsoRoad stops={stops} className="hidden sm:block" />
      <ul className="mt-4 px-5 pb-4 sm:hidden">
        {stops.map((s) => <li key={s.label}><Link to={s.to ?? ''} className="rule flex items-center gap-3 py-2.5"><Stone state={s.state} className="h-[26px] w-5" /><span className="flex-1">{s.label}</span><span className="text-xl">{s.count}</span></Link></li>)}
      </ul>
    </section>
  );
};
