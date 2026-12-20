import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';

export const SuperAdminDashboard: React.FC = () => {
  const { surveys, batches, tickets, redeemRequests, people, regions, showToast } = useApp();
  const [range, setRange] = useState<'7d' | '30d'>('7d');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [visibleCards, setVisibleCards] = useState({
    totalSurveys: true,
    verifiedSurveys: true,
    pendingReview: true,
    rejectedSurveys: true,
    newSurveyors: true,
    successRate: true,
    openTickets: true,
    pendingRedeem: true,
  });

  const approvedCount = surveys.filter((s) => s.status === 'approved').length;
  const pendingCount = surveys.filter((s) => s.status === 'pending').length;
  const rejectedCount = surveys.filter((s) => s.status === 'rejected').length;
  const successRate = surveys.length ? Math.round((approvedCount / surveys.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg font-bold">Platform control room</h1>
          <p className="text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted mt-0.5">
            Real-time overview of survey quality, rewards, regions, and system health
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="px-3.5 py-2 rounded border border-light-outline-strong dark:border-dark-outline-strong bg-light-surface dark:bg-dark-surface text-label-lg flex items-center gap-1.5 hover:bg-light-surface-muted"
        >
          <span className="material-symbols-outlined text-[18px]">tune</span>
          <span>Dashboard Settings</span>
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {visibleCards.totalSurveys && (
          <div className="p-4 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
            <p className="text-label-sm uppercase text-light-on-surface-muted">Total Surveys</p>
            <p className="font-display text-display-lg-mobile font-bold mt-1">{surveys.length}</p>
          </div>
        )}
        {visibleCards.verifiedSurveys && (
          <div className="p-4 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
            <p className="text-label-sm uppercase text-light-on-surface-muted">Verified Surveys</p>
            <p className="font-display text-display-lg-mobile font-bold text-brand-lime mt-1">{approvedCount}</p>
          </div>
        )}
        {visibleCards.pendingReview && (
          <div className="p-4 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
            <p className="text-label-sm uppercase text-light-on-surface-muted">Pending Review</p>
            <p className="font-display text-display-lg-mobile font-bold text-warning-amber mt-1">{pendingCount}</p>
          </div>
        )}
        {visibleCards.rejectedSurveys && (
          <div className="p-4 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
            <p className="text-label-sm uppercase text-light-on-surface-muted">Rejected Surveys</p>
            <p className="font-display text-display-lg-mobile font-bold text-danger-red mt-1">{rejectedCount}</p>
          </div>
        )}
        {visibleCards.newSurveyors && (
          <div className="p-4 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
            <p className="text-label-sm uppercase text-light-on-surface-muted">Active Surveyors</p>
            <p className="font-display text-display-lg-mobile font-bold mt-1">
              {people.filter((p) => p.role === 'Surveyor').length}
            </p>
          </div>
        )}
        {visibleCards.successRate && (
          <div className="p-4 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
            <p className="text-label-sm uppercase text-light-on-surface-muted">Success Rate</p>
            <p className="font-display text-display-lg-mobile font-bold mt-1">{successRate}%</p>
          </div>
        )}
        {visibleCards.openTickets && (
          <div className="p-4 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
            <p className="text-label-sm uppercase text-light-on-surface-muted">Open Tickets</p>
            <p className="font-display text-display-lg-mobile font-bold text-info-blue mt-1">
              {tickets.filter((t) => t.status === 'Open').length}
            </p>
          </div>
        )}
        {visibleCards.pendingRedeem && (
          <div className="p-4 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
            <p className="text-label-sm uppercase text-light-on-surface-muted">Pending Redeem</p>
            <p className="font-display text-display-lg-mobile font-bold mt-1">
              {redeemRequests.filter((r) => r.status === 'Pending').length}
            </p>
          </div>
        )}
      </div>

      {/* Survey Analytics Section (from Zymo-SuperAdmin.mp4) */}
      <div className="p-6 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-title-lg font-semibold">Survey analytics</h2>
          <select
            value={range}
            onChange={(e) => setRange(e.target.value as '7d' | '30d')}
            className="rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle text-body-sm px-3 py-1.5"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
          </select>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Bar Chart */}
          <div className="lg:col-span-2 p-4 rounded bg-light-surface-subtle dark:bg-dark-surface-subtle border border-light-outline dark:border-dark-outline">
            <p className="text-label-md font-semibold mb-3">
              Survey activity ({range === '7d' ? 'Last 7 days' : 'Last 30 days'})
            </p>
            <div className="h-44 flex items-end gap-3 pt-4">
              {(range === '7d' ? [3, 6, 4, 9, 5, 12, 8] : [5, 8, 12, 7, 15, 10, 18, 11, 14, 24]).map(
                (val, idx) => (
                  <div key={idx} className="flex-1 h-full flex flex-col justify-end items-center gap-1">
                    <div
                      className="w-full rounded-t bg-brand-green/85 hover:bg-brand-green transition-all"
                      style={{ height: `${Math.max(12, Math.min(100, val * 4))}%` }}
                      title={`${val} surveys`}
                    />
                    <span className="text-[10px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                      D{idx + 1}
                    </span>
                  </div>
                )
              )}
            </div>
          </div>

          {/* Pending Work Queue & Health */}
          <div className="space-y-4">
            <div className="p-4 rounded bg-light-surface-subtle dark:bg-dark-surface-subtle border border-light-outline dark:border-dark-outline space-y-2 text-body-sm">
              <p className="font-semibold text-label-lg">Pending work queue</p>
              <Link to="/super-admin/batches" className="flex justify-between hover:underline">
                <span>Validator review batches</span>
                <span className="font-mono font-bold">
                  {batches.filter((b) => b.workflowStatus === 'To Review').length}
                </span>
              </Link>
              <Link to="/super-admin/re-evaluation" className="flex justify-between hover:underline">
                <span>Re-evaluation queue</span>
                <span className="font-mono font-bold">
                  {batches.filter((b) => b.workflowStatus === 'Re-evaluation').length}
                </span>
              </Link>
              <Link to="/super-admin/redeem" className="flex justify-between hover:underline">
                <span>Pending redeem requests</span>
                <span className="font-mono font-bold">
                  {redeemRequests.filter((r) => r.status === 'Pending').length}
                </span>
              </Link>
            </div>

            <div className="p-4 rounded bg-light-surface-subtle dark:bg-dark-surface-subtle border border-light-outline dark:border-dark-outline space-y-2 text-body-sm">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-label-lg">Top regions</p>
                <Link to="/super-admin/regions" className="text-info-blue text-label-sm hover:underline">
                  Manage
                </Link>
              </div>
              {regions.slice(0, 3).map((r) => (
                <div key={r.id} className="flex justify-between">
                  <span>{r.name}</span>
                  <span className="text-brand-lime font-semibold">Active</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Dashboard Settings Modal */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-title-lg font-bold">Dashboard Settings</h3>
              <button type="button" onClick={() => setSettingsOpen(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="space-y-2 text-body-sm">
              <p className="text-label-sm uppercase text-light-on-surface-muted font-semibold">
                Metric Cards
              </p>
              {(Object.keys(visibleCards) as (keyof typeof visibleCards)[]).map((key) => (
                <label key={key} className="flex items-center gap-2.5 cursor-pointer py-1">
                  <input
                    type="checkbox"
                    checked={visibleCards[key]}
                    onChange={(e) =>
                      setVisibleCards((prev) => ({ ...prev, [key]: e.target.checked }))
                    }
                    className="rounded text-brand-lime focus:ring-brand-green"
                  />
                  <span className="capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="px-4 py-2 rounded border border-light-outline-strong text-label-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  showToast('Dashboard settings saved');
                }}
                className="px-4 py-2 rounded bg-brand-green text-light-on-primary font-semibold text-label-lg"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
