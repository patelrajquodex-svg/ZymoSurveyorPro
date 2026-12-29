import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SUPER_ADMINS } from '../auth/superAdmins';
import { useRefresh } from '../components/dashboard';
import { usePager } from '../components/table';
import { Confirm, Empty, Field, FileField, Icon, Modal, PageHead, Select, ticketBadge } from '../components/ui';
import { dmyTime, findPerson, fullName, newId, nowIso, toIso } from '../data/model';
import type { Database, Ticket, TicketPriority, TicketStatus } from '../data/types';
import { useKeys } from '../keys';
import { useApp, useUser } from '../store/AppContext';
import { ring } from './BatchDetailsPage';
import { Skeleton } from '../components/Live';

const CATEGORIES = ['General', 'Account and login', 'Profile', 'Surveys and batches', 'Shop duplicates', 'Rewards and wallet', 'Technical issue', 'Other'];
const STATUSES: TicketStatus[] = ['Open', 'In progress', 'Pending', 'Resolved', 'Closed'];
const PRIORITIES: TicketPriority[] = ['Low', 'Medium', 'High', 'Urgent'];
const priorityBadge = (p: string) => `badge ${p === 'Urgent' ? 'b-red' : p === 'High' ? 'b-amber' : p === 'Low' ? 'b-grey' : 'b-blue'}`;
const minutes = (from: string, to: string) => Math.max(0, Math.round((Date.parse(to) - Date.parse(from)) / 60000));
const emailOf = (db: Database, id: string) => SUPER_ADMINS.find((a) => a.id === id)?.email ?? findPerson(db, id)?.email ?? '';
const nameOf = (db: Database, id: string) => { const a = SUPER_ADMINS.find((x) => x.id === id); return a ? `${a.first} ${a.last}` : fullName(findPerson(db, id)); };

const RaiseForm: React.FC<{ onDone: (id?: string) => void }> = ({ onDone }) => {
  const { act, toast } = useApp();
  const user = useUser();
  const [f, setF] = useState({ category: 'General', subject: '', message: '', image: '' });
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const id = newId('TK');
    const at = nowIso();
    const text = f.message.trim();
    act((d) => {
      d.tickets.unshift({
        id, subject: f.subject.trim(), text, category: f.category, status: 'Open', priority: 'Medium', userId: user.id, userName: user.name, email: user.email, staff: user.roleLabel, source: 'Admin Panel', assignedTo: '',
        createdAt: at, updatedAt: at, resolvedAt: '', workingMinutes: 0, reopened: false, deleted: false,
        messages: [{ id: newId('MS', 8), staff: false, author: `${user.roleLabel}: ${user.name}`, via: 'Admin Panel', text, at, image: f.image || undefined }],
        history: [{ action: 'Created', by: user.email, at, status: 'Created to Open', assigned: '', note: '' }],
      });
      ring(d, 'super_admin', 'New support ticket', `${id}: ${f.subject.trim()}`);
    }, { module: 'support', action: 'Create ticket', details: id });
    toast(`Ticket ${id} created.`);
    onDone(id);
  };
  return (
    <form onSubmit={submit} className="rule mb-4 space-y-3 py-4">
      <Field label="Category"><Select value={f.category} onChange={(category) => setF({ ...f, category })} options={CATEGORIES} /></Field>
      <Field label="Subject"><input className="field" maxLength={150} value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} /></Field>
      <Field label="Message"><textarea className="field" rows={2} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></Field>
      <div><Field label="Attach an image (optional)"><FileField onData={(image) => setF((x) => ({ ...x, image }))} /></Field><p className="muted mt-1 text-sm">JPG, PNG or WebP, up to 5 MB.</p></div>
      <button type="submit" className="btn btn-primary" disabled={!f.subject.trim() || !f.message.trim()}>Create ticket</button>
      <button type="button" className="btn" onClick={() => onDone()}>Cancel</button>
    </form>
  );
};

