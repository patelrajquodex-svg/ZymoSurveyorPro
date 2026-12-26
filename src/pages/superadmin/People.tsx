import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ColumnsMenu, DataTable, DateFilter, ExportMenu, useCsv, MiniPager, Pager, useColumns, useDateFilter, usePager } from '../../components/table';
import type { Column } from '../../components/table';
import { RefreshButton } from '../../components/dashboard';
import { Confirm, Empty, Field, Icon, Info, Modal, PageHead, Select } from '../../components/ui';
import { SaveLabel } from '../../components/Touch';
import { dmy, findPerson, fullName, nowIso, us } from '../../data/model';
import type { Person, PersonRole } from '../../data/types';
import { useApp, useUser } from '../../store/AppContext';
import { SelectionBar, Typing, useSelection } from '../../components/Live';

const PATH: Record<PersonRole, string> = { Admin: 'admin', Validator: 'validators', Surveyor: 'surveyors' };
const PREFIX: Record<string, string> = { Admin: 'AD', Validator: 'VD' };
const upiBadge = (s: string) => `badge ${s === 'APPROVED' ? 'b-soft' : s === 'REJECTED' ? 'b-soft-red' : 'b-soft-amber'}`;
const validEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const validMobile = (v: string) => !v || /^\d{10}$/.test(v);

const STAFF: Column<Person>[] = [
  { key: 'id', label: 'Zymo ID', text: (p) => p.id },
  { key: 'name', label: 'Name', text: (p) => fullName(p) },
  { key: 'mobile', label: 'Mobile No', text: (p) => p.mobile },
  { key: 'email', label: 'Email', text: (p) => p.email },
  { key: 'status', label: 'Status', text: (p) => (p.active ? 'Active' : 'Inactive') },
  { key: 'created', label: 'Created At', text: (p) => dmy(p.createdAt) },
];
const SURVEYOR: Column<Person>[] = [
  { key: 'id', label: 'Zymo ID', text: (p) => p.id },
  { key: 'name', label: 'Name', text: (p) => fullName(p) },
  { key: 'email', label: 'Email', text: (p) => p.email },
  { key: 'source', label: 'Login Source', text: (p) => p.loginSource, cell: (p) => (p.loginSource === 'N/A' ? 'N/A' : <span title={p.loginSource === 'google' ? 'Google' : 'Email'}><Icon name={p.loginSource === 'google' ? 'google' : 'envelope'} /><span className="sr-only">{p.loginSource}</span></span>) },
  { key: 'upi', label: 'UPI ID', text: (p) => p.upi },
  { key: 'upiStatus', label: 'UPI ID Status', text: (p) => p.upiStatus, cell: (p) => <span className={upiBadge(p.upiStatus)}>{p.upiStatus}</span> },
  { key: 'created', label: 'Created At', text: (p) => dmy(p.createdAt) },
];

const AddModal: React.FC<{ role: 'Admin' | 'Validator'; onClose: () => void }> = ({ role, onClose }) => {
  const { db, act, toast } = useApp();
  const [f, setF] = useState({ first: '', last: '', email: '', mobile: '' });
  const taken = db.people.some((p) => p.role !== 'Surveyor' && p.email.toLowerCase() === f.email.trim().toLowerCase());
  const ok = f.first.trim() && validEmail(f.email.trim()) && validMobile(f.mobile) && !taken;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ok) return;
    const max = Math.max(0, ...db.people.filter((p) => p.role === role).map((p) => Number(p.id.split('-')[1])));
    const id = `${PREFIX[role]}-${String(max + 1).padStart(5, '0')}`;
    const at = nowIso();
    act((d) => { d.people.push({ id, role, first: f.first.trim(), last: f.last.trim(), email: f.email.trim().toLowerCase(), mobile: f.mobile, upi: '', upiStatus: 'PENDING', loginSource: 'email', active: true, restrictions: [], restrictionReason: '', createdAt: at, updatedAt: at, lastLogin: '', avatar: '', history: [] }); }, { module: 'users', action: `Add ${role.toLowerCase()}`, details: id });
    toast(`${role} ${id} added.`);
    onClose();
  };
  return (
    <Modal title={`Add ${role}`} onClose={onClose} footer={<><button type="button" className="btn btn-outline" onClick={onClose}>Close</button><button type="submit" form="add-person" className="btn btn-primary" disabled={!ok}>Submit</button></>}>
      <form id="add-person" className="space-y-3" onSubmit={submit}>
        <Field label="First Name"><input className="field" value={f.first} onChange={(e) => setF({ ...f, first: e.target.value })} /></Field>
        <Field label="Last Name"><input className="field" value={f.last} onChange={(e) => setF({ ...f, last: e.target.value })} /></Field>
        <Field label="Email"><input type="email" className="field" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <Typing value={f.email} ok={validEmail(f.email.trim()) && !taken} good="This email is free to use" hint="Looks like name@company.com" bad={taken ? 'This email already belongs to another account.' : ''} />
        <Field label="Mobile (10 digits)"><input className="field" inputMode="numeric" value={f.mobile} onChange={(e) => setF({ ...f, mobile: e.target.value.replace(/\D/g, '').slice(0, 10) })} /></Field>
        <Typing value={f.mobile} ok={validMobile(f.mobile)} good="Number complete" hint={f.mobile ? `${f.mobile.length} of 10 digits` : 'Digits only'} />
        <p className="muted text-sm">A password can be set once the backend is connected.</p>
      </form>
    </Modal>
  );
};

