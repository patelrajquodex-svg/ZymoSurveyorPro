import React, { useState } from 'react';
import { Slide } from '../../components/Motion';
import { Link } from 'react-router-dom';
import { useRefresh } from '../../components/dashboard';
import { DataTable, DateFilter, MiniPager, Pager, useDateFilter, usePager } from '../../components/table';
import { Confirm, Empty, Field, Icon, Modal, PageHead, Select } from '../../components/ui';
import { TabLine } from '../../components/Touch';
import { cue } from '../../feel';
import { inRange, newId, nowIso, toIso, us } from '../../data/model';
import type { Option, Suggestion } from '../../data/types';
import { useApp, useUser } from '../../store/AppContext';
import { SERVICES } from './serviceStatus';
import { Skeleton } from '../../components/Live';

export const MaintenancePage: React.FC = () => {
  const { db, act, toast } = useApp();
  const user = useUser();
  const m = db.maintenance;
  const [active, setActive] = useState(m.active);
  const [message, setMessage] = useState(m.message);
  const [reason, setReason] = useState('');
  const pager = usePager(m.periods, 25);
  const { loading, refresh } = useRefresh();
  const changed = active !== m.active || message.trim() !== m.message;
  const save = () => {
    act((d) => {
      const at = nowIso();
      if (active && !d.maintenance.active) d.maintenance.periods.unshift({ id: newId('MM', 6), start: at, by: user.email, reason: reason.trim(), endBy: '', end: '' });
      if (!active && d.maintenance.active && d.maintenance.periods[0]) Object.assign(d.maintenance.periods[0], { end: at, endBy: user.email });
      Object.assign(d.maintenance, { active, message: message.trim(), updatedAt: at });
    }, { module: 'control', action: active ? 'Enable maintenance' : 'Save maintenance', details: reason.trim() });
    setReason('');
    toast('Maintenance mode saved.');
  };
  const minutes = (s: string, e: string) => (e ? `${Math.floor((Date.parse(e) - Date.parse(s)) / 60000)}m` : 'Running');
  return (
    <div className="page !px-4 sm:!px-9">
      <PageHead eyebrow="System" title="Maintenance Mode" text="Pause surveyor app write actions during deployments or planned downtime without blocking the admin panel." aside={<><span className="muted">Last updated {us(m.updatedAt)}</span><button type="button" className="btn btn-primary text-base" onClick={refresh}><Icon name="arrow-repeat" /> Refresh</button></>} />
      {loading ? <Skeleton label="Loading maintenance mode" /> : (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.85fr)]">
          <div className="card space-y-3 p-4">
            <div className="flex justify-between gap-2"><h2 className="text-lg font-medium">Surveyor app maintenance</h2><span className={`badge h-fit ${m.active ? 'b-amber' : 'b-soft'}`}>{m.active ? 'Enabled' : 'Disabled'}</span></div>
            <p className="muted">When enabled, surveyors can keep entered survey data, but submit/sync actions are blocked until maintenance is disabled.</p>
            <Field label="Maintenance status"><Select className="!w-2/3" value={active ? 'Active' : 'Inactive'} onChange={(v) => setActive(v === 'Active')} options={['Inactive', 'Active']} /></Field>
            {active && !m.active && <Field label="Reason"><input className="field" value={reason} onChange={(e) => setReason(e.target.value)} /></Field>}
            <Field label="App message"><textarea className="field" rows={2} value={message} onChange={(e) => setMessage(e.target.value)} /></Field>
            <p className="note-warn"><Icon name="exclamation-triangle" /> The surveyor app is not connected to this portal yet, so saving here does not block it.</p>
            <button type="button" className="btn btn-primary w-full" disabled={!changed || !message.trim() || (active && !m.active && !reason.trim())} onClick={save}><Icon name="floppy" /> Save Maintenance Mode</button>
          </div>
          <div className="card p-4">
            <div className="mb-3 flex justify-between"><h2 className="font-medium">Maintenance history</h2><span className="muted text-sm">{m.periods.length} periods</span></div>
            <DataTable rows={pager.rows} columns={[{ key: 's', label: 'Started', text: (p) => us(p.start) }, { key: 'b', label: 'Enabled By', text: (p) => p.by }, { key: 'r', label: 'Reason', text: (p) => p.reason }, { key: 'e', label: 'Disabled By', text: (p) => p.endBy || '-' }, { key: 'd', label: 'Duration', text: (p) => minutes(p.start, p.end) }]} />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><span className="muted text-sm">Showing {pager.rows.length ? (pager.page - 1) * pager.size + 1 : 0}-{(pager.page - 1) * pager.size + pager.rows.length} of {pager.total}</span><MiniPager {...pager} /></div>
          </div>
        </div>
      )}
    </div>
  );
};

