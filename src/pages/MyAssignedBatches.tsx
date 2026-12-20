import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import type { BatchItem } from '../data/mockData';

export const MyAssignedBatches: React.FC<{ adminMode?: boolean }> = ({ adminMode = false }) => {
  const { batches, surveys, showToast } = useApp();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<BatchItem['workflowStatus']>('To Review');
  const [search, setSearch] = useState('');
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(batches[0]?.id ?? null);

  const filtered = batches.filter((b) => {
    const matchesTab = b.workflowStatus === activeTab;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      b.id.toLowerCase().includes(q) ||
      b.surveyorName.toLowerCase().includes(q) ||
      b.assignedValidator.toLowerCase().includes(q);
    return matchesTab && matchesSearch;
  });

  const selectedBatch = batches.find((b) => b.id === selectedBatchId) || filtered[0] || null;
  const batchSurveys = selectedBatch ? surveys.filter((s) => s.batchId === selectedBatch.id) : [];

  const handleExportCsv = () => {
    const headers = ['Batch ID', 'Surveyor', 'Type', 'Workflow Status', 'Reward Status', 'Status', 'Created At'];
    const rows = filtered.map((b) => [
      b.id,
      b.surveyorName,
      b.batchType,
      b.workflowStatus,
      b.rewardStatus,
      b.status,
      b.createdAt,
    ]);
    const csv = [headers, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zymo-batches-${activeTab.toLowerCase().replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported batches to CSV');
  };

  const tabs: BatchItem['workflowStatus'][] = ['To Review', 'In Progress', 'Re-evaluation', 'Completed'];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg font-bold">
            {adminMode ? 'Admin Assigned Batches' : 'My Assigned Batches'}
          </h1>
          <p className="text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted mt-0.5">
            {adminMode
              ? 'Final admin review queue and batch reward readiness'
              : 'Review assigned survey batches and classify shop details'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3.5 py-2 rounded bg-brand-green hover:bg-brand-lime text-light-on-primary font-semibold text-label-lg flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[18px]">download</span>
            <span>Export</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
          <span className="text-label-sm uppercase text-light-on-surface-muted dark:text-dark-on-surface-muted">
            Validation Pending
          </span>
          <p className="font-display text-headline-lg font-bold mt-1">
            {batches.filter((b) => b.workflowStatus === 'To Review').length}
          </p>
        </div>
        <div className="p-4 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
          <span className="text-label-sm uppercase text-light-on-surface-muted dark:text-dark-on-surface-muted">
            Total Batches
          </span>
          <p className="font-display text-headline-lg font-bold mt-1">{batches.length}</p>
        </div>
        <div className="p-4 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
          <span className="text-label-sm uppercase text-light-on-surface-muted dark:text-dark-on-surface-muted">
            Total Surveys
          </span>
          <p className="font-display text-headline-lg font-bold mt-1">{surveys.length}</p>
        </div>
        <div className="p-4 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
          <span className="text-label-sm uppercase text-light-on-surface-muted dark:text-dark-on-surface-muted">
            Review Flags
          </span>
          <p className="font-display text-headline-lg font-bold mt-1">
            {batches.reduce((s, b) => s + b.reviewFlags, 0)}
          </p>
        </div>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-light-surface dark:bg-dark-surface p-3 rounded-md border border-light-outline dark:border-dark-outline">
        <div className="flex flex-wrap items-center gap-1.5">
          {tabs.map((tab) => {
            const count = batches.filter((b) => b.workflowStatus === tab).length;
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-3.5 py-1.5 rounded text-label-lg flex items-center gap-2 transition-colors ${
                  active
                    ? 'bg-brand-green text-light-on-primary font-semibold'
                    : 'bg-light-surface-muted dark:bg-dark-surface-muted text-light-on-surface-subtle dark:text-dark-on-surface-subtle hover:bg-light-outline dark:hover:bg-dark-outline'
                }`}
              >
                <span>{tab}</span>
                <span className="px-1.5 py-0.2 rounded-full text-[11px] bg-black/10 dark:bg-white/10">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <span className="material-symbols-outlined text-[18px] absolute left-3 top-1/2 -translate-y-1/2 text-light-on-surface-muted">
            search
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search batch, surveyor, reviewer..."
            className="w-full pl-9 pr-3 py-1.5 rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle text-body-sm"
          />
        </div>
      </div>

      {/* Master-Detail Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left List */}
        <div className="lg:col-span-7 space-y-2.5">
          {filtered.length === 0 ? (
            <div className="p-8 text-center rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
              <p className="font-semibold text-body-md">No matching batches</p>
              <p className="text-body-sm text-light-on-surface-muted mt-1">
                Change the tab or search text.
              </p>
            </div>
          ) : (
            filtered.map((batch) => {
              const count = surveys.filter((s) => s.batchId === batch.id).length;
              const pendingCount = surveys.filter(
                (s) => s.batchId === batch.id && s.status === 'pending'
              ).length;
              const isSelected = selectedBatch?.id === batch.id;
              return (
                <div
                  key={batch.id}
                  onClick={() => setSelectedBatchId(batch.id)}
                  className={`p-4 rounded-md border cursor-pointer transition-all bg-light-surface dark:bg-dark-surface ${
                    isSelected
                      ? 'border-brand-green ring-1 ring-brand-green/50'
                      : 'border-light-outline dark:border-dark-outline hover:border-light-outline-strong'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-mono-md font-semibold">{batch.id}</p>
                      <p className="text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted mt-0.5">
                        {batch.batchType} · {count} surveys · {pendingCount} pending ·{' '}
                        {batch.reviewFlags > 0 ? `${batch.reviewFlags} flags` : 'No review flags'}
                      </p>
                      <p className="text-body-sm text-light-on-surface-subtle dark:text-dark-on-surface-subtle mt-1">
                        Surveyor: <span className="font-medium">{batch.surveyorName}</span> · Validator:{' '}
                        <span className="font-medium">{batch.assignedValidator}</span>
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-label-sm bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container whitespace-nowrap">
                      {batch.status}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Detail Panel */}
        <div className="lg:col-span-5">
          {selectedBatch ? (
            <div className="p-5 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline space-y-4 sticky top-20">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline dark:border-dark-outline">
                <div>
                  <span className="text-label-sm uppercase text-light-on-surface-muted">Batch</span>
                  <h2 className="font-mono text-title-md font-bold">{selectedBatch.id}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/batches/${selectedBatch.id}`)}
                  className="px-4 py-1.5 rounded bg-brand-green hover:bg-brand-lime text-light-on-primary font-semibold text-label-lg flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[18px]">open_in_new</span>
                  <span>Open</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-body-sm">
                <div>
                  <p className="text-label-sm text-light-on-surface-muted uppercase">Assigned Validator</p>
                  <p className="font-medium mt-0.5">{selectedBatch.assignedValidator}</p>
                </div>
                <div>
                  <p className="text-label-sm text-light-on-surface-muted uppercase">Assigned Admin</p>
                  <p className="font-medium mt-0.5">{selectedBatch.assignedAdmin}</p>
                </div>
                <div>
                  <p className="text-label-sm text-light-on-surface-muted uppercase">Workflow Status</p>
                  <p className="font-medium mt-0.5">{selectedBatch.workflowStatus}</p>
                </div>
                <div>
                  <p className="text-label-sm text-light-on-surface-muted uppercase">Reward Status</p>
                  <p className="font-medium mt-0.5">{selectedBatch.rewardStatus}</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-light-outline dark:border-dark-outline text-center">
                <div className="p-2.5 rounded bg-light-surface-subtle dark:bg-dark-surface-subtle">
                  <p className="text-[11px] text-light-on-surface-muted uppercase">Total</p>
                  <p className="font-display font-bold text-title-md">{batchSurveys.length}</p>
                </div>
                <div className="p-2.5 rounded bg-light-surface-subtle dark:bg-dark-surface-subtle">
                  <p className="text-[11px] text-light-on-surface-muted uppercase">Approved</p>
                  <p className="font-display font-bold text-title-md text-brand-lime">
                    {batchSurveys.filter((s) => s.status === 'approved').length}
                  </p>
                </div>
                <div className="p-2.5 rounded bg-light-surface-subtle dark:bg-dark-surface-subtle">
                  <p className="text-[11px] text-light-on-surface-muted uppercase">Rejected</p>
                  <p className="font-display font-bold text-title-md text-danger-red">
                    {batchSurveys.filter((s) => s.status === 'rejected').length}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline text-light-on-surface-muted">
              Select a batch to inspect details.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