export const PeoplePage: React.FC<{ role: PersonRole }> = ({ role }) => {
  const { db, act, toast } = useApp();
  const surveyor = role === 'Surveyor';
  const [query, setQuery] = useState('');
  const [add, setAdd] = useState(false);
  const [toggle, setToggle] = useState<Person | null>(null);
  const [upi, setUpi] = useState<Person | null>(null);
  const dates = useDateFilter();
  const columns = useColumns(surveyor ? SURVEYOR : STAFF);
  const q = query.trim().toLowerCase();
  const rows = db.people.filter((p) => p.role === role && dates.test(p.createdAt) && [p.id, fullName(p), p.email, p.mobile].some((t) => t.toLowerCase().includes(q)));
  const pager = usePager(rows);
  const setStatus = (p: Person) => {
    act((d) => { const x = findPerson(d, p.id); if (x) { x.active = !p.active; x.updatedAt = nowIso(); } }, { module: 'users', action: p.active ? 'Deactivate user' : 'Activate user', details: p.id });
    toast(`${fullName(p)} ${p.active ? 'deactivated' : 'activated'}.`);
    setToggle(null);
  };
  const review = (status: 'APPROVED' | 'REJECTED') => {
    if (!upi) return;
    act((d) => { const x = findPerson(d, upi.id); if (x) x.upiStatus = status; }, { module: 'users', action: `UPI ${status.toLowerCase()}`, details: upi.id });
    toast(`UPI ${status.toLowerCase()}.`);
    setUpi(null);
  };
  const plural = `${role.toLowerCase()}s`;
  const selection = useSelection(rows);
  const csv = useCsv(plural, columns.shown);
  return (
    <div className="page-wide !px-4 sm:!px-6">
      <h1 className="sr-only">{role === 'Admin' ? 'Admins' : `${role}s`}</h1>
      <div className="panel">
        <div className="mb-4 flex flex-wrap items-center gap-2.5">
          <input className="field !w-64 shadow-md" aria-label={`Search ${plural}`} placeholder={`Search ${plural}`} value={query} onChange={(e) => setQuery(e.target.value)} />
          <DateFilter filter={dates} />
          <span className="ml-auto flex flex-wrap gap-2"><ColumnsMenu columns={columns} /><ExportMenu name={plural} columns={columns.shown} page={pager.rows} all={rows} />{!surveyor && <button type="button" className="btn btn-primary" onClick={() => setAdd(true)}>Add {role}</button>}</span>
        </div>
        <DataTable select={selection} columns={columns.shown} rows={pager.rows} actions={(p) => (
          <>
            <Link to={`/users/${PATH[role]}/${p.id}`} className="btn btn-sm btn-light !py-1 !text-[var(--accent)]">View</Link>
            {surveyor ? p.upiStatus === 'PENDING' && <button type="button" className="btn btn-sm btn-primary !py-1" onClick={() => setUpi(p)}>Review UPI</button> : <button type="button" className={`btn btn-sm btn-light !py-1 ${p.active ? '!text-[var(--danger)]' : ''}`} onClick={() => setToggle(p)}>{p.active ? 'Deactivate' : 'Activate'}</button>}
          </>
        )} />
        <Pager pager={pager} />
        <SelectionBar selection={selection} name={(id) => { const r = rows.find((x) => x.id === id); return r ? fullName(r) : id; }} one={(id) => <Link to={`/users/${PATH[role]}/${id}`}><Icon name="person" /> View</Link>}>
          <button type="button" onClick={() => csv(rows.filter((r) => selection.has(r.id)), 'selected')}><Icon name="cloud-download" /> Export</button>
        </SelectionBar>
      </div>
      {add && !surveyor && <AddModal role={role} onClose={() => setAdd(false)} />}
      {toggle && <Confirm danger={toggle.active} text={toggle.active ? `Deactivate ${fullName(toggle)}? They will not be able to sign in.` : `Activate ${fullName(toggle)}?`} yes={toggle.active ? 'Deactivate' : 'Activate'} onYes={() => setStatus(toggle)} onClose={() => setToggle(null)} />}
      {upi && <Confirm text={upi.upi ? `Would you like to approve or reject this surveyor's UPI validation? (${upi.upi})` : "Would you like to approve or reject this surveyor's UPI validation?"} yes="Approve" no="Reject" onYes={() => (upi.upi ? review('APPROVED') : toast('This surveyor has not added a UPI ID yet.', 'error'))} onNo={() => review('REJECTED')} onClose={() => setUpi(null)} />}
    </div>
  );
};