export const HealthPage: React.FC = () => {
  const [checked, setChecked] = useState(() => toIso(new Date()));
  const { loading, refresh } = useRefresh();
  return (
    <div className="page !px-4 sm:!px-9">
      <PageHead eyebrow="System" title="Health Status" text="Check backend, database, storage, and push notification readiness before testing or deployment." aside={<><span className="muted">Last checked {us(checked)}</span><button type="button" className="btn btn-primary text-base" onClick={() => { refresh(); setChecked(toIso(new Date())); }}><Icon name="arrow-repeat" /> Refresh</button></>} />
      {loading ? <Skeleton label="Checking system health" /> : (
        <>
          <h2 className="mb-2 text-lg font-medium">Deployed versions</h2>
          <div className="mb-3 grid gap-3 md:grid-cols-2">
            <div className="card p-4"><p className="stat-label">Surveyor Android app</p><p className="my-1 text-xl font-semibold">Not connected</p><p className="muted">The app version will appear here once the backend is connected.</p></div>
            <div className="card p-4"><p className="stat-label">Admin panel</p><p className="my-1 text-xl font-semibold">{import.meta.env.MODE}</p><p className="muted">This identifies the admin-panel build loaded in this browser.</p></div>
          </div>
          <div className="grid gap-3 md:grid-cols-3">{SERVICES.map((s) => <div key={s.name} className="card min-h-[8rem] p-4"><div className="mb-2 flex justify-between gap-2"><h3 className="text-lg font-medium">{s.name}</h3><span className={`badge h-fit ${s.ok ? 'b-soft' : 'b-soft-amber'}`}>{s.status}</span></div>{s.lines.map((l) => <p key={l} className="muted">{l}</p>)}</div>)}</div>
          <div className="card mt-3 p-4"><h3 className="text-lg font-medium">Runtime</h3><p className="muted">Environment: <strong className="font-medium">{import.meta.env.MODE}</strong></p></div>
        </>
      )}
    </div>
  );
};

