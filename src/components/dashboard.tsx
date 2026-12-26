import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Ticket } from '../data/types';
import { Icon } from './ui';

export const Metric: React.FC<{ label: string; value: string | number; note?: string; to?: string }> = ({ label, value, note, to }) => {
  const body = (
    <>
      <span className="stat-label block">{label}</span>
      <span className="figure mt-2 block">{value}</span>
      {note && <span className="muted mt-1 block text-sm">{note}</span>}
    </>
  );
  return to ? <Link to={to} className="metric hover:bg-[var(--tint)]">{body}</Link> : <div className="metric">{body}</div>;
};

/** One figure in a ruled row. `flag` marks something that needs attention. */
export const Bar: React.FC<{ label: string; value: number; to?: string; small?: boolean; flag?: boolean }> = ({ label, value, to, small, flag }) => {
  const cls = `block rounded-lg px-4 py-3 ${small ? 'min-w-[11rem]' : ''}`;
  const style = undefined;
  const body = (
    <>
      <span className="muted block text-sm">{flag && value > 0 && <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-[var(--signal)]" />}{label}</span>
      <span className={`mt-1 block ${small ? 'text-xl' : 'text-[1.9rem] leading-tight'}`}>{value}</span>
    </>
  );
  return to ? <Link to={to} className={`${cls} hover:bg-[var(--tint)]`} style={style}>{body}</Link> : <div className={cls} style={style}>{body}</div>;
};

export interface QueueRow { label: string; sub?: string; value: number; to: string }
/** The one neon surface on a dashboard: the work that is waiting for the person who signed in. */
export const QueueCard: React.FC<{ value: number; title: string; rows: QueueRow[]; action: [label: string, to: string] }> = ({ value, title, rows, action }) => (
  <section className="queue">
    <h2><span className="queue-figure">{value}</span> <span className="block text-lg font-medium">{title}</span></h2>
    <ul className="mt-5 flex-1">
      {rows.map((r) => (
        <li key={r.label + (r.sub ?? '')}><Link to={r.to} className="queue-row"><span className="min-w-0"><span className="block truncate font-medium">{r.label}</span>{r.sub && <span className="id block truncate opacity-75">{r.sub}</span>}</span><span className="text-xl">{r.value}</span></Link></li>
      ))}
    </ul>
    <Link to={action[1]} className="queue-action">{action[0]}</Link>
  </section>
);

export const RefreshButton: React.FC<{ label: string; onRefresh: () => void }> = ({ label, onRefresh }) => (
  <button type="button" className="btn btn-light btn-icon" title={label} aria-label={label} onClick={onRefresh}><Icon name="arrow-repeat" /></button>
);

/** Shows a short loading state so a refresh is visible. */
export function useRefresh() {
  const [loading, setLoading] = useState(false);
  return { loading, refresh: () => { setLoading(true); setTimeout(() => setLoading(false), 450); } };
}

export const TicketTotals: React.FC<{ tickets: Ticket[]; scope: string }> = ({ tickets, scope }) => {
  const { loading, refresh } = useRefresh();
  const count = (status: string) => tickets.filter((t) => t.status === status).length;
  const to = (q: string) => `/support/tickets?${q}`;
  return (
    <section id="tickets" className="mt-10">
      <div className="mb-3 flex items-end justify-between">
        <div><h2 className="text-xl font-medium">Support tickets</h2><p className="muted text-sm">{scope}, all time</p></div>
        <RefreshButton label="Refresh ticket totals" onRefresh={refresh} />
      </div>
      {loading ? <p className="py-12 text-center">Loading ticket totals...</p> : (
        <>
          <div className="card p-2"><div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
            <Bar label="All tickets" value={tickets.length} to="/support/tickets" />
            <Bar label="Open" value={count('Open')} to={to('status=Open')} />
            <Bar label="In progress" value={count('In progress')} to={to('status=In progress')} />
            <Bar label="Pending" value={count('Pending')} to={to('status=Pending')} />
            <Bar label="Resolved / awaiting approval" value={count('Resolved')} to={to('status=Resolved')} />
            <Bar label="Closed" value={count('Closed')} to={to('status=Closed')} />
          </div>
          <div className="rule mt-1 flex flex-wrap pt-1">
            <Bar small flag label="Unassigned open" value={tickets.filter((t) => t.status === 'Open' && !t.assignedTo).length} to={to('assigned=none')} />
            <Bar small flag label="Reopened at least once" value={tickets.filter((t) => t.reopened).length} to={to('history=reopened')} />
          </div></div>
        </>
      )}
    </section>
  );
};
