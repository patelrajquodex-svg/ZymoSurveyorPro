import React, { useState } from 'react';
import { nowIso, usLower } from '../data/model';
import type { Reevaluation, ReevaluationStatus } from '../data/types';
import { useApp, useUser } from '../store/AppContext';
import { SurveyDetails } from './SurveyDetails';
import { MiniPager, usePager } from './table';
import { Confirm, decisionBadge, Icon, Select } from './ui';

const STATUSES: ReevaluationStatus[] = ['Pending review', 'Approved', 'Rejected', 'Escalated to Super Admin', 'Final approval', 'Final rejection'];
const longDate = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true }).toUpperCase().replace(/([A-Z])([A-Z]{2}) (\d{4})/, (_, a, b, y) => `${a}${b.toLowerCase()} ${y}`);

const Detail: React.FC<{ request: Reevaluation; onBack: () => void }> = ({ request: r, onBack }) => {
  const { db, act, toast } = useApp();
  const user = useUser();
  const [decision, setDecision] = useState<'' | 'approve' | 'reject'>('');
  const s = db.surveys.find((x) => x.id === r.surveyId);
  const isSuper = user.role === 'super_admin';
  const open = isSuper ? r.status === 'Escalated to Super Admin' : r.status === 'Pending review' && r.assignedTo === user.id;
  const final = r.status.startsWith('Final');
  if (!s) return null;
  const batch = db.batches.find((b) => b.id === s.batchId);
  const save = () => {
    const ok = decision === 'approve';
    act((d) => {
      const x = d.reevaluations.find((i) => i.id === r.id);
      const v = d.surveys.find((i) => i.id === r.surveyId);
      if (!x || !v) return;
      x.status = isSuper ? (ok ? 'Final approval' : 'Final rejection') : ok ? 'Approved' : 'Rejected';
      x.lastDecisionBy = user.email;
      x.history.unshift({ at: nowIso(), reviewer: `${user.id} (${user.roleLabel.toLowerCase()})`, review: `${r.reviewRole} / ${isSuper ? 'final' : 're-evaluation'}`, decision: ok ? 'approve' : 'reject', reason: ok ? '' : r.reason });
      v[r.reviewRole] = ok ? 'Approved' : 'Rejected';
      if (ok) v.reason = '';
    }, { module: 'survey', action: 'Re-evaluation decision', details: r.surveyId });
    toast(ok ? 'Survey approved after re-evaluation.' : 'Rejection confirmed.');
    setDecision('');
  };
  return (
    <div>
      <div className="flex flex-wrap items-center gap-4 pb-4">
        <button type="button" className="btn btn-outline" onClick={onBack}><Icon name="chevron-left" /> Back to requests</button>
        <div className="flex-1"><p className="eyebrow">{user.roleLabel} review</p><h1 className="text-xl font-semibold">{s.batchId}</h1><p className="muted text-sm">{s.id} · {r.reviewRole}</p></div>
        <span className={`badge ${/reject/i.test(r.status) ? 'b-red' : /appro/i.test(r.status) ? 'b-green' : 'b-amber'}`}>{r.status}</span>
      </div>
      <p className="rule py-3"><strong className="font-medium">Batch overview</strong> <span className="muted text-sm">{db.surveys.filter((x) => x.batchId === s.batchId).length} surveys</span></p>
      <div className="card p-4">
        <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-medium">{s.type === 'shop' ? 'Shop Survey' : 'Independent Survey'}</h2><span className="badge b-purple">Re-evaluation</span></div>
        <div className="note-info mb-4"><p><strong className="font-semibold">Request status:</strong> {final ? r.status.toUpperCase().replace('FINAL REJECTION', 'FINAL_REJECTED').replace('FINAL APPROVAL', 'FINAL_APPROVED') : r.status}</p><p>Decision reason: {r.reason || '-'}</p></div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div>
            <h3 className="mb-1 font-medium">Review History</h3>
            <div className="table-wrap"><table className="table table-top text-[.95rem]"><thead><tr>{['Date', 'Reviewer', 'Review', 'Decision', 'Reason'].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{r.history.map((h) => <tr key={h.at}><td>{usLower(h.at)}</td><td>{h.reviewer}</td><td>{h.review}</td><td>{h.decision}</td><td>{h.reason || '-'}</td></tr>)}</tbody></table></div>
          </div>
          <div>
            <h3 className="mb-1 font-medium">Survey Information</h3>
            <div className="grid gap-2 break-words sm:grid-cols-2">
              <div className="card space-y-2 p-3"><p><strong className="font-medium">Survey ID:</strong> {s.id}</p><p><strong className="font-medium">Batch ID:</strong> {s.batchId}</p><p><strong className="font-medium">Surveyor ID:</strong> {batch?.surveyorId}</p></div>
              <div className="card space-y-2 p-3"><p><strong className="font-medium">Created:</strong> {longDate(s.createdAt)}</p><p><strong className="font-medium">Last Updated:</strong> {longDate(s.updatedAt)}</p><p><strong className="font-medium">Tags:</strong> {s.tags.join(', ')}</p></div>
            </div>
          </div>
        </div>
        <div className="mt-5"><SurveyDetails survey={s} /></div>
        <div className="mt-5 lg:ml-auto lg:w-1/2">
          <h3 className="mb-1 font-medium">Approval Status</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="card space-y-1.5 p-3"><p><strong className="font-medium">Admin Approval:</strong> {batch?.adminId || '-'}</p><span className={s.admin === 'Pending' ? 'badge b-amber' : decisionBadge(s.admin)}>{s.admin}</span><p className="muted text-sm">Date: {longDate(s.createdAt)}</p></div>
            <div className="card space-y-1.5 p-3"><p className="break-words"><strong className="font-medium">Validator Approval:</strong> {r.lastDecisionBy || batch?.validatorId}</p><span className={s.validator === 'Pending' ? 'badge b-amber' : decisionBadge(s.validator)}>{s.validator}</span>{s.reason && <p className="muted text-sm">Reason: {s.reason}</p>}<p className="muted text-sm">Date: {longDate(s.updatedAt)}</p></div>
          </div>
        </div>
      </div>
      <div className="sticky bottom-0 mt-3 flex justify-end gap-2 py-3" style={{ background: 'var(--surface)' }}>
        {open && <><button type="button" className="btn btn-outline-danger" onClick={() => setDecision('reject')}>Reject</button><button type="button" className="btn btn-primary" onClick={() => setDecision('approve')}>Approve</button></>}
        <button type="button" className="btn btn-secondary" onClick={onBack}>Back to requests</button>
      </div>
      {decision && <Confirm text={decision === 'approve' ? 'Approve this survey after re-evaluation?' : 'Confirm the rejection of this survey?'} yes={decision === 'approve' ? 'Approve' : 'Reject'} danger={decision === 'reject'} onYes={save} onClose={() => setDecision('')} />}
    </div>
  );
};

/** The request table plus its detail view. `mine` limits it to requests assigned to the signed-in reviewer. */
export const ReevaluationList: React.FC<{ mine?: boolean }> = ({ mine }) => {
  const { db } = useApp();
  const user = useUser();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [openId, setOpenId] = useState('');
  const rows = db.reevaluations.filter((r) => (!mine || (r.assignedTo === user.id && r.status === 'Pending review')) && (!status || r.status === status) && r.surveyId.toLowerCase().includes(query.trim().toLowerCase()));
  const pager = usePager(rows);
  const current = db.reevaluations.find((r) => r.id === openId);
  if (current) return <Detail request={current} onBack={() => setOpenId('')} />;
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end gap-4">
        <label className="w-72 max-w-full"><span className="label text-sm font-medium">Survey ID</span><input className="field" placeholder="Search survey ID" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
        {!mine && <label className="w-64 max-w-full"><span className="label text-sm font-medium">Request status</span><Select value={status} onChange={setStatus} options={[['', 'All requests'], ...STATUSES.map((s): [string, string] => [s, s])]} /></label>}
        {mine && <span className="muted ml-auto text-sm">{rows.length} assigned requests</span>}
      </div>
      <div className="table-wrap">
        <table className="table">
          <thead><tr>{['Batch ID', 'Survey ID', 'Review role', 'Assigned reviewer', 'Original reviewer', 'Status', 'Last decision by', 'Actions'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>
            {pager.rows.length === 0 && <tr><td colSpan={8}>{mine ? 'No re-evaluations are assigned to you.' : 'No review requests found.'}</td></tr>}
            {pager.rows.map((r) => (
              <tr key={r.id}><td>{db.surveys.find((s) => s.id === r.surveyId)?.batchId}</td><td>{r.surveyId}</td><td>{r.reviewRole}</td><td>{r.assignedTo}</td><td>{r.originalReviewer}</td><td>{r.status}</td><td>{r.lastDecisionBy || '-'}</td><td><button type="button" className="btn btn-outline btn-icon" aria-label={`Open ${r.surveyId}`} onClick={() => setOpenId(r.id)}><Icon name="search" /></button></td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4"><MiniPager {...pager} suffix={` / ${rows.length} requests`} /></div>
    </div>
  );
};