type OptionKey = 'workTypes' | 'shopTypes' | 'regions';
const OptionTable: React.FC<{ kind: OptionKey; label: string; adding: boolean; onAdded: () => void }> = ({ kind, label, adding, onAdded }) => {
  const { db, act, toast } = useApp();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [edit, setEdit] = useState<Option | null>(null);
  const dates = useDateFilter();
  const { loading, refresh } = useRefresh();
  const rows = db[kind].filter((o) => (!status || (status === 'Active') === o.active) && dates.test(o.createdAt) && o.name.toLowerCase().includes(query.trim().toLowerCase())).sort((a, b) => a.name.localeCompare(b.name));
  const pager = usePager(rows, 25);
  return (
    <>
      <div className="my-3 flex flex-wrap items-center gap-2.5"><Icon name="search" className="muted" /><input className="field !w-60" aria-label="Search options" placeholder="Search options" value={query} onChange={(e) => setQuery(e.target.value)} /><DateFilter filter={dates} /><Select aria-label="Status" className="!w-40" value={status} onChange={setStatus} options={[['', 'All statuses'], 'Active', 'Inactive']} /><button type="button" className="btn btn-outline btn-icon" aria-label="Refresh" onClick={refresh}><Icon name="arrow-repeat" /></button></div>
      {loading ? <Skeleton label="Loading options" /> : <div style={{ background: 'var(--surface)' }}><DataTable rows={pager.rows} empty={<p>No options found.</p>} columns={[{ key: 'n', label, text: (o) => o.name }, { key: 's', label: 'Status', text: () => '', cell: (o) => <span className={`badge ${o.active ? 'b-green' : 'b-grey'}`}>{o.active ? 'Active' : 'Inactive'}</span> }]} actions={(o) => <button type="button" className="btn btn-outline btn-icon" aria-label={`Edit ${o.name}`} onClick={() => setEdit(o)}><Icon name="pencil" /></button>} /></div>}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><label className="flex items-center gap-2">Rows per page<select className="field !w-auto" value={pager.size} onChange={(e) => pager.setSize(Number(e.target.value))}>{[25, 50, 100].map((s) => <option key={s}>{s}</option>)}</select></label><span className="muted text-sm">{rows.length ? `${(pager.page - 1) * pager.size + 1}-${(pager.page - 1) * pager.size + pager.rows.length} of ${rows.length}` : 0} options</span><MiniPager {...pager} /></div>
      {(adding || edit) && <OptionModal key={edit?.id ?? 'new'} label={label} option={edit} taken={db[kind].filter((o) => o.id !== edit?.id).map((o) => o.name.toLowerCase())} onClose={() => { setEdit(null); onAdded(); }} onSave={(name, active) => {
        act((d) => { const x = d[kind].find((o) => o.id === edit?.id); if (x) Object.assign(x, { name, active }); else d[kind].push({ id: newId('OP', 8), name, active, createdAt: nowIso() }); }, { module: 'work', action: `${edit ? 'Edit' : 'Add'} ${label.toLowerCase()}`, details: name });
        toast(`${label} saved.`);
        setEdit(null);
        onAdded();
      }} />}
    </>
  );
};
const OptionModal: React.FC<{ label: string; option: Option | null; taken: string[]; onSave: (name: string, active: boolean) => void; onClose: () => void }> = ({ label, option, taken, onSave, onClose }) => {
  const [name, setName] = useState(option?.name ?? '');
  const [active, setActive] = useState(option?.active ?? true);
  const clash = taken.includes(name.trim().toLowerCase());
  return (
    <Modal title={`${option ? 'Edit' : 'Add'} ${label}`} onClose={onClose} footer={<><button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button><button type="button" className="btn btn-primary" disabled={!name.trim() || clash} onClick={() => onSave(name.trim(), active)}>Save</button></>}>
      <Field label="Name"><input className="field" value={name} onChange={(e) => setName(e.target.value)} /></Field>
      {clash && <p className="mt-1 text-sm text-[var(--danger)]">This name already exists.</p>}
      <label className="mt-3 flex cursor-pointer items-center gap-2"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Active</label>
    </Modal>
  );
};

export const WorkTypesPage: React.FC = () => {
  const [shop, setShop] = useState(false);
  const [add, setAdd] = useState(false);
  const label = shop ? 'Shop Type' : 'Work Type';
  return (
    <div className="page-wide !px-4 sm:!px-6">
      <PageHead eyebrow="Survey settings" title="Work & Shop Types" aside={<button type="button" className="btn btn-primary text-base" onClick={() => setAdd(true)}><Icon name="plus-lg" className="text-sm" /> Add {label}</button>} />
      <div className="tabs">{[false, true].map((s) => <button key={String(s)} type="button" aria-pressed={shop === s} className={`tab ${shop === s ? 'on' : ''}`} onClick={() => { cue('tab'); setShop(s); }}>{s ? 'Shop Types' : 'Work Types'}</button>)}<TabLine on={String(shop)} /></div>
      <Slide at={Number(shop)}><OptionTable key={label} kind={shop ? 'shopTypes' : 'workTypes'} label={label} adding={add} onAdded={() => setAdd(false)} /></Slide>
    </div>
  );
};
export const RegionsPage: React.FC = () => {
  const [add, setAdd] = useState(false);
  return (
    <div className="page-wide !px-4 sm:!px-6">
      <PageHead eyebrow="Survey settings" title="Regions" aside={<button type="button" className="btn btn-primary text-base" onClick={() => setAdd(true)}><Icon name="plus-lg" className="text-sm" /> Add Region</button>} />
      <OptionTable kind="regions" label="Region" adding={add} onAdded={() => setAdd(false)} />
    </div>
  );
};

