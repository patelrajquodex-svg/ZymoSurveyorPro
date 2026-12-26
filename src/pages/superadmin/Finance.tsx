import React, { useState } from 'react';
import { ColumnsMenu, DataTable, DateFilter, ExportMenu, useCsv, Pager, useColumns, useDateFilter, usePager } from '../../components/table';
import type { Column } from '../../components/table';
import { Field, FileField, Icon, Modal, Select } from '../../components/ui';
import { QrCode } from '../../components/QrCode';
import { HoldButton, SaveLabel } from '../../components/Touch';
import { cue } from '../../feel';
import { dmy, findPerson, fullName, newId, nowIso, us, reverifyPoints } from '../../data/model';
import { UTR, upiLink, upiProblem, utrUsedBy } from '../../data/upi';
import type { Payment, PersonRole, RewardSettings } from '../../data/types';
import { useApp } from '../../store/AppContext';
import { ring } from '../BatchDetailsPage';
import { payBadge } from '../RewardsPages';
import { SelectionBar, Typing, useSelection } from '../../components/Live';

type Row = Payment & { name: string };
const COLUMNS: Column<Row>[] = [
  { key: 'name', label: 'User Name', text: (r) => r.name },
  { key: 'id', label: 'Request ID', text: (r) => r.id, hidden: true },
  { key: 'zymo', label: 'Zymo ID', text: (r) => r.userId, hidden: true },
  { key: 'points', label: 'Reward Points', text: (r) => r.points },
  { key: 'amount', label: 'Amount To Pay', text: (r) => `Rs ${r.amount}` },
  { key: 'stage', label: 'Stage', text: (r) => r.status, cell: (r) => <span className={`badge ${r.status === 'PAID' ? 'b-soft' : r.status === 'FAILED' ? 'b-soft-red' : 'b-soft-amber'}`}>{r.status}</span> },
  { key: 'utr', label: 'UTR', text: (r) => r.utr || '-', hidden: true },
  { key: 'on', label: 'Requested On', text: (r) => dmy(r.createdAt) },
];

