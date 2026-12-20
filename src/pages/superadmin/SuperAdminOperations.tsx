import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import type { BatchItem } from '../../data/mockData';

export const SurveysPage: React.FC<{ defaultView?: 'list' | 'map' }> = ({ defaultView = 'list' }) => {
  const { surveys, showToast } = useApp();
  const [view, setView] = useState<'list' | 'map'>(defaultView);
  const [statusTab, setStatusTab] = useState('All');
  const [search, setSearch] = useState('');

  const filtered = surveys.filter((s) => {
    if (statusTab !== 'All' && s.status !== statusTab.toLowerCase()) return false;
    const q = search.trim().toLowerCase();
    return (
      !q ||
      s.shopName.toLowerCase().includes(q) ||
      s.surveyorName.toLowerCase().includes(q) ||
      s.workType.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg font-bold">Surveys</h1>
          <p className="text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted mt-0.5">
            Monitor survey records, status filters, and geographic locations
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded border border-light-outline-strong overflow-hidden">
            <button
              type="button"
              onClick={() => setView('list')}
              className={`px-3 py-1.5 text-label-md flex items-center gap-1 ${
                view === 'list' ? 'bg-brand-green text-light-on-primary font-semibold' : 'bg-light-surface dark:bg-dark-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">list</span>
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => setView('map')}
              className={`px-3 py-1.5 text-label-md flex items-center gap-1 ${
                view === 'map' ? 'bg-brand-green text-light-on-primary font-semibold' : 'bg-light-surface dark:bg-dark-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">map</span>
              <span>Map</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => showToast('Exported surveys CSV')}
            className="px-3.5 py-1.5 rounded bg-brand-green text-light-on-primary font-semibold text-label-md"
          >
            Export
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-light-surface dark:bg-dark-surface p-3 rounded-md border border-light-outline dark:border-dark-outline">
        <div className="flex flex-wrap gap-1.5">
          {['All', 'Pending', 'Approved', 'Rejected', 'Re-evaluation'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setStatusTab(t)}
              className={`px-3 py-1 rounded text-label-md ${
                statusTab === t
                  ? 'bg-brand-green text-light-on-primary font-semibold'
                  : 'bg-light-surface-muted dark:bg-dark-surface-muted'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search surveys..."
          className="rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-1.5 text-body-sm w-64"
        />
      </div>

      {view === 'list' ? (
        <div className="overflow-x-auto rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
          <table className="w-full text-left text-body-sm">
            <thead className="bg-light-surface-muted dark:bg-dark-surface-muted text-label-sm uppercase">
              <tr>
                <th className="px-4 py-3">Surveyor</th>
                <th className="px-4 py-3">Shop / Title</th>
                <th className="px-4 py-3">Survey Type</th>
                <th className="px-4 py-3">Work Type</th>
                <th className="px-4 py-3">Region</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline dark:divide-dark-outline">
              {filtered.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-medium">{s.surveyorName}</td>
                  <td className="px-4 py-3">{s.shopName}</td>
                  <td className="px-4 py-3">{s.surveyType}</td>
                  <td className="px-4 py-3">{s.workType}</td>
                  <td className="px-4 py-3">{s.region}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase bg-light-primary-container text-light-on-primary-container">
                      {s.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-light-on-surface-muted">{s.createdAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="font-semibold text-title-md">Survey locations ({filtered.length} pins)</p>
            <div className="flex gap-3 text-label-sm">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-brand-green inline-block" /> Approved
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-warning-amber inline-block" /> Pending
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-danger-red inline-block" /> Rejected
              </span>
            </div>
          </div>
          <div className="relative h-[440px] rounded overflow-hidden border border-light-outline dark:border-dark-outline">
            <img
              src="/stitch-images/super_admin_surveys_map/images/image_1.png"
              alt="Survey Locations Map"
              className="w-full h-full object-cover"
            />
            {filtered.map((s, idx) => (
              <div
                key={s.id}
                title={`${s.shopName} (${s.status})`}
                style={{
                  left: `${42 + ((idx * 7) % 32)}%`,
                  top: `${26 + ((idx * 13) % 50)}%`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 group cursor-pointer"
              >
                <span
                  className={`block w-4 h-4 rounded-full border-2 border-white shadow-md ${
                    s.status === 'approved'
                      ? 'bg-brand-green'
                      : s.status === 'rejected'
                      ? 'bg-danger-red'
                      : 'bg-warning-amber'
                  }`}
                />
                <div className="hidden group-hover:block absolute left-5 top-0 z-20 w-48 p-2 rounded bg-light-surface dark:bg-dark-surface shadow-lg border border-light-outline text-[11px]">
                  <p className="font-bold">{s.shopName}</p>
                  <p className="text-light-on-surface-muted">{s.region}</p>
                  <p className="uppercase font-semibold mt-0.5">{s.status}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const BatchesControlRoomPage: React.FC = () => {
  const { batches, surveys, completeBatchReview } = useApp();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'All' | BatchItem['workflowStatus']>('All');
  const [confirmBatch, setConfirmBatch] = useState<BatchItem | null>(null);

  const filtered = tab === 'All' ? batches : batches.filter((b) => b.workflowStatus === tab);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-headline text-headline-lg font-bold">Super Admin Control Room</h1>
        <p className="text-body-sm text-light-on-surface-muted mt-0.5">
          Platform-wide batch oversight, validator assignment, and reward credit approvals
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(['All', 'To Review', 'In Progress', 'Re-evaluation', 'Completed'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-3.5 py-1.5 rounded text-label-md ${
              tab === t
                ? 'bg-brand-green text-light-on-primary font-semibold'
                : 'bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.map((b) => {
          const count = surveys.filter((s) => s.batchId === b.id).length;
          return (
            <div
              key={b.id}
              className="p-4 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-title-md">{b.id}</span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] bg-light-warning-container text-light-on-warning-container font-semibold">
                    {b.status}
                  </span>
                </div>
                <p className="text-body-sm text-light-on-surface-muted mt-1">
                  Surveyor: {b.surveyorName} · Validator: {b.assignedValidator} · Admin: {b.assignedAdmin} ·{' '}
                  {count} surveys
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate(`/batches/${b.id}`)}
                  className="px-3.5 py-1.5 rounded border border-light-outline-strong text-label-md hover:bg-light-surface-muted"
                >
                  Open Batch
                </button>
                {b.workflowStatus !== 'Completed' && (
                  <button
                    type="button"
                    onClick={() => setConfirmBatch(b)}
                    className="px-3.5 py-1.5 rounded bg-brand-green text-light-on-primary font-semibold text-label-md"
                  >
                    Approve &amp; Credit
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {confirmBatch && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-6 space-y-4 shadow-2xl">
            <h3 className="font-headline text-title-lg font-bold">Confirm Action</h3>
            <p className="text-body-sm">
              Mark batch <span className="font-mono font-semibold">{confirmBatch.id}</span> as completed and ready for rewards?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmBatch(null)}
                className="px-4 py-2 rounded border border-light-outline-strong text-label-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  completeBatchReview(confirmBatch.id, 'Completed', 'BATCH REVIEW COMPLETED');
                  setConfirmBatch(null);
                }}
                className="px-4 py-2 rounded bg-brand-green text-light-on-primary font-semibold text-label-lg"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const ReEvaluationPage: React.FC = () => {
  const { surveys, updateSurvey } = useApp();
  const items = surveys.filter((s) => s.status === 're-evaluation' || s.status === 'rejected');
  const [selectedId, setSelectedId] = useState<string | null>(items[0]?.id ?? null);
  const selected = items.find((i) => i.id === selectedId) || items[0] || null;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-headline text-headline-lg font-bold">Re-evaluation</h1>
        <p className="text-body-sm text-light-on-surface-muted mt-0.5">
          Escalated surveys and appeal decisions
        </p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 space-y-2.5">
          {items.map((s) => (
            <div
              key={s.id}
              onClick={() => setSelectedId(s.id)}
              className={`p-4 rounded-md border cursor-pointer bg-light-surface dark:bg-dark-surface ${
                selected?.id === s.id ? 'border-brand-green' : 'border-light-outline dark:border-dark-outline'
              }`}
            >
              <p className="font-semibold">{s.shopName}</p>
              <p className="text-body-sm text-light-on-surface-muted">
                {s.batchId} · {s.surveyorName} · {s.status}
              </p>
            </div>
          ))}
        </div>
        <div className="lg:col-span-7">
          {selected ? (
            <div className="p-6 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline space-y-4">
              <h2 className="font-headline text-title-lg font-bold">{selected.shopName}</h2>
              <p className="text-body-sm text-light-on-surface-muted">
                {selected.address} · {selected.region}
              </p>
              <p className="text-body-sm">
                <strong>Comment:</strong> {selected.validatorComment || 'No comment'}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => updateSurvey(selected.id, { status: 'approved' })}
                  className="px-4 py-2 rounded bg-brand-green text-light-on-primary font-semibold text-label-md"
                >
                  Approve Appeal
                </button>
                <button
                  type="button"
                  onClick={() => updateSurvey(selected.id, { status: 'rejected' })}
                  className="px-4 py-2 rounded bg-danger-red text-white font-semibold text-label-md"
                >
                  Uphold Rejection
                </button>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline">
              No re-evaluation items.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const ReportCenterPage: React.FC = () => {
  const { showToast } = useApp();
  const reports = [
    { name: 'Survey Summary Report', desc: 'All surveys with validator & admin status', format: 'CSV / XLSX' },
    { name: 'Batch Turnaround Report', desc: 'Average review time per validator and admin', format: 'CSV' },
    { name: 'Payout & UPI Ledger', desc: 'All approved and pending UPI reward disbursements', format: 'CSV / PDF' },
    { name: 'Region Coverage Report', desc: 'Survey density across Mumbai & Thane regions', format: 'CSV' },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-headline text-headline-lg font-bold">Report Center</h1>
        <p className="text-body-sm text-light-on-surface-muted mt-0.5">
          Generate and download operational and financial exports
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {reports.map((r) => (
          <div
            key={r.name}
            className="p-5 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline flex items-center justify-between gap-4"
          >
            <div>
              <h3 className="font-semibold text-title-md">{r.name}</h3>
              <p className="text-body-sm text-light-on-surface-muted mt-0.5">{r.desc}</p>
              <span className="text-[11px] font-mono text-info-blue mt-1 inline-block">{r.format}</span>
            </div>
            <button
              type="button"
              onClick={() => showToast(`Generated ${r.name}`)}
              className="px-3.5 py-2 rounded bg-brand-green text-light-on-primary font-semibold text-label-md whitespace-nowrap"
            >
              Download
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