export const SuggestionsPage: React.FC = () => {
  const { db, act, toast } = useApp();
  const [tab, setTab] = useState('Pending');
  const { loading, refresh } = useRefresh();
  const rows = db.suggestions.filter((s) => tab === 'All' || s.status === tab);
  const pager = usePager(rows);
  const set = (s: Suggestion, status: Suggestion['status'], linkedTo = '') => { act((d) => { const x = d.suggestions.find((i) => i.id === s.id); if (x) Object.assign(x, { status, linkedTo }); }, { module: 'work', action: `Suggestion ${status.toLowerCase()}`, details: s.text }); toast(`Suggestion ${status.toLowerCase()}.`); };
  return (
    <div className="page-wide !px-4 sm:!px-6">
      <PageHead eyebrow="Survey settings" title="Classification Suggestions" aside={<button type="button" className="btn btn-outline btn-icon" aria-label="Refresh" onClick={refresh}><Icon name="arrow-repeat" /></button>} />
      <div className="tabs mb-3">{['Pending', 'Resolved', 'Dismissed', 'All'].map((t) => <button key={t} type="button" aria-pressed={tab === t} className={`tab ${tab === t ? 'on' : ''}`} onClick={() => { cue('tab'); setTab(t); refresh(); }}>{t}</button>)}<TabLine on={tab} /></div>
      <Slide at={['Pending', 'Resolved', 'Dismissed', 'All'].indexOf(tab)}>
      {loading ? <Skeleton label="Loading suggestions" /> : (
        <>
          <div style={{ background: 'var(--surface)' }}><DataTable rows={pager.rows} empty={<p>No suggestions found</p>} columns={[{ key: 't', label: 'Suggested Text', text: (s) => s.text }, { key: 'c', label: 'Classification', text: (s) => s.classification }, { key: 'n', label: 'Surveys', text: (s) => s.surveys }, { key: 's', label: 'Status', text: (s) => s.status }, { key: 'l', label: 'Linked To', text: (s) => s.linkedTo || '-' }]} actions={(s) => s.status === 'Pending' && <><button type="button" className="btn btn-sm btn-primary" onClick={() => set(s, 'Resolved', s.text)}>Resolve</button><button type="button" className="btn btn-sm btn-outline" onClick={() => set(s, 'Dismissed')}>Dismiss</button></>} /></div>
          <div className="mt-4"><MiniPager {...pager} /></div>
        </>
      )}
      </Slide>
    </div>
  );
};

