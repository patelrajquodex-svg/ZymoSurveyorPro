import React, { useState } from 'react';
import { DataTable, MiniPager, usePager } from '../components/table';
import { Field, Icon, Modal } from '../components/ui';
import { conversionFor, dmy, findPerson, newId, nowIso, wallet } from '../data/model';
import { isUpi } from '../data/upi';
import { useApp, useUser } from '../store/AppContext';
import { ring } from './BatchDetailsPage';
import { Typing } from '../components/Live';

const payBadge = (s: string) => `badge ${s === 'PAID' ? 'b-green' : s === 'FAILED' ? 'b-red' : 'b-amber'}`;

export const RewardHistoryPage: React.FC = () => {
  const { db } = useApp();
  const user = useUser();
  const rows = db.credits.filter((c) => c.userId === user.id).sort((a, b) => b.at.localeCompare(a.at));
  const pager = usePager(rows);
  return (
    <div className="page-wide">
      <h1 className="sr-only">Reward History</h1>
      <div className="card p-4">
        {rows.length === 0 ? <p className="text-center">No reward history found</p> : (
          <>
            <DataTable rows={pager.rows} columns={[{ key: 'b', label: 'Batch ID', text: (r) => r.batchId }, { key: 'p', label: 'Points credited', text: (r) => r.points }, { key: 'd', label: 'Credited on', text: (r) => dmy(r.at) }]} />
            <div className="mt-4"><MiniPager {...pager} /></div>
          </>
        )}
      </div>
    </div>
  );
};

export const RedeemPointsPage: React.FC = () => {
  const { db, act, toast } = useApp();
  const user = useUser();
  const me = findPerson(db, user.id);
  const role = user.role === 'admin' ? 'Admin' : 'Validator';
  const rate = conversionFor(db, role);
  const min = role === 'Admin' ? db.rewards.minAdmin : db.rewards.minValidator;
  const { points } = wallet(db, user.id);
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(0);
  const [upi, setUpi] = useState('');
  const rows = db.payments.filter((p) => p.userId === user.id);
  const value = (n: number) => Number(((n / rate.points) * rate.rupees).toFixed(2));
  const valid = Number.isInteger(amount) && amount >= min && amount <= points && isUpi(upi);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    act((d) => {
      d.payments.unshift({ id: newId('TR', 14), userId: user.id, points: amount, amount: value(amount), conversion: `${rate.points} points = Rs ${rate.rupees}`, upi: upi.trim(), status: 'REQUESTED', createdAt: nowIso(), utr: '', proof: '', note: '' });
      ring(d, 'super_admin', 'New redeem request', `${user.name}: ${amount} points`);
    }, { module: 'payment', action: 'Redeem request', details: `${amount} points` });
    toast('Redeem request sent to Super Admin.');
    setOpen(false);
  };
  return (
    <div className="page-wide">
      <div className="panel !p-0">
        <h1 className="px-4 py-3 text-lg font-medium" style={{ borderBottom: '1px solid var(--line)' }}>Redeem Points</h1>
        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div><p className="text-xl">Your Current Points: {points}</p><p className="muted text-sm">{rate.points} points = Rs {rate.rupees} | Minimum redemption: {min} points</p></div>
          <button type="button" className="btn btn-purple" disabled={points < min} onClick={() => { setAmount(points); setUpi(me?.upi ?? ''); setOpen(true); }}><Icon name="gift" /> Redeem Points</button>
        </div>
        <div className="p-4 pt-0">
          <div className="card">
            <div className="flex justify-between px-4 py-3"><h2 className="font-medium">Recent Redemptions</h2><span className="muted text-sm">{rows.length} requests found</span></div>
            {rows.length === 0 ? <p className="rule muted py-8 text-center">No recent redemptions found.</p> : <DataTable rows={rows} columns={[{ key: 'i', label: 'Request ID', text: (r) => r.id }, { key: 'p', label: 'Points', text: (r) => r.points }, { key: 'a', label: 'Amount', text: (r) => `Rs ${r.amount}` }, { key: 's', label: 'Status', text: (r) => r.status, cell: (r) => <span className={payBadge(r.status)}>{r.status}</span> }, { key: 'd', label: 'Requested on', text: (r) => dmy(r.createdAt) }]} />}
          </div>
        </div>
      </div>
      {open && (
        <Modal title="Redeem Points" onClose={() => setOpen(false)} footer={<><button type="button" className="btn btn-outline" onClick={() => setOpen(false)}>Cancel</button><button type="submit" form="redeem" className="btn btn-primary" disabled={!valid}>Submit request</button></>}>
          <form id="redeem" className="space-y-3" onSubmit={submit}>
            <Field label={`Points (${min} to ${points})`}><input type="number" className="field" min={min} max={points} step={1} value={amount || ''} onChange={(e) => setAmount(Number(e.target.value))} /></Field>
            <Field label="UPI ID"><input className="field" placeholder="name@bank" value={upi} onChange={(e) => setUpi(e.target.value)} /></Field>
            <Typing value={upi} ok={isUpi(upi)} good="The format is right. Check it once more: points are paid here" hint="Looks like name@bank" />
            <p>You will receive: <strong>Rs {value(amount || 0)}</strong></p>
          </form>
        </Modal>
      )}
    </div>
  );
};
export { payBadge };