const PaymentModal: React.FC<{ row: Row; onClose: () => void }> = ({ row, onClose }) => {
  const { db, act, toast } = useApp();
  const [utr, setUtr] = useState('');
  const [proof, setProof] = useState('');
  const [note, setNote] = useState('');
  const [full, setFull] = useState(false);
  const pending = row.status === 'REQUESTED';
  const problem = pending ? upiProblem(row, findPerson(db, row.userId)) : '';
  const used = UTR.test(utr) ? utrUsedBy(db, utr, row.id) : undefined;
  const utrError = used ? `Already used for ${used.id}. Each payment has its own UTR.` : utr.length > 12 ? 'A UTR has 12 digits.' : '';
  const ready = !problem && UTR.test(utr) && !used && !!proof;
  const approve = () => {
    act((d) => { const x = findPerson(d, row.userId); if (x) Object.assign(x, { upi: row.upi, upiStatus: 'APPROVED', updatedAt: nowIso() }); }, { module: 'users', action: 'UPI approved', details: `${row.userId}: ${row.upi}` });
    toast('UPI ID approved.');
  };
  const copy = () => navigator.clipboard.writeText(row.upi).then(() => toast('UPI ID copied.'), () => toast('Could not copy. Select the UPI ID and copy it.', 'error'));
  const finish = (status: 'PAID' | 'FAILED') => {
    if (status === 'PAID' && !ready) return;
    act((d) => {
      const p = d.payments.find((x) => x.id === row.id);
      if (p?.status !== 'REQUESTED') return;
      Object.assign(p, { status, proof, utr: status === 'PAID' ? utr : '', note: note.trim() });
      if (proof) d.media.unshift({ id: newId('MD', 10), name: 'transaction-1.webp', folder: 'transaction_details', path: `transaction_details/${row.id}/transaction-1.webp`, kb: Number(((proof.length * 0.75) / 1024).toFixed(1)), source: 'Payment proofs', usedBy: 'Redeem request', updatedAt: nowIso(), preview: proof });
      ring(d, row.userId, status === 'PAID' ? 'Redeem request paid' : 'Redeem request failed', `${row.points} points / Rs ${row.amount}`);
    }, { module: 'payment', action: status === 'PAID' ? 'Mark paid' : 'Mark failed', details: status === 'PAID' ? `${row.id}, UTR ${utr}` : row.id });
    if (status === 'PAID') cue('paid');
    toast(status === 'PAID' ? 'Request marked as paid.' : 'Request marked as failed. The points were returned.');
    onClose();
  };
  const pair = (k: string, v: React.ReactNode) => <p className="break-words"><strong className="font-medium">{k}:</strong> {v}</p>;
  return (
    <Modal wide title="Transaction Details" onClose={onClose} footer={<>{pending && <><button type="button" className="btn btn-outline-danger" disabled={!note.trim()} onClick={() => finish('FAILED')}>Mark as failed</button><HoldButton label="Mark as paid" disabled={!ready} onDone={() => finish('PAID')} /></>}<button type="button" className="btn btn-secondary" onClick={onClose}>Close</button></>}>
      <div className="grid gap-x-6 gap-y-3 rounded p-4 sm:grid-cols-2" style={{ background: 'var(--chip)' }}>{pair('Request ID', row.id)}{pair('Reward Points', row.points)}{pair('Zymo ID', row.userId)}{pair(pending ? 'Amount To Pay' : 'Amount Paid', `Rs ${row.status === 'FAILED' ? 0 : row.amount}`)}{pair('Current UPI ID', row.upi)}{pair('Conversion', row.conversion)}{pair('Status', <span className={payBadge(row.status)}>{row.status}</span>)}{pair('Created', us(row.createdAt))}{row.utr && pair('UTR', row.utr)}{row.note && pair('Note', row.note)}</div>
      {pending ? (
        <div className="mt-4 space-y-3">
          {problem ? (
            <div className="note-warn space-y-2"><p>{problem}</p>{problem.startsWith('This is not a valid') || <button type="button" className="btn btn-sm btn-primary" onClick={approve}>Approve {row.upi}</button>}</div>
          ) : (
            <div className="flex flex-wrap items-center gap-4">
              <QrCode value={upiLink(row, row.name)} label={`UPI QR code to pay ${row.name} Rs ${row.amount}`} />
              <div className="min-w-[14rem] flex-1 space-y-2">
                <p className="text-lg font-medium">Pay {row.name} Rs {row.amount.toFixed(2)}</p>
                <p>Scan with your UPI app. Check that the bank name it shows is this person, then enter your PIN in the app.</p>
                {row.amount < 1 && <p className="note-warn">Most UPI apps do not send less than Rs 1</p>}
                <button type="button" className="btn btn-sm btn-outline" onClick={copy}>Copy UPI ID</button>
              </div>
            </div>
          )}
          <p className="muted">This portal does not send money. After you pay, record it here.</p>
          <div><Field label="UTR (12-digit bank reference)"><input className="field" inputMode="numeric" autoComplete="off" aria-invalid={!!utrError} aria-describedby="utr-error" value={utr} onChange={(e) => setUtr(e.target.value.replace(/\D/g, ''))} /></Field><Typing id="utr-error" value={utr} ok={UTR.test(utr) && !used} good="12 digits, not used before" hint={utr ? `${utr.length} of 12 digits. A UTR has 12 digits.` : 'Shown in your UPI app after you pay'} bad={utrError} /></div>
          <Field label="Transaction Proof"><FileField onData={setProof} /></Field><Field label="Note (required if failed)"><input className="field" value={note} onChange={(e) => setNote(e.target.value)} /></Field></div>
      ) : row.proof && (
        <div className="mt-4"><h3 className="mb-2 text-lg font-medium">Transaction Proof</h3><div className="card inline-block p-4 text-center"><img src={row.proof} alt="Transaction proof" className="mx-auto max-h-56" /><button type="button" className="btn btn-sm btn-outline mt-2" onClick={() => setFull(true)}>View Full Size</button></div></div>
      )}
      {full && <Modal wide title="Transaction Proof" onClose={() => setFull(false)}><img src={row.proof} alt="Transaction proof" className="w-full" /></Modal>}
    </Modal>
  );
};

export const PaymentsPage: React.FC = () => {
  const { db } = useApp();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [open, setOpen] = useState('');
  const dates = useDateFilter();
  const columns = useColumns(COLUMNS);
  const all: Row[] = db.payments.map((p) => ({ ...p, name: fullName(findPerson(db, p.userId)) }));
  const rows = all.filter((r) => (!status || r.status === status) && dates.test(r.createdAt) && `${r.name} ${r.id} ${r.userId} ${r.upi} ${r.utr}`.toLowerCase().includes(query.trim().toLowerCase()));
  const pager = usePager(rows);
  const selection = useSelection(rows);
  const csv = useCsv('payments', columns.shown);
  const current = all.find((r) => r.id === open);
  return (
    <div className="page-wide !px-4 sm:!px-6">
      <h1 className="sr-only">Redeem Request</h1>
      <div className="panel">
        <div className="mb-4 flex flex-wrap items-center gap-2.5"><input className="field min-w-[14rem] !w-auto flex-1 shadow-md" aria-label="Search payments" placeholder="Search payments" value={query} onChange={(e) => setQuery(e.target.value)} /><Select aria-label="Payment status" className="!w-52" value={status} onChange={setStatus} options={[['', 'All payment statuses'], ['REQUESTED', 'Requested'], ['PAID', 'Paid'], ['FAILED', 'Failed']]} /><DateFilter filter={dates} label="Request date" /></div>
        <div className="mb-4 flex gap-2"><ColumnsMenu columns={columns} /><ExportMenu name="payments" columns={columns.shown} page={pager.rows} all={rows} /></div>
        <div className="card p-3"><DataTable select={selection} columns={columns.shown} rows={pager.rows} actions={(r) => <button type="button" className="btn btn-primary btn-icon" aria-label={`Open ${r.id}`} onClick={() => setOpen(r.id)}><Icon name="search" /></button>} /><Pager pager={pager} /></div>
      </div>
      <SelectionBar selection={selection} name={(id) => { const r = rows.find((x) => x.id === id); return r ? `${r.name}, Rs ${r.amount}` : id; }} one={(id) => <button type="button" onClick={() => setOpen(id)}><Icon name="search" /> Open</button>}>
          <button type="button" onClick={() => csv(rows.filter((r) => selection.has(r.id)), 'selected')}><Icon name="cloud-download" /> Export</button>
        </SelectionBar>
      {current && <PaymentModal row={current} onClose={() => setOpen('')} />}
    </div>
  );
};