const History: React.FC<{ person: Person }> = ({ person }) => {
  const [open, setOpen] = useState(false);
  const events = new Set(person.history.map((h) => h.at)).size;
  const pager = usePager(person.history, 25);
  return (
    <section className="mt-6">
      <div className="mb-2 flex items-center justify-between"><h2 className="text-lg font-medium">Profile history</h2><button type="button" className={`btn btn-outline ${open ? '!!bg-[var(--chip)]' : ''}`} aria-expanded={open} onClick={() => setOpen(!open)}><Icon name="clock-history" /> {open ? 'Hide' : 'Show'} history <Icon name="chevron-down" className="text-xs" /></button></div>
      {open && (
        <>
          <div className="mb-2 flex flex-wrap items-center gap-3"><span>{events} change event{events === 1 ? '' : 's'} total, {pager.rows.length} field changes on this page</span><label className="muted flex items-center gap-2 text-sm">Rows per page<select className="field !w-auto" value={pager.size} onChange={(e) => pager.setSize(Number(e.target.value))}>{[25, 50, 100].map((s) => <option key={s} value={s}>Show {s}</option>)}</select></label></div>
          <div className="table-wrap" style={{ background: 'var(--surface)' }}><table className="table"><thead><tr>{['Changed at', 'Field', 'Before', 'After', 'Changed by'].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{pager.rows.length === 0 && <tr><td colSpan={5}>No changes recorded.</td></tr>}{pager.rows.map((h, i) => <tr key={`${h.at}${h.field}${i}`}><td>{us(h.at)}</td><td>{h.field}</td><td className="muted">{h.before || '-'}</td><td className="text-[var(--accent)]">{h.after || '-'}</td><td>{h.by}</td></tr>)}</tbody></table></div>
          <div className="mt-3 flex justify-end"><MiniPager {...pager} /></div>
        </>
      )}
    </section>
  );
};

const Restrictions: React.FC<{ person: Person }> = ({ person }) => {
  const { act, toast } = useApp();
  const options = person.role === 'Surveyor' ? ['Survey submissions', 'Mobile app access'] : ['Admin panel access', 'Mobile app access'];
  const [picked, setPicked] = useState(person.restrictions);
  const [reason, setReason] = useState(person.restrictionReason);
  const changed = [...picked].sort().join() !== [...person.restrictions].sort().join();
  const save = () => {
    act((d) => { const x = findPerson(d, person.id); if (x) { x.restrictions = picked; x.restrictionReason = picked.length ? reason.trim() : ''; } }, { module: 'users', action: picked.length ? 'Restrict access' : 'Restore access', details: person.id });
    toast(picked.length ? 'Access restricted.' : 'Access restored.');
  };
  return (
    <section className="panel mt-4">
      <h2 className="mb-2 text-lg font-medium">Temporary access restrictions</h2>
      <p className="note-info mb-3">These restrictions are separate from Active/Inactive. They stay in effect until a Super Admin restores access. Blocked users can still open Support.</p>
      <div className="flex flex-wrap gap-6">{options.map((o) => <label key={o} className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={picked.includes(o)} onChange={() => setPicked(picked.includes(o) ? picked.filter((x) => x !== o) : [...picked, o])} /> {o}</label>)}</div>
      {changed && (
        <div className="mt-3 max-w-xl space-y-3">
          {picked.length > 0 && <Field label="Reason"><input className="field" value={reason} onChange={(e) => setReason(e.target.value)} /></Field>}
          <button type="button" className="btn btn-primary" disabled={picked.length > 0 && !reason.trim()} onClick={save}>{picked.length ? 'Save restrictions' : 'Restore access'}</button>
        </div>
      )}
      <p className="muted mt-3">{person.restrictions.length ? `Active: ${person.restrictions.join(', ')} - ${person.restrictionReason}` : 'No temporary restrictions are active.'}</p>
    </section>
  );
};

export const PersonPage: React.FC<{ role: PersonRole }> = ({ role }) => {
  const { id = '' } = useParams();
  const { db, act, toast } = useApp();
  const user = useUser();
  const person = db.people.find((p) => p.id === id && p.role === role);
  const [saved, setSaved] = useState(0);
  const [f, setF] = useState(() => ({ first: person?.first ?? '', last: person?.last ?? '', email: person?.email ?? '', mobile: person?.mobile ?? '', upi: person?.upi ?? '', active: person?.active ?? true }));
  const [password, setPassword] = useState(false);
  const list = `/users/${PATH[role]}`;
  if (!person) return <div className="page"><Empty title={`${role} not found`} /><Link to={list} className="btn btn-outline mt-4">Back to List</Link></div>;
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.first.trim() || !validEmail(f.email.trim())) return toast('Enter a first name and a valid email.', 'error');
    if (f.mobile !== person.mobile && !validMobile(f.mobile)) return toast('Enter a 10-digit contact number.', 'error');
    if (role !== 'Surveyor' && db.people.some((p) => p.id !== id && p.role !== 'Surveyor' && p.email.toLowerCase() === f.email.trim().toLowerCase())) return toast('This email already belongs to another account.', 'error');
    const at = nowIso();
    act((d) => {
      const x = findPerson(d, id);
      if (!x) return;
      const names = { first: 'firstName', last: 'lastName', email: 'email', mobile: 'mobile', upi: 'upiId', active: 'status' } as const;
      for (const key of Object.keys(names) as (keyof typeof names)[]) {
        const before = key === 'active' ? (x.active ? 'Active' : 'Inactive') : x[key];
        const after = key === 'active' ? (f.active ? 'Active' : 'Inactive') : f[key].trim();
        if (before !== after) x.history.unshift({ at, field: names[key], before, after, by: user.email });
      }
      if (x.upi !== f.upi.trim()) x.upiStatus = 'PENDING';
      Object.assign(x, { first: f.first.trim(), last: f.last.trim(), email: f.email.trim(), mobile: f.mobile, upi: f.upi.trim(), active: f.active, updatedAt: at });
    }, { module: 'users', action: 'Update profile', details: id });
    setSaved(saved + 1);
    toast('Profile changes saved.');
  };
  const text = (key: 'first' | 'last' | 'email' | 'mobile' | 'upi', label: string, type = 'text') => <Field label={label}><input type={type} className="field" value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} /></Field>;
  return (
    <div className="page-wide !px-4 sm:!px-6">
      <form className="panel !p-0" onSubmit={save}>
        <h1 className="py-4 text-center text-2xl font-medium">{role} Details</h1>
        <div className="rule grid gap-4 p-4 md:grid-cols-2">
          {text('first', 'First Name')}{text('last', 'Last Name')}{text('email', 'Email', 'email')}{text('mobile', 'Contact Number', 'tel')}{text('upi', 'UPI ID')}
          <fieldset><legend className="label">Status</legend><div className="flex gap-6 pt-1">{[true, false].map((v) => <label key={String(v)} className="flex cursor-pointer items-center gap-2"><input type="radio" name="status" checked={f.active === v} onChange={() => setF({ ...f, active: v })} /> {v ? 'Active' : 'Inactive'}</label>)}</div></fieldset>
          <div className="text-right md:col-span-2"><button type="submit" className="btn btn-primary"><SaveLabel idle="Save profile changes" count={saved} /></button></div>
        </div>
        <div className="rule flex justify-center gap-2 py-3" style={{ background: 'var(--surface-2)' }}><Link to={list} className="btn btn-secondary">Back to List</Link><button type="button" className="btn btn-purple" onClick={() => setPassword(true)}><Icon name="lock" /> Change Password</button></div>
      </form>
      <History person={person} />
      <Restrictions key={person.restrictions.join()} person={person} />
      {password && <Info title="Change Password" text="Passwords need the backend, which is not connected to this portal yet. Nothing has been changed." onClose={() => setPassword(false)} />}
    </div>
  );
};