const Composer: React.FC<{ title: string; hint: string; fileHint: string; button: string; tone: string; disabled: boolean; onSend: (text: string, image: string) => void }> = ({ title, hint, fileHint, button, tone, disabled, onSend }) => {
  const [text, setText] = useState('');
  const [image, setImage] = useState('');
  const [round, setRound] = useState(0);
  return (
    <div className="card p-3">
      <label className="block">{title}<textarea className="field mt-1.5" rows={3} placeholder={hint} disabled={disabled} value={text} onChange={(e) => setText(e.target.value)} /></label>
      <div className="mt-2"><FileField key={round} label={`${title} image`} disabled={disabled} onData={setImage} /></div>
      <p className="muted mt-1 text-sm">{fileHint}</p>
      <div className="mt-2 text-right"><button type="button" className={`btn ${tone}`} disabled={disabled || (!text.trim() && !image)} onClick={() => { onSend(text.trim(), image); setText(''); setImage(''); setRound(round + 1); }}>{button}</button></div>
    </div>
  );
};

const Detail: React.FC<{ ticket: Ticket }> = ({ ticket: t }) => {
  const { db, act, toast } = useApp();
  const user = useUser();
  const isSuper = user.role === 'super_admin';
  const own = t.userId === user.id;
  const manage = !t.deleted && (isSuper || t.assignedTo === user.id || (!t.assignedTo && !own));
  const canReply = !t.deleted && t.status !== 'Closed' && (manage || own);
  const [form, setForm] = useState({ status: t.status, priority: t.priority, category: t.category, assignedTo: t.assignedTo, note: '' });
  const [remove, setRemove] = useState(false);
  const [zoom, setZoom] = useState('');
  const staffOptions: [string, string][] = [['', 'Unassigned'], [user.id, 'Me'], ...SUPER_ADMINS.filter((a) => a.id !== user.id).map((a): [string, string] => [a.id, `${a.first} ${a.last}`]), ...db.people.filter((p) => p.role !== 'Surveyor' && p.active && p.id !== user.id && p.id !== t.userId).map((p): [string, string] => [p.id, fullName(p)])];

  const change = (fn: (x: Ticket, d: Database, at: string) => void, action: string) => act((d) => {
    const x = d.tickets.find((i) => i.id === t.id);
    if (!x) return;
    const at = nowIso();
    fn(x, d, at);
    x.updatedAt = at;
  }, { module: 'support', action, details: t.id });

  const update = () => {
    if (form.status === 'Resolved' && t.status !== 'Resolved' && !form.note.trim()) return toast('Add a resolution before marking the ticket as resolved.', 'error');
    change((x, d, at) => {
      const moved = x.status !== form.status;
      x.history.unshift({ action: 'Ticket updated', by: user.email, at, status: moved ? `${x.status} to ${form.status}` : x.status, assigned: emailOf(d, isSuper ? form.assignedTo : x.assignedTo || user.id), note: form.note.trim() });
      if (moved && form.status === 'Resolved') { x.resolvedAt = at; x.workingMinutes = minutes(x.createdAt, at); }
      if (moved && ['Resolved', 'Closed'].includes(x.status) && !['Resolved', 'Closed'].includes(form.status)) x.reopened = true;
      if (isSuper && form.assignedTo !== x.assignedTo) { x.assignedTo = form.assignedTo; if (form.assignedTo && form.assignedTo !== user.id) ring(d, form.assignedTo, 'Ticket assigned to you', `${x.id}: ${x.subject}`); }
      if (!x.assignedTo) x.assignedTo = user.id;
      x.status = form.status; x.priority = form.priority; x.category = form.category;
      if (form.note.trim()) x.messages.unshift({ id: newId('MS', 8), staff: true, author: `Support team: ${user.name}`, via: 'Admin Panel', text: form.note.trim(), at });
      if (x.staff && x.userId !== user.id) ring(d, x.userId, `Ticket ${form.status.toLowerCase()}`, `${x.id}: ${form.note.trim() || x.subject}`);
    }, 'Update ticket');
    setForm({ ...form, note: '' });
    toast('Ticket updated.');
  };
  const send = (internal: boolean) => (text: string, image: string) => {
    change((x, d, at) => {
      const asRequester = own && !manage;
      x.messages.unshift({ id: newId('MS', 8), staff: !asRequester, author: asRequester ? `${user.roleLabel}: ${user.name}` : `Support team: ${user.name}`, via: 'Admin Panel', text, at, image: image || undefined, internal });
      x.history.unshift({ action: internal ? 'Internal note' : asRequester ? 'Reply' : 'Comment', by: user.email, at, status: x.status, assigned: emailOf(d, x.assignedTo), note: text });
      if (asRequester) ring(d, x.assignedTo || 'super_admin', 'New reply from requester', `${x.id}: ${text}`);
      else if (!internal && x.staff) ring(d, x.userId, 'New reply from support', `${x.id}: ${text}`);
    }, internal ? 'Internal note' : 'Reply to ticket');
    toast(internal ? 'Internal note added.' : 'Reply sent.');
  };
  const visible = t.messages.filter((m) => !m.internal || manage);
  const latestReply = t.messages.find((m) => !m.internal);
  const deadline = t.status === 'Resolved' && t.resolvedAt ? dmyTime(toIso(new Date(Date.parse(t.resolvedAt) + 48 * 3600e3))) : '';
  const box = 'card px-3 py-2';

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-3 pb-3" style={{ borderBottom: '1px solid var(--line)' }}>
        <div className="min-w-0"><p className="muted text-sm">Ticket</p><h2 className="id text-xl font-medium">{t.id}</h2><p className="text-lg">{t.subject}</p>{t.staff && <span className="badge b-blue">Raised by internal staff · {t.staff}</span>}</div>
        <div className="flex flex-col items-end gap-2"><span className={ticketBadge(t.status)}>{t.status}</span><span className={`${priorityBadge(t.priority)} uppercase`}>{t.priority}</span>
          {isSuper && (t.deleted ? <button type="button" className="btn btn-sm btn-primary !py-1" onClick={() => { change((x) => { x.deleted = false; }, 'Restore ticket'); toast('Ticket restored.'); }}>Restore ticket</button> : <button type="button" className="btn btn-sm btn-outline-danger !py-1" onClick={() => setRemove(true)}><Icon name="trash" /> Delete ticket</button>)}
        </div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className={box}><p className="muted text-sm">User</p><p className="font-medium">{t.userName}</p></div>
        <div className={box}><p className="muted text-sm">Zymo ID</p><p className="break-all font-medium">{t.userId}</p></div>
        <div className={box}><p className="muted text-sm">Email</p><p className="break-all font-medium">{t.email}</p></div>
        <div className={box}><Field label="Category"><Select disabled={!manage} value={form.category} onChange={(category) => setForm({ ...form, category })} options={CATEGORIES} /></Field></div>
        <div className={box}><p className="muted text-sm">Created</p><p className="font-medium">{dmyTime(t.createdAt)}</p></div>
        <div className={box}><p className="muted text-sm">Last updated</p><p className="font-medium">{dmyTime(t.updatedAt)}</p></div>
      </div>
      <div className="card px-3 py-2.5" style={{ background: 'var(--surface-2)' }}><p className="muted text-sm">Original request</p><p className="whitespace-pre-line">{t.text}</p></div>
      <div className="card space-y-3 p-3">
        <h3 className="font-medium">Ticket controls</h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Status"><Select disabled={!manage} value={form.status} onChange={(v) => setForm({ ...form, status: v as TicketStatus })} options={STATUSES} /></Field>
          <Field label="Priority"><Select disabled={!manage} value={form.priority} onChange={(v) => setForm({ ...form, priority: v as TicketPriority })} options={PRIORITIES} /></Field>
          {isSuper ? <Field label="Assigned To"><Select disabled={!manage} value={form.assignedTo} onChange={(assignedTo) => setForm({ ...form, assignedTo })} options={staffOptions} /></Field> : <div><p className="label">Assigned To</p><p>{t.assignedTo ? nameOf(db, t.assignedTo) : 'Unassigned'}</p></div>}
        </div>
        <Field label="Action reason / resolution"><textarea className="field" rows={2} disabled={!manage} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></Field>
        <div className="text-right"><button type="button" className="btn btn-primary" disabled={!manage} onClick={update}>Update</button></div>
        {deadline && <p className="text-sm">Confirmation deadline: {deadline}</p>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Composer title={own && !manage ? 'Reply to support' : t.staff ? 'Reply to staff member' : 'Reply to surveyor'} hint="This reply will appear in the requester's ticket conversation in the app and admin panel." fileHint="Optional image, up to 5 MB." button="Send reply" tone="btn-primary" disabled={!canReply} onSend={send(false)} />
        <Composer title="Internal note" hint="Only admin/support team can see this note." fileHint="Staff-only image, up to 5 MB." button="Add Internal Note" tone="btn-secondary" disabled={!canReply || !manage} onSend={send(true)} />
      </div>
      {latestReply && <div className="rounded-md px-3 py-2.5" style={{ background: 'var(--chip)' }}><p className="muted text-sm">Latest reply in the ticket conversation</p><p className="font-medium">{latestReply.text || 'Image'}</p></div>}
      <h3 className="font-medium">Conversation timeline</h3>
      {visible.map((m) => (
        <div key={m.id} className="rounded-md px-3 py-2.5" style={{ background: m.staff ? 'var(--tint-strong)' : 'var(--chip)' }}>
          <div className="flex justify-between gap-3"><strong className="font-medium">{m.author}{m.internal && <span className="badge b-grey ml-2">Internal note</span>}</strong><span className="muted text-sm">{dmyTime(m.at)}</span></div>
          {m.via && <p className="muted text-sm">Sent from {m.via}</p>}
          {m.text && <p className="mt-1 whitespace-pre-line break-words"><strong className="font-medium">Message:</strong> {m.text}</p>}
          {m.image && <button type="button" className="mt-2" aria-label="Open attached image" onClick={() => setZoom(m.image ?? '')}><img src={m.image} alt="Attachment" className="h-20 w-28 rounded-md object-cover" /></button>}
        </div>
      ))}
      <div className="rule pt-3">
        <h3 className="font-medium">History</h3>
        <p className="mt-1">Working time: {t.workingMinutes} min</p>
        {t.resolvedAt && <p className="mt-1">Created to latest resolution: {minutes(t.createdAt, t.resolvedAt)} min</p>}
        {t.history.map((h, i) => <div key={`${h.at}-${i}`} className="mt-2 break-words pb-2 text-sm" style={{ borderBottom: '1px solid var(--line)' }}><p><strong className="font-medium">{h.action}</strong> / {h.by} / {dmyTime(h.at)}</p><p>{h.status}</p>{h.assigned && <p>Assigned to: {h.assigned}</p>}{h.note && <p>{h.note}</p>}</div>)}
      </div>
      {remove && <Confirm danger text="Delete this ticket? You can restore it from Deleted tickets." yes="Delete" onYes={() => { change((x) => { x.deleted = true; }, 'Delete ticket'); toast('Ticket deleted.', 'success', () => { change((x) => { x.deleted = false; }, 'Restore ticket'); toast('Ticket restored.'); }); setRemove(false); }} onClose={() => setRemove(false)} />}
      {zoom && <Modal wide title="Attachment" onClose={() => setZoom('')}><img src={zoom} alt="Attachment" className="w-full" /></Modal>}
    </div>
  );
};

