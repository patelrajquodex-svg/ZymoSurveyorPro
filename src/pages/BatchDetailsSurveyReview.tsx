import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import type { SurveyItem } from '../data/mockData';

export const BatchDetailsSurveyReview: React.FC<{ finalReview?: boolean }> = ({ finalReview = false }) => {
  const { batchId } = useParams();
  const navigate = useNavigate();
  const { batches, surveys, regions, workTypes, updateSurvey, completeBatchReview, role } = useApp();

  const batch = batches.find((b) => b.id === batchId) || batches[0];
  const batchSurveys = surveys.filter((s) => s.batchId === batch?.id);

  const [filterTab, setFilterTab] = useState<'all' | 'pending' | 'reviewed' | 'flags'>('all');
  const [search, setSearch] = useState('');
  const [selectedSurveyId, setSelectedSurveyId] = useState<string | null>(batchSurveys[0]?.id ?? null);

  // Modals
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [classModalOpen, setClassModalOpen] = useState(false);

  // Update modal form
  const [editEmail, setEditEmail] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editComment, setEditComment] = useState('');
  const [editTag, setEditTag] = useState('Plumber');

  // Classification modal form
  const [editRegion, setEditRegion] = useState('');
  const [editWorkType, setEditWorkType] = useState('');

  const filtered = batchSurveys.filter((s) => {
    if (filterTab === 'pending' && s.status !== 'pending') return false;
    if (filterTab === 'reviewed' && s.status === 'pending') return false;
    if (filterTab === 'flags' && s.status !== 'duplicate' && s.status !== 'rejected') return false;
    const q = search.trim().toLowerCase();
    return !q || s.shopName.toLowerCase().includes(q) || s.id.toLowerCase().includes(q);
  });

  const selectedSurvey: SurveyItem | null =
    batchSurveys.find((s) => s.id === selectedSurveyId) || filtered[0] || null;

  const openUpdateModal = () => {
    if (!selectedSurvey) return;
    setEditEmail(selectedSurvey.email);
    setEditAddress(selectedSurvey.address);
    setEditComment(selectedSurvey.validatorComment);
    setEditTag(selectedSurvey.tags[0] || 'Plumber');
    setUpdateModalOpen(true);
  };

  const openClassModal = () => {
    if (!selectedSurvey) return;
    setEditRegion(selectedSurvey.region);
    setEditWorkType(selectedSurvey.workType);
    setClassModalOpen(true);
  };

  const statusBadge = (status: SurveyItem['status']) => {
    switch (status) {
      case 'approved':
        return 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container';
      case 'rejected':
        return 'bg-light-danger-container dark:bg-dark-danger-container text-light-on-danger-container dark:text-dark-on-danger-container';
      case 'duplicate':
      case 're-evaluation':
        return 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container';
      default:
        return 'bg-light-surface-muted dark:bg-dark-surface-muted text-light-on-surface-muted dark:text-dark-on-surface-muted';
    }
  };

  if (!batch) {
    return <div className="p-8 text-center">No batches found.</div>;
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-light-surface dark:bg-dark-surface p-4 rounded-md border border-light-outline dark:border-dark-outline">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(role === 'admin' ? '/admin/batches' : '/batches')}
            className="p-2 rounded hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted"
          >
            <span className="material-symbols-outlined text-[20px]">arrow_back</span>
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-mono text-headline-md font-bold">{batch.id}</h1>
              <span className="px-2.5 py-0.5 rounded-full text-label-sm bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container">
                {batch.status}
              </span>
            </div>
            <p className="text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
              {finalReview ? 'Admin Final Review Desk' : 'Batch Details & Survey Review'} ·{' '}
              {batchSurveys.length} surveys · Surveyor: {batch.surveyorName}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            completeBatchReview(batch.id, 'Completed', 'BATCH REVIEW COMPLETED');
            navigate(role === 'admin' ? '/admin/batches' : '/batches');
          }}
          className="px-4 py-2 rounded bg-brand-green hover:bg-brand-lime text-light-on-primary font-semibold text-label-lg flex items-center gap-1.5"
        >
          <span className="material-symbols-outlined text-[18px]">check_circle</span>
          <span>Complete Review</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          {(['all', 'pending', 'reviewed', 'flags'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilterTab(t)}
              className={`px-3 py-1.5 rounded text-label-md capitalize ${
                filterTab === t
                  ? 'bg-brand-green text-light-on-primary font-semibold'
                  : 'bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline text-light-on-surface-subtle'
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
          className="w-full sm:w-64 px-3 py-1.5 rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface dark:bg-dark-surface text-body-sm"
        />
      </div>

      {/* Master Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 space-y-2">
          {filtered.map((s) => (
            <div
              key={s.id}
              onClick={() => setSelectedSurveyId(s.id)}
              className={`p-3.5 rounded-md border cursor-pointer bg-light-surface dark:bg-dark-surface transition-all ${
                selectedSurvey?.id === s.id
                  ? 'border-brand-green ring-1 ring-brand-green/50'
                  : 'border-light-outline dark:border-dark-outline'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-body-md">{s.shopName}</p>
                  <p className="text-body-sm text-light-on-surface-muted mt-0.5">
                    {s.surveyType} · {s.workType}
                  </p>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase ${statusBadge(s.status)}`}>
                  {s.status}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-8">
          {selectedSurvey ? (
            <div className="p-6 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-light-outline dark:border-dark-outline">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-headline text-headline-md font-bold">{selectedSurvey.shopName}</h2>
                    <span className={`px-2.5 py-0.5 rounded-full text-label-sm uppercase ${statusBadge(selectedSurvey.status)}`}>
                      {selectedSurvey.status}
                    </span>
                  </div>
                  <p className="text-body-sm text-light-on-surface-muted mt-1">
                    {selectedSurvey.id} · Submitted {selectedSurvey.createdAt}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={openUpdateModal}
                    className="px-3 py-1.5 rounded border border-light-outline-strong dark:border-dark-outline-strong text-label-md hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[16px]">edit</span>
                    <span>Update</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSurvey(selectedSurvey.id, { status: 'approved' })}
                    className="px-3 py-1.5 rounded bg-brand-green hover:bg-brand-lime text-light-on-primary font-semibold text-label-md"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSurvey(selectedSurvey.id, { status: 'rejected' })}
                    className="px-3 py-1.5 rounded bg-danger-red text-white font-semibold text-label-md"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSurvey(selectedSurvey.id, { status: 'duplicate' })}
                    className="px-3 py-1.5 rounded bg-warning-amber text-white font-semibold text-label-md"
                  >
                    Flag Duplicate
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-body-sm">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-title-md">Reviewer Classification</h3>
                    <button
                      type="button"
                      onClick={openClassModal}
                      className="text-label-md text-info-blue hover:underline"
                    >
                      Edit Classification
                    </button>
                  </div>
                  <div>
                    <p className="text-label-sm text-light-on-surface-muted uppercase">Region</p>
                    <p className="font-medium mt-0.5">{selectedSurvey.region}</p>
                  </div>
                  <div>
                    <p className="text-label-sm text-light-on-surface-muted uppercase">Work Type</p>
                    <p className="font-medium mt-0.5">{selectedSurvey.workType}</p>
                  </div>
                  <div>
                    <p className="text-label-sm text-light-on-surface-muted uppercase">Tags</p>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {selectedSurvey.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded bg-light-surface-muted dark:bg-dark-surface-muted text-label-sm"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="font-semibold text-title-md">Professional Information</h3>
                  <div>
                    <p className="text-label-sm text-light-on-surface-muted uppercase">Phone</p>
                    <p className="font-mono mt-0.5">{selectedSurvey.phone}</p>
                  </div>
                  <div>
                    <p className="text-label-sm text-light-on-surface-muted uppercase">Email</p>
                    <p className="font-medium mt-0.5">{selectedSurvey.email}</p>
                  </div>
                  <div>
                    <p className="text-label-sm text-light-on-surface-muted uppercase">Address</p>
                    <p className="font-medium mt-0.5">{selectedSurvey.address}</p>
                  </div>
                  <div>
                    <p className="text-label-sm text-light-on-surface-muted uppercase">Validator Comment</p>
                    <p className="font-medium mt-0.5">
                      {selectedSurvey.validatorComment || 'No comment yet'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline">
              Select a survey to review.
            </div>
          )}
        </div>
      </div>

      {/* Update Survey Modal (from Validator-Admin.mp4) */}
      {updateModalOpen && selectedSurvey && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-title-lg font-bold">Update Survey</h3>
              <button type="button" onClick={() => setUpdateModalOpen(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="space-y-3 text-body-sm">
              <div>
                <label className="block text-label-md mb-1">Email</label>
                <input
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-label-md mb-1">Address</label>
                <input
                  type="text"
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  className="w-full rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-label-md mb-1">Validator Comment</label>
                <textarea
                  rows={3}
                  value={editComment}
                  onChange={(e) => setEditComment(e.target.value)}
                  placeholder="Type Comment"
                  className="w-full rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-label-md mb-1">Tags</label>
                <select
                  value={editTag}
                  onChange={(e) => setEditTag(e.target.value)}
                  className="w-full rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
                >
                  {workTypes.map((w) => (
                    <option key={w.id} value={w.name}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setUpdateModalOpen(false)}
                className="px-4 py-2 rounded border border-light-outline-strong text-label-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  updateSurvey(selectedSurvey.id, {
                    email: editEmail,
                    address: editAddress,
                    validatorComment: editComment,
                    tags: [editTag],
                  });
                  setUpdateModalOpen(false);
                }}
                className="px-4 py-2 rounded bg-brand-green hover:bg-brand-lime text-light-on-primary font-semibold text-label-lg"
              >
                Update
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Survey Classification Modal (from Validator-Admin.mp4) */}
      {classModalOpen && selectedSurvey && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-title-lg font-bold">Survey Classification</h3>
              <button type="button" onClick={() => setClassModalOpen(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="space-y-3 text-body-sm">
              <div>
                <label className="block text-label-md mb-1">Region</label>
                <select
                  value={editRegion}
                  onChange={(e) => setEditRegion(e.target.value)}
                  className="w-full rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
                >
                  {regions.map((r) => (
                    <option key={r.id} value={r.name}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-label-md mb-1">Work Type</label>
                <select
                  value={editWorkType}
                  onChange={(e) => setEditWorkType(e.target.value)}
                  className="w-full rounded border-light-outline-strong dark:border-dark-outline-strong bg-light-surface-subtle dark:bg-dark-surface-subtle px-3 py-2"
                >
                  {workTypes.map((w) => (
                    <option key={w.id} value={w.name}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setClassModalOpen(false)}
                className="px-4 py-2 rounded border border-light-outline-strong text-label-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  updateSurvey(selectedSurvey.id, { region: editRegion, workType: editWorkType });
                  setClassModalOpen(false);
                }}
                className="px-4 py-2 rounded bg-brand-green hover:bg-brand-lime text-light-on-primary font-semibold text-label-lg"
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
