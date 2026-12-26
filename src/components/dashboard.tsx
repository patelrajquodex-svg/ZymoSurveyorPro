import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Ticket } from '../data/types';
import { Icon } from './ui';
import { Skeleton } from './Live';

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
  const cls = `block px-4 py-3 ${small ? 'min-w-[11rem]' : 'min-h-[5.5rem]'}`;
  const style = { borderLeft: '1px solid var(--line)' };
  const body = (
    <>
      <span className="muted block text-sm">{flag && value > 0 && <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-[var(--signal)]" />}{label}</span>
      <span className={`mt-1 block ${small ? 'text-lg font-semibold tabular-nums' : 'figure !text-[1.75rem]'}`}>{value}</span>
    </>
  );
  return to ? <Link to={to} className={`${cls} hover:bg-[var(--tint)]`} style={style}>{body}</Link> : <div className={cls} style={style}>{body}</div>;
};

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
        <div><h2 className="text-xl font-medium">Support tickets</h2><p className="muted text-sm">{scope} / All time</p></div>
        <RefreshButton label="Refresh ticket totals" onRefresh={refresh} />
      </div>
      {loading ? <Skeleton kind="stats" label="Loading ticket totals" /> : (
        <>
          <div className="grid grid-cols-2 gap-y-3 sm:grid-cols-3 lg:grid-cols-6">
            <Bar label="All tickets" value={tickets.length} to="/support/tickets" />
            <Bar label="Open" value={count('Open')} to={to('status=Open')} />
            <Bar label="In progress" value={count('In progress')} to={to('status=In progress')} />
            <Bar label="Pending" value={count('Pending')} to={to('status=Pending')} />
            <Bar label="Resolved / awaiting approval" value={count('Resolved')} to={to('status=Resolved')} />
            <Bar label="Closed" value={count('Closed')} to={to('status=Closed')} />
          </div>
          <div className="mt-3 flex flex-wrap gap-0">
            <Bar small flag label="Unassigned open" value={tickets.filter((t) => t.status === 'Open' && !t.assignedTo).length} to={to('assigned=none')} />
            <Bar small flag label="Reopened at least once" value={tickets.filter((t) => t.reopened).length} to={to('history=reopened')} />
          </div>
        </>
      )}
    </section>
  );
};
