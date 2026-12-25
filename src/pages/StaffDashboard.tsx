import React from 'react';
import { Metric, TicketTotals } from '../components/dashboard';
import { SurveyRoad } from '../components/Road';
import { batchInfo, wallet } from '../data/model';
import { useApp, useUser } from '../store/AppContext';

export const StaffDashboard: React.FC = () => {
  const { db } = useApp();
  const user = useUser();
  const admin = user.role === 'admin';
  const open = db.batches.filter((b) => b.state === 'live' && (admin ? b.adminId === user.id && b.stage === 'VALIDATOR REVIEW COMPLETED' : b.validatorId === user.id && b.stage === 'SUBMITTED FOR APPROVAL'));
  const pending = open.reduce((t, b) => { const i = batchInfo(db, b); return t + (admin ? i.adminPending : i.validatorPending); }, 0);
  const w = wallet(db, user.id);
  return (
    <div className="page-wide">
      <div className="card overview">
        <div>
        <p className="eyebrow">{user.roleLabel} overview</p>
        <h1 className="title mt-1">{admin ? 'Final review desk' : 'Validation desk'}</h1>
        <p className="sub mt-1">{admin ? 'Track assigned batches, pending survey checks, and reward progress.' : 'Review assigned batches, clear pending surveys, and monitor reward progress.'}</p></div>
        <SurveyRoad staff db={db} batches={db.batches.filter((b) => b.state === 'live' && (admin ? b.adminId : b.validatorId) === user.id)} />
      </div>
      <div className="mt-4 metrics">
        <Metric label="Lifetime points credited" value={w.earned} />
        <Metric label="Cash earned" value={Number(w.cash.toFixed(2))} />
        <Metric label="Batches assigned" value={open.length} />
        <Metric label="Surveys pending" value={pending} />
      </div>
      <TicketTotals tickets={db.tickets.filter((t) => !t.deleted && t.assignedTo === user.id)} scope="Assigned to me" />
    </div>
  );
};
