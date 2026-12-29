import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { SUPER_ADMINS } from '../../auth/superAdmins';
import { Backlog, LineChart, StatusShare, StackedBars } from '../../components/charts';
import { Bar, Metric, RefreshButton, TicketTotals, useRefresh } from '../../components/dashboard';
import { RoadRail, SurveyRoad } from '../../components/Road';
import { Icon, Modal } from '../../components/ui';
import { batchInfo, findPerson, fullName, nowIso, surveyStatus, SURVEY_STATUSES, toIso, us, points2 } from '../../data/model';
import { REFERENCE_NOW } from '../../data/seed';
import { SERVICES } from './serviceStatus';
import { useApp } from '../../store/AppContext';
import { Skeleton } from '../../components/Live';

const METRICS = ['Total surveys', 'Verified surveys', 'Pending review', 'Rejected surveys', 'New surveyors (financial year)', 'Success rate', 'Cash rewards', 'Point rewards'];
const PANELS = ['Top regions', 'Top surveyors', 'Rejection reasons', 'Pending work queue', 'System health'];
const ALL = [...METRICS, ...PANELS];
const KEY = 'zymo_portal_dashboard_hidden';
const DAY = 86400e3;
const RAIL: [string, string][] = [['overview', 'Overview'], ['tickets', 'Tickets'], ['analytics', 'Analytics'], ['queue', 'Queue']];

const tally = (keys: string[]) => {
  const counts = new Map<string, number>();
  for (const k of keys) if (k) counts.set(k, (counts.get(k) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, 5);
};

const Panel: React.FC<{ title: string; text: string; aside?: React.ReactNode; rows: { label: string; value: React.ReactNode; dot?: string; to?: string }[] }> = ({ title, text, aside, rows }) => (
  <section className="card min-h-[14rem] p-5">
    <div className="mb-2 flex justify-between"><div><h2 className="font-medium">{title}</h2><p className="muted text-sm">{text}</p></div>{aside}</div>
    {rows.length === 0 && <p className="muted py-3">Nothing to show yet.</p>}
    {rows.map((r) => {
      const body = <><span className="flex min-w-0 items-center gap-2.5">{r.dot && <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: r.dot }} />}<span className="muted break-all">{r.label}</span></span><strong className="shrink-0 font-semibold">{r.value}</strong></>;
      const cls = 'flex justify-between gap-3 py-2.5';
      return r.to ? <Link key={r.label} to={r.to} className={`${cls} rule`}>{body}</Link> : <div key={r.label} className={`${cls} rule`}>{body}</div>;
    })}
  </section>
);