const FILTERS = [['Surveys', 'Status', 'Pending, verified, rejected, duplicate', '/surveys'], ['Surveys', 'Survey type', 'Normal survey, shop survey', '/surveys'], ['Batches', 'Stage', 'Pending, ready, submitted, completed', '/batches'], ['Batches', 'Assignee', 'Admin ID, validator ID, surveyor ID', '/batches'], ['Users', 'Role/status', 'Admin, validator, surveyor, active, inactive', '/users/admin'], ['Rewards', 'Payment status', 'Requested, paid, failed, pending', '/payment/request'], ['Content', 'Story/announcement status', 'Pushed, pending, expired, forever', '/stories']].map(([page, name, values, to]) => ({ id: page + name, page, name, values, to }));
export const AdvancedFiltersPage: React.FC = () => {
  const [q, setQ] = useState('');
  const rows = FILTERS.filter((f) => `${f.page} ${f.name} ${f.values}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="page !px-4 sm:!px-9">
      <PageHead eyebrow="Operations" title="Advanced Filter Center" text="Checklist of key filters Super Admin needs across operational pages." />
      <input className="field mb-3 !w-60" aria-label="Search filters" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="card"><DataTable rows={rows} empty={<Empty title="No filters match" />} columns={[{ key: 'p', label: 'Page', text: () => '', cell: (f) => <Link className="hover:underline" to={f.to}>{f.page}</Link> }, { key: 'f', label: 'Filter', text: () => '', cell: (f) => <strong className="font-medium">{f.name}</strong> }, { key: 'v', label: 'Values Needed', text: (f) => f.values }, { key: 's', label: 'Status', text: () => '', cell: () => <span className="badge b-soft-amber">Standardize in page</span> }]} /></div>
    </div>
  );
};

export const AuditLogsPage: React.FC = () => {
  const { db } = useApp();
  const [q, setQ] = useState('');
  const [module, setModule] = useState('');
  const [status, setStatus] = useState('');
  const rows = db.audit.filter((a) => (!module || a.module === module) && (!status || a.status === status) && `${a.module} ${a.action} ${a.actor} ${a.details}`.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => b.at.localeCompare(a.at));
  const pager = usePager(rows);
  return (
    <div className="page !px-4 sm:!px-9">
      <PageHead eyebrow="Core control" title="Audit Logs" text="Saved activity trail for portal actions." aside={<span className="muted font-medium">{rows.length} records</span>} />
      <div className="mb-3 flex flex-wrap gap-2"><input className="field !w-56" aria-label="Search audit logs" value={q} onChange={(e) => setQ(e.target.value)} /><Select aria-label="Module" className="!w-44" value={module} onChange={setModule} options={[['', 'All modules'], ['stories', 'Stories'], ['announcements', 'Home banners'], ['notifications', 'Notifications'], ...[...new Set(db.audit.map((a) => a.module))].filter((m) => !['stories', 'announcements', 'notifications'].includes(m)).sort().map((m): [string, string] => [m, m[0].toUpperCase() + m.slice(1)])]} /><Select aria-label="Status" className="!w-40" value={status} onChange={setStatus} options={[['', 'All statuses'], 'Success', 'Sent', 'Failed']} /></div>
      <div className="card"><DataTable rows={pager.rows} empty={<Empty title="No audit records" text="Change the filters to see activity." />} columns={[{ key: 't', label: 'Time', text: (a) => us(a.at) }, { key: 'm', label: 'Module', text: (a) => a.module }, { key: 'a', label: 'Action', text: (a) => a.action }, { key: 's', label: 'Status', text: () => '', cell: (a) => <span className={`badge ${a.status === 'Failed' ? 'b-soft-red' : 'b-soft'}`}>{a.status}</span> }, { key: 'c', label: 'Actor', text: (a) => a.actor }, { key: 'd', label: 'Details', text: (a) => a.details }]} /></div>
      <Pager pager={pager} detailed />
    </div>
  );
};

const REPORTS = [['Survey Operations', 'Survey volume, pending, verified, rejected, and region quality.', '/surveys'], ['Batch Review', 'Batch stages, validation status, admin approval, and overdue review candidates.', '/batches'], ['Users', 'Admins, validators, surveyors, active status, and account creation trends.', '/users/surveyors'], ['Rewards', 'Reward settings, reward history, points, and cash liability.', '/reward-settings'], ['Revaluation', 'Revaluation requests, approval status, and rejected reasons.', '/survey/revaluation'], ['Payments', 'Manual payout request list and downloadable payout report.', '/payment/request']];
export const ReportsPage: React.FC = () => (
  <div className="page !px-4 sm:!px-9">
    <PageHead eyebrow="Reports" title="Report Center" text="One place to jump into the operational reports used by Super Admin." />
    <div className="grid gap-3 md:grid-cols-3">{REPORTS.map(([name, text, to]) => <Link key={name} to={to} className="card p-3 text-[var(--accent)] underline hover:border-[var(--accent)] dark:text-[var(--accent)]"><strong className="font-medium">{name}</strong><span className="block">{text}</span></Link>)}</div>
  </div>
);

export const LoginHistoryPage: React.FC = () => {
  const { db, act, toast, user, signOut } = useApp();
  const none = { q: '', role: '', status: '', from: '', to: '' };
  const [draft, setDraft] = useState(none);
  const [f, setF] = useState(none);
  const [end, setEnd] = useState('');
  const { loading, refresh } = useRefresh();
  const rows = db.logins.filter((l) => (!f.role || l.role === f.role) && (!f.status || (f.status === 'ok') === l.ok) && inRange(l.at, f.from, f.to) && `${l.user} ${l.userId} ${l.ip} ${l.device}`.toLowerCase().includes(f.q.trim().toLowerCase())).sort((a, b) => b.at.localeCompare(a.at));
  const pager = usePager(rows);
  const active = db.logins.filter((l) => l.session === 'Session');
  const ending = active.find((l) => l.id === end);
  return (
    <div className="page-wide !px-4 sm:!px-6">
      <PageHead eyebrow="System" title="Login History" text="Review admin panel sign-ins, failed attempts, and currently active sessions." aside={<span className="muted font-medium">{active.length} active sessions</span>} />
      <div className="mb-3 grid grid-cols-2 gap-2.5 lg:grid-cols-4">{([['Active sessions', active.length], ['Successful logins', rows.filter((l) => l.ok).length], ['Failed attempts', rows.filter((l) => !l.ok).length], ['Matching history', rows.length]] as const).map(([k, v]) => <div key={k} className="stat"><p className="muted text-sm">{k}</p><p className="text-2xl font-medium">{v}</p></div>)}</div>
      <form className="panel mb-3 grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr_1fr_auto]" onSubmit={(e) => { e.preventDefault(); setF(draft); refresh(); }}>
        <Field label="Search"><input className="field" placeholder="Email, ID, IP, device" value={draft.q} onChange={(e) => setDraft({ ...draft, q: e.target.value })} /></Field><Field label="Role"><Select value={draft.role} onChange={(role) => setDraft({ ...draft, role })} options={[['', 'All roles'], 'Super Admin', 'Admin', 'Validator']} /></Field><Field label="Status"><Select value={draft.status} onChange={(status) => setDraft({ ...draft, status })} options={[['', 'All statuses'], ['ok', 'Successful logins'], ['failed', 'Failed attempts']]} /></Field><Field label="Start date"><input type="date" className="field" value={draft.from} onChange={(e) => setDraft({ ...draft, from: e.target.value })} /></Field><Field label="End date"><input type="date" className="field" value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} /></Field><button type="submit" className="btn btn-primary px-7">Apply</button>
      </form>
      <div className="panel mb-3"><h2 className="mb-2 text-lg font-medium">Active Sessions</h2>{loading ? <Skeleton label="Loading sessions" /> : <DataTable rows={active} columns={[{ key: 'u', label: 'User', text: (l) => l.user }, { key: 'r', label: 'Role', text: (l) => l.role }, { key: 'i', label: 'User ID', text: (l) => l.userId }, { key: 't', label: 'Login Time', text: (l) => us(l.at) }, { key: 'p', label: 'IP', text: (l) => l.ip }, { key: 'd', label: 'Device', text: (l) => l.device }]} actions={(l) => <button type="button" className="btn btn-sm btn-outline-danger !py-1" onClick={() => setEnd(l.id)}>Force Logout</button>} />}</div>
      <div className="panel"><h2 className="mb-2 text-lg font-medium">Login History</h2>{loading ? <Skeleton label="Loading history" /> : <><DataTable rows={pager.rows} empty={<Empty title="No sign-ins match" />} columns={[{ key: 's', label: 'Status', text: () => '', cell: (l) => <span className={`badge ${l.ok ? 'b-green' : 'b-red'}`}>{l.ok ? 'SUCCESS' : 'FAILED'}</span> }, { key: 'u', label: 'User', text: (l) => l.user }, { key: 'r', label: 'Role', text: (l) => l.role }, { key: 'e', label: 'Session', text: () => '', cell: (l) => (l.session ? <span className={`badge ${l.session === 'Session' ? 'b-green' : 'b-grey'}`}>{l.session}</span> : '-') }, { key: 'i', label: 'User ID', text: (l) => l.userId || '-' }, { key: 't', label: 'Login Time', text: (l) => us(l.at) }, { key: 'p', label: 'IP', text: (l) => l.ip }, { key: 'd', label: 'Device', text: (l) => l.device }, { key: 'f', label: 'Failure Reason', text: (l) => l.reason || '-' }]} /><Pager pager={pager} /></>}</div>
      {ending && <Confirm danger text={ending.userId === user?.id ? 'This is your own session. End it and sign out now?' : `End the session of ${ending.user}?`} yes="Force Logout" onYes={() => { if (ending.userId === user?.id) return signOut(); act((d) => { const x = d.logins.find((l) => l.id === ending.id); if (x) x.session = 'Revoked'; }, { module: 'auth', action: 'Force logout', details: ending.user }); toast('Session ended.'); setEnd(''); }} onClose={() => setEnd('')} />}
    </div>
  );
};