export const RestrictedAccessPage: React.FC = () => {
  const { db } = useApp();
  const [role, setRole] = useState('');
  const all = db.people.filter((p) => p.restrictions.length > 0);
  const rows = all.filter((p) => !role || p.role === role);
  return (
    <div className="page-wide !px-4 sm:!px-6">
      <PageHead eyebrow="People" title="Restricted Access" text="See who has temporary access restrictions, why they were applied, and restore access from their profile." aside={<span className="muted font-medium">{all.length} active restrictions</span>} />
      <div className="panel">
        <div className="mb-3 flex items-end justify-between gap-3"><Field label="Filter by role" className="w-60"><Select value={role} onChange={setRole} options={[['', 'All roles'], ['Surveyor', 'Surveyors'], ['Admin', 'Admins'], ['Validator', 'Validators']]} /></Field><RefreshButton label="Refresh" onRefresh={() => setRole('')} /></div>
        {rows.length === 0 ? <p className="muted">No temporary access restrictions are active.</p> : <DataTable rows={rows} columns={[{ key: 'i', label: 'Zymo ID', text: (p) => p.id }, { key: 'n', label: 'Name', text: (p) => fullName(p) }, { key: 'r', label: 'Role', text: (p) => p.role }, { key: 'x', label: 'Restrictions', text: (p) => p.restrictions.join(', ') }, { key: 'w', label: 'Reason', text: (p) => p.restrictionReason }]} actions={(p) => <Link className="btn btn-sm btn-light !py-1" to={`/users/${PATH[p.role]}/${p.id}`}>View</Link>} />}
      </div>
    </div>
  );
};