export const SupportTicketsPage: React.FC = () => {
  const { db } = useApp();
  const user = useUser();
  const isSuper = user.role === 'super_admin';
  const [params, setParams] = useSearchParams();
  const scopes: [string, string][] = isSuper ? [['all', 'All tickets'], ['surveyors', 'Surveyor tickets'], ['internal', 'Internal staff tickets'], ['deleted', 'Deleted tickets']] : [['queue', 'Support queue'], ['mine', 'My tickets']];
  const scope = params.get('scope') ?? scopes[0][0];
  const [draft, setDraft] = useState({ q: '', status: params.get('status') ?? '', priority: '', category: '' });
  const [applied, setApplied] = useState(draft);
  const [assign, setAssign] = useState(params.get('assigned') ?? '');
  const [history, setHistory] = useState(params.get('history') ?? '');
  const [raise, setRaise] = useState(false);
  const [selected, setSelected] = useState('');
  const wanted = params.get('ticket') ?? '';
  const { loading, refresh } = useRefresh();
  useKeys([{ keys: 'n', label: 'Raise a ticket', run: scope === 'deleted' ? undefined : () => setRaise(true) }]);

  const inScope = (t: Ticket) => {
    if (scope === 'deleted') return t.deleted;
    if (t.deleted) return false;
    if (scope === 'mine') return t.userId === user.id;
    if (scope === 'queue' || scope === 'surveyors') return !t.staff;
    return scope !== 'internal' || !!t.staff;
  };
  const q = applied.q.trim().toLowerCase();
  const rows = db.tickets
    .filter((t) => inScope(t) && (!applied.status || t.status === applied.status) && (!applied.priority || t.priority === applied.priority) && (!applied.category || t.category === applied.category))
    .filter((t) => (!assign || (assign === 'me' ? t.assignedTo === user.id : !t.assignedTo)) && (!history || t.reopened))
    .filter((t) => [t.id, t.email, t.userName, t.subject].some((x) => x.toLowerCase().includes(q)))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const pager = usePager(rows);
  const current = pager.rows.find((t) => t.id === (selected || wanted)) ?? pager.rows[0];

  return (
    <div className="page !px-4 sm:!px-9">
      <PageHead eyebrow="Operations" title="Support Tickets" text="Review support requests from the app and admin panel, update status, and add replies." aside={<span className="muted font-medium">{rows.length} tickets</span>} />
      <div data-tabs="" className="mb-3 flex flex-wrap gap-2">{scopes.map(([k, label]) => <button key={k} type="button" aria-pressed={scope === k} className={`btn btn-outline ${scope === k ? 'on' : ''}`} onClick={() => { setParams({ scope: k }); setSelected(''); refresh(); }}>{label}</button>)}</div>
      <form className="panel mb-3 grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1.5fr_auto]" onSubmit={(e) => { e.preventDefault(); setApplied(draft); pager.setPage(1); }}>
        <Field label="Search"><input className="field" placeholder="Search ticket ID, email, name or subject" value={draft.q} onChange={(e) => setDraft({ ...draft, q: e.target.value })} /></Field>
        <Field label="Status"><Select value={draft.status} onChange={(status) => setDraft({ ...draft, status })} options={[['', 'All statuses'], ...STATUSES.map((s): [string, string] => [s, s])]} /></Field>
        <Field label="Priority"><Select value={draft.priority} onChange={(priority) => setDraft({ ...draft, priority })} options={[['', 'All priorities'], ...PRIORITIES.map((s): [string, string] => [s, s])]} /></Field>
        <Field label="Category"><Select value={draft.category} onChange={(category) => setDraft({ ...draft, category })} options={[['', 'All categories'], ...CATEGORIES.map((s): [string, string] => [s, s])]} /></Field>
        <button type="submit" className="btn btn-primary px-6">Apply</button>
      </form>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Select aria-label="Assignment" className="!w-52" value={assign} onChange={setAssign} options={[['', 'All assignments'], ['me', 'Assigned to me'], ['none', 'Unassigned']]} />
        <Select aria-label="Ticket history" className="!w-52" value={history} onChange={setHistory} options={[['', 'All ticket histories'], ['reopened', 'Reopened at least once']]} />
        {scope !== 'deleted' && <button type="button" className="btn btn-primary" data-magnet="" aria-expanded={raise} onClick={() => setRaise(!raise)}><span data-lean="" className="inline-flex items-center gap-2"><Icon name="plus-lg" className="text-sm" /> Raise ticket</span></button>}
        <button type="button" className="btn btn-outline" disabled={pager.page <= 1} onClick={() => pager.setPage(pager.page - 1)}>Previous</button>
        <span>Page {pager.page} of {pager.pages}</span>
        <button type="button" className="btn btn-outline" disabled={pager.page >= pager.pages} onClick={() => pager.setPage(pager.page + 1)}>Next</button>
      </div>
      {raise && <RaiseForm onDone={(id) => { setRaise(false); if (id) { setParams({ scope: isSuper ? 'internal' : 'mine' }); setSelected(id); } }} />}
      <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,2.8fr)]">
        <div className="panel space-y-2 !p-3">
          {loading ? <Skeleton label="Loading tickets" /> : pager.rows.length === 0 ? <Empty title="No support tickets" text={scope === 'deleted' ? 'No deleted tickets match these filters.' : 'No tickets match these filters.'} /> : pager.rows.map((t) => (
            <button key={t.id} type="button" className={`row-card !border-l ${t === current ? 'on !bg-[var(--tint-strong)]' : ''}`} onClick={() => setSelected(t.id)}>
              <span className="flex justify-between gap-2"><strong className="font-semibold">{t.subject}</strong><span className={ticketBadge(t.status)}>{t.status}</span></span>
              <span className="muted block break-words text-sm">{t.id} - {t.userName} {t.staff && <span className="badge b-blue">Raised by internal staff · {t.staff}</span>} <span className="badge b-grey">Raised from {t.source}</span></span>
              <span className="mt-1 block truncate text-sm">{t.text}</span>
              <span className="mt-1 flex justify-between"><span className={`${priorityBadge(t.priority)} uppercase`}>{t.priority}</span><span className="muted text-sm">{dmyTime(t.updatedAt)}</span></span>
            </button>
          ))}
        </div>
        <div className="panel !p-3">{current && !loading ? <Detail key={current.id} ticket={current} /> : <Empty title="Select a ticket" text="Ticket details will appear here." />}</div>
      </div>
    </div>
  );
};