export const SuperAdminDashboard: React.FC = () => {
  const { db } = useApp();
  const [hidden, setHidden] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]; } catch { return []; } });
  const [checked] = useState(nowIso);
  const [settings, setSettings] = useState(false);
  const [period, setPeriod] = useState(30);
  const { loading, refresh } = useRefresh();
  const save = (next: string[]) => { setHidden(next); try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* keeps the choice for this visit only */ } };
  const show = (k: string) => !hidden.includes(k);

  const live = new Set(db.batches.filter((b) => b.state !== 'removed').map((b) => b.id));
  const surveys = db.surveys.filter((s) => !s.removed && live.has(s.batchId)).map((s) => ({ ...s, status: surveyStatus(db, s) }));
  const count = (status: string) => surveys.filter((s) => s.status === status).length;
  // The sample data ends on the day the reference was recorded, so the period ends there too.
  const end = [REFERENCE_NOW, ...surveys.map((s) => s.createdAt)].sort().at(-1) ?? REFERENCE_NOW;
  const endTime = Date.parse(end);
  const year = new Date(end).getMonth() >= 3 ? new Date(end).getFullYear() : new Date(end).getFullYear() - 1;
  const link = (s: string) => `/surveys?reviewStatus=${encodeURIComponent(s)}`;
  const cash = db.payments.filter((p) => p.status === 'PAID').reduce((t, p) => t + p.amount, 0);

  const metric: Record<string, [value: string | number, note: string, to?: string]> = {
    'Total surveys': [surveys.length, `in ${live.size} batches`, '/surveys'],
    'Verified surveys': [count('Verified'), `of ${surveys.length} surveys`, link('Verified')],
    'Pending review': [count('Pending Review'), `of ${surveys.length} surveys`, link('Pending Review')],
    'Rejected surveys': [count('Rejected'), `of ${surveys.length} surveys`, link('Rejected')],
    'New surveyors (financial year)': [db.people.filter((p) => p.role === 'Surveyor' && p.createdAt >= `${year}-04-01`).length, `since April ${year}`, '/users/surveyors'],
    'Success rate': [`${surveys.length ? Math.round((count('Verified') / surveys.length) * 100) : 0}%`, 'verified of all recorded'],
    'Cash rewards': [`₹${cash < 1 ? Math.round(cash) : cash.toFixed(2)}`, 'paid out', '/payment/request'],
    'Point rewards': [points2(db.credits.reduce((t, c) => t + c.points, 0)), 'points credited'],
  };

  const days = Array.from({ length: period }, (_, i) => {
    const date = toIso(new Date(endTime - (period - 1 - i) * DAY)).slice(0, 10);
    const on = surveys.filter((s) => s.createdAt.startsWith(date));
    return { date, shop: on.filter((s) => s.type === 'shop').length, independent: on.filter((s) => s.type === 'independent').length };
  });
  const within = surveys.filter((s) => s.createdAt.slice(0, 10) >= days[0].date);
  const inPeriod = (s: string) => within.filter((x) => x.status === s).length;
  const age = (s: { createdAt: string }) => (endTime - Date.parse(s.createdAt)) / 3600e3;
  const pending = within.filter((s) => s.status === 'Pending Review');
  const nice = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  const tickets = db.tickets.filter((t) => !t.deleted);
  const reviewers = [...new Set(tickets.map((t) => t.assignedTo).filter(Boolean))].map((id) => {
    const sa = SUPER_ADMINS.find((a) => a.id === id);
    const p = findPerson(db, id);
    const mine = tickets.filter((t) => t.assignedTo === id);
    const n = (s: string) => mine.filter((t) => t.status === s).length;
    return { id, name: sa ? `${sa.first} ${sa.last}` : fullName(p), sub: `${sa?.email ?? p?.email} / ${sa ? 'superadmin' : p?.role.toLowerCase()}`, cells: [mine.length, n('Open'), n('In progress'), n('Pending'), n('Resolved'), n('Closed')] };
  });
  const infos = db.batches.filter((b) => b.state === 'live').map((b) => batchInfo(db, b).validatorPending || b.stage === 'SUBMITTED FOR APPROVAL');
  const verified = surveys.filter((s) => s.status === 'Verified');

  return (
    <div className="page-wide railed">
      <RoadRail sections={RAIL} />
      <div id="overview" className="card overview">
        <div className="flex max-w-xl flex-col items-start"><div className="page-title"><p className="eyebrow">Super admin overview</p><h1 className="title mt-1">Platform control room</h1><p className="sub mt-1">Monitor survey volume, verification quality, rewards, regions, and team activity from one place.</p></div>
          <button type="button" className="btn btn-light mt-5" onClick={() => setSettings(true)}><Icon name="gear" /> Dashboard settings</button></div>
        <SurveyRoad db={db} batches={db.batches.filter((b) => b.state !== 'removed')} />
      </div>
      <h2 className="my-4 font-medium">All-time overview</h2>
      <div className="metrics">{METRICS.filter(show).map((k) => <Metric key={k} label={k} value={metric[k][0]} note={metric[k][1]} to={metric[k][2]} />)}</div>
      <TicketTotals tickets={tickets} scope="Platform totals" />
      <h3 className="mb-2 mt-8 font-medium">Assigned ticket workload</h3>
      <div className="card table-wrap">
        <table className="w-full text-sm">
          <thead><tr className="text-left">{['Reviewer', 'Assigned', 'Open', 'In progress', 'Pending', 'Resolved / awaiting approval', 'Closed'].map((h, i) => <th key={h} className={`px-3 py-2 font-medium ${i ? 'text-right' : ''}`}>{h}</th>)}</tr></thead>
          <tbody>{reviewers.map((r) => <tr key={r.id} className="rule"><td className="px-3 py-2"><strong className="font-medium">{r.name}</strong><span className="muted block text-xs">{r.sub}</span></td>{r.cells.map((c, i) => <td key={i} className="px-3 py-2 text-right">{c}</td>)}</tr>)}</tbody>
        </table>
      </div>

      <section id="analytics" className="mt-12">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div><h2 className="text-xl font-medium">Survey analytics</h2><p className="muted text-sm">{nice(days[0].date)} - {nice(end)} / IST</p></div>
          <div className="flex items-end gap-2"><label className="text-sm">Period<select className="field mt-1 text-base" value={period} onChange={(e) => { setPeriod(Number(e.target.value)); refresh(); }}>{[7, 30, 90].map((p) => <option key={p} value={p}>Last {p} days</option>)}</select></label><RefreshButton label="Refresh charts" onRefresh={refresh} /></div>
        </div>
        {loading ? <Skeleton kind="chart" label="Loading charts" /> : (
          <>
            <div className="grid grid-cols-2 gap-y-3 lg:grid-cols-4"><Bar label="Recorded surveys" value={within.length} to="/surveys" /><Bar label="Awaiting batch submission" value={inPeriod('Awaiting Batch Submission')} to={link('Awaiting Batch Submission')} /><Bar label="Pending review" value={inPeriod('Pending Review')} to={link('Pending Review')} /><Bar label="Verified" value={inPeriod('Verified')} to={link('Verified')} /></div>
            <div className="mt-5 grid gap-3 lg:grid-cols-3">
              <div className="card p-5 lg:col-span-2"><h3 className="font-medium">Survey activity</h3><p className="muted mb-4 text-sm">Daily records</p><LineChart days={days} /></div>
              <div className="card p-5"><h3 className="font-medium">Survey status</h3><p className="muted mb-4 text-sm">Current status</p><StatusShare parts={SURVEY_STATUSES.map((s) => ({ label: s, value: inPeriod(s), color: { 'Awaiting Batch Submission': 'var(--bar-quiet)', 'Pending Review': 'var(--signal)', Verified: 'var(--primary)', Rejected: 'var(--danger)', 'Re-evaluation': '#4b7fb5', Escalated: 'var(--text)' }[s] }))} /></div>
              <div className="card p-5 lg:col-span-2"><h3 className="font-medium">Shop vs independent</h3><p className="muted mb-4 text-sm">Daily records by survey type</p><StackedBars days={days} /></div>
              <div className="card p-5"><h3 className="font-medium">Review backlog</h3><p className="muted mb-4 text-sm">Pending review / age since record creation</p><Backlog rows={[{ label: 'Under 24h', value: pending.filter((s) => age(s) < 24).length, color: 'var(--primary)' }, { label: '24-48h', value: pending.filter((s) => age(s) >= 24 && age(s) < 48).length, color: 'var(--signal)' }, { label: '48h+', value: pending.filter((s) => age(s) >= 48).length, color: 'var(--danger)' }]} /></div>
            </div>
          </>
        )}
      </section>

      <div id="queue" className="mt-10 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {show('Pending work queue') && <Panel title="Pending work queue" text="Needs attention now" rows={[{ label: 'Validator review batches', dot: 'var(--signal)', value: infos.filter(Boolean).length, to: '/batches?tab=active' }, { label: 'Admin review batches', dot: 'var(--signal)', value: db.batches.filter((b) => b.state === 'live' && b.stage === 'VALIDATOR REVIEW COMPLETED').length, to: '/batches?tab=active' }, { label: 'Reward credit batches', dot: 'var(--primary)', value: db.batches.filter((b) => b.state === 'live' && b.stage === 'BATCH REVIEW COMPLETED').length, to: '/batches?tab=reward-ready' }, { label: 'Manual payout requests', dot: 'var(--signal)', value: db.payments.filter((p) => p.status === 'REQUESTED').length, to: '/payment/request' }]} />}
        {show('System health') && <Panel title="System health" text={us(checked)} aside={<Link to="/control/health" className="btn btn-light h-fit"><Icon name="activity" /> Open</Link>} rows={SERVICES.map((s) => ({ label: s.name, dot: s.ok ? 'var(--primary)' : 'var(--signal)', value: s.status }))} />}
        {show('Top regions') && <Panel title="Top regions" text="By survey volume" rows={tally(surveys.map((s) => s.shop?.pin ?? '')).map(([label, n]) => ({ label, value: `${n} surveys` }))} />}
        {show('Top surveyors') && <Panel title="Top surveyors" text="Highest submissions" rows={tally(verified.map((s) => db.batches.find((b) => b.id === s.batchId)?.surveyorId ?? '')).map(([label, n]) => ({ label, value: `${n} surveys` }))} />}
        {show('Rejection reasons') && <Panel title="Rejection reasons" text="Validator feedback" rows={tally(surveys.filter((s) => s.status === 'Rejected').map((s) => s.reason)).map(([label, value]) => ({ label, value }))} />}
      </div>
      {settings && (
        <Modal title="Dashboard Settings" onClose={() => setSettings(false)} footer={<><button type="button" className="btn btn-secondary" onClick={() => save([])}>Reset</button><button type="button" className="btn btn-primary" onClick={() => setSettings(false)}>Done</button></>}>
          {([['Metric cards', METRICS], ['Panels', PANELS]] as const).map(([name, list]) => (
            <fieldset key={name} className="mb-3"><legend className="eyebrow mb-1">{name}</legend>{list.map((k) => <label key={k} className="flex cursor-pointer items-center gap-2 py-0.5"><input type="checkbox" checked={show(k)} onChange={() => save(show(k) ? [...hidden, k] : ALL.filter((x) => x !== k && hidden.includes(x)))} /> {k}</label>)}</fieldset>
          ))}
        </Modal>
      )}
    </div>
  );
};