const PERMISSIONS: [string, 0 | 1, 0 | 1, string][] = [
  ['Full platform dashboard', 0, 0, 'Super Admin sees platform-wide metrics, health, audit, and reports.'],
  ['Own review dashboard', 1, 1, 'Admin and Validator see their assigned review/reward summary.'],
  ['Manage admins', 0, 0, 'Create, reset password, disable, activate, and view admins.'],
  ['Manage validators', 0, 0, 'Create, reset password, disable, activate, and view validators.'],
  ['Manage surveyors', 0, 0, 'View surveyors, verify UPI, and deactivate surveyors.'],
  ['First-level survey validation', 0, 1, 'Validator approves/rejects submitted survey records.'],
  ['Final admin review', 1, 0, 'Admin approves/rejects records after validator stage.'],
  ['Duplicate decisions', 1, 0, 'Admin/Super Admin decide not duplicate, duplicate confirmed, or needs recheck.'],
  ['Batch completion', 1, 0, 'Admin/Super Admin complete final review batches.'],
  ['Work detail correction', 1, 1, 'Limited correction for region/work type during review.'],
  ['Stories and announcements', 0, 0, 'Controls app stories, announcements, and global push.'],
  ['Reward settings', 0, 0, 'Only Super Admin changes reward conversion and limits.'],
  ['Own rewards/redeem', 1, 1, 'Admin and Validator can view own rewards and request redeem.'],
  ['Manual payout controls', 0, 0, 'Payment proof upload and payout processing stay with Super Admin/payment operator.'],
  ['Revaluation approval', 1, 1, 'One different reviewer per role; Super Admin resolves escalations and legacy appeals.'],
  ['Regions and work types', 0, 0, 'Global operational taxonomy.'],
  ['Audit logs and system health', 0, 0, 'Security, health, and backend state are Super Admin-only.'],
];

export const PermissionsPage: React.FC = () => {
  const pager = usePager(PERMISSIONS);
  const cell = (ok: boolean) => <td><span className={`badge ${ok ? 'b-soft' : 'b-soft-grey'}`}>{ok ? 'Allowed' : 'Blocked'}</span></td>;
  return (
    <div className="page !px-4 sm:!px-9">
      <PageHead eyebrow="Core control" title="Role Permissions" text="Current role capability matrix for Super Admin, Admin, and Validator users." aside={<span className="muted font-medium">{PERMISSIONS.length} features</span>} />
      <div className="card table-wrap"><table className="table"><thead><tr>{['Feature', 'Super Admin', 'Admin', 'Validator', 'Notes'].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{pager.rows.map(([name, admin, validator, notes]) => <tr key={name}><td className="font-medium">{name}</td>{cell(true)}{cell(!!admin)}{cell(!!validator)}<td>{notes}</td></tr>)}</tbody></table></div>
      <Pager pager={pager} detailed />
    </div>
  );
};