export const RewardSettingsPage: React.FC = () => {
  const { db, act, toast } = useApp();
  const [f, setF] = useState<RewardSettings>(() => structuredClone(db.rewards));
  const [saved, setSaved] = useState(0);
  type NumKey = Exclude<keyof RewardSettings, 'conversion'>;
  const num = (key: NumKey, label: string, min = 0) => <Field label={label}><input type="number" min={min} step={1} className="field" value={f[key]} onChange={(e) => setF({ ...f, [key]: Number(e.target.value) })} /></Field>;
  const roles: PersonRole[] = ['Surveyor', 'Admin', 'Validator'];
  const conv = (role: PersonRole, key: 'points' | 'rupees') => <input type="number" min={key === 'points' ? 1 : 0} aria-label={`${role} conversion ${key}`} className="field !w-60 max-w-full" value={f.conversion[role][key]} onChange={(e) => setF({ ...f, conversion: { ...f.conversion, [role]: { ...f.conversion[role], [key]: Number(e.target.value) } } })} />;
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const { conversion, ...rest } = f;
    if (Object.values(rest).some((v) => !Number.isInteger(v) || v < 0) || f.surveysPerBatch < 1 || f.reverifyPercent > 100 || roles.some((r) => conversion[r].points <= 0 || conversion[r].rupees < 0)) return toast('Use whole numbers. Surveys per batch and conversion points must be at least 1, and the reverified share at most 100.', 'error');
    const old = db.rewards;
    const changed = (Object.keys(rest) as (keyof typeof rest)[]).filter((k) => rest[k] !== old[k]).map((k) => `${k} ${old[k]} to ${rest[k]}`).join(', ');
    act((d) => { d.rewards = structuredClone(f); }, { module: 'reward', action: 'Save reward settings', details: changed || 'Conversion or no change.' });
    setSaved(saved + 1);
    toast('Reward settings saved.');
  };
  const section = (title: string, children: React.ReactNode) => <section className="space-y-3"><h2 className="font-medium">{title}</h2><div className="grid gap-4 md:grid-cols-3">{children}</div></section>;
  return (
    <div className="page-wide !px-4 sm:!px-6">
      <form className="panel !p-0" onSubmit={save}>
        <h1 className="px-4 py-3 font-semibold" style={{ borderBottom: '1px solid var(--line)' }}>Reward Settings</h1>
        <div className="space-y-5 p-4">
          {section('Batch', num('surveysPerBatch', 'Surveys per batch', 1))}
          {section('Surveyor Points', <>{num('normalPoints', 'Normal survey points')}<div>{num('shopPoints', 'New shop survey points')}<p className="muted mt-1 text-sm">Paid once, to the surveyor who finds the shop</p></div><div>{num('reverifyPercent', 'Reverified shop (% of new shop points)')}<p className="muted mt-1 text-sm">A scraped shop pays {reverifyPoints(f)} instead of {f.shopPoints}, only the first time</p></div></>)}
          {section('Batch Reviewer Points', <>{num('adminPoints', 'Admin points per batch')}{num('validatorPoints', 'Validator points per batch')}</>)}
          {section('Redeem Limit', <>{num('minSurveyor', 'Surveyor minimum redeem points')}{num('minAdmin', 'Admin minimum redeem points')}{num('minValidator', 'Validator minimum redeem points')}</>)}
          <section><h2 className="mb-3 font-medium">Cash Conversion</h2><div className="card max-w-3xl table-wrap"><table className="table"><thead><tr><th>Role</th><th>Conversion points</th><th>Conversion rupees</th></tr></thead><tbody>{roles.map((r) => <tr key={r}><td className="font-medium">{r}</td><td>{conv(r, 'points')}</td><td>{conv(r, 'rupees')}</td></tr>)}</tbody></table></div></section>
          <p className="muted text-sm">You can change these at any time. New values apply to every batch credited after you save; points already credited stay the same</p>
          <button type="submit" className="btn btn-primary"><SaveLabel idle="Save Settings" count={saved} /></button>
        </div>
      </form>
    </div>
  );
};
