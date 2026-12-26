import React from 'react';
import { Metric, QueueCard, TicketTotals } from '../components/dashboard';
import { SurveyRoad } from '../components/Road';
import { batchInfo, wallet } from '../data/model';
import { useApp, useUser } from '../store/AppContext';

export const StaffDashboard: React.FC = () => {
  const { db } = useApp();
  const user = useUser();
  const admin = user.role === 'admin';
  const left = (id: string) => { const b = db.batches.find((x) => x.id === id); if (!b) return 0; const i = batchInfo(db, b); return admin ? i.adminPending : i.validatorPending; };
  const open = db.batches.filter((b) => b.state === 'live' && (admin ? b.adminId === user.id && b.stage === 'VALIDATOR REVIEW COMPLETED' : b.validatorId === user.id && b.stage === 'SUBMITTED FOR APPROVAL'));
  const pending = open.reduce((t, b) => t + left(b.id), 0);
  const w = wallet(db, user.id);
  return (
    <div className="page-wide">
      <div className="desk">
        <SurveyRoad staff title={admin ? 'Final review desk' : 'Validation desk'} db={db} batches={db.batches.filter((b) => b.state === 'live' && (admin ? b.adminId : b.validatorId) === user.id)} />
        <QueueCard
          value={pending}
          title={pending === 1 ? 'survey waiting for you' : 'surveys waiting for you'}
          rows={open.slice(0, 4).map((b) => ({ label: batchInfo(db, b).surveyor, sub: left(b.id) ? b.id : 'All checked, ready to complete', value: left(b.id), to: `/batches/${b.id}` }))}
          action={open.length ? ['Start reviewing', `/batches/${open[0].id}`] : ['See all batches', '/batches']}
        />
      </div>
      <div className="mt-4 metrics">
        <Metric label="Lifetime points credited" value={w.earned} />
        <Metric label="Cash earned" value={`₹${Number(w.cash.toFixed(2))}`} />
        <Metric label="Batches assigned" value={open.length} />
        <Metric label="Surveys pending" value={pending} />
      </div>
      <TicketTotals tickets={db.tickets.filter((t) => !t.deleted && t.assignedTo === user.id)} scope="Assigned to me" />
    </div>
  );
};
