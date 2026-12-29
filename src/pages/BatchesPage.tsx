import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ReevaluationList } from '../components/Reevaluation';
import { ColumnsMenu, ExportMenu, useColumns } from '../components/table';
import type { Column } from '../components/table';
import { useRefresh } from '../components/dashboard';
import { BatchRoute } from '../components/Road';
import { morph, Slide } from '../components/Motion';
import { PillPlate, Roll } from '../components/Touch';
import { cue } from '../feel';
import { Confirm, Empty, Icon, PageHead } from '../components/ui';
import { batchInfo, dmy } from '../data/model';
import type { Batch } from '../data/types';
import { useApp, useUser } from '../store/AppContext';
import { Skeleton } from '../components/Live';

type Row = Batch & { info: ReturnType<typeof batchInfo> };

const COLUMNS: Column<Row>[] = [
  { key: 'id', label: 'Batch ID', text: (r) => r.id },
  { key: 'surveyor', label: 'Surveyor Name', text: (r) => r.info.surveyor },
  { key: 'surveyorId', label: 'Surveyor Zymo ID', text: (r) => r.surveyorId, hidden: true },
  { key: 'workflow', label: 'Workflow Status', text: (r) => r.info.workflow },
  { key: 'reward', label: 'Reward Status', text: (r) => r.info.reward },
  { key: 'type', label: 'Batch Type', text: (r) => r.info.type },
  { key: 'total', label: 'Total Surveys', text: (r) => r.info.total },
  { key: 'pending', label: 'Pending Surveys', text: (r) => r.info.pending },
  { key: 'validator', label: 'Assigned Validator', text: (r) => r.info.validator },
  { key: 'admin', label: 'Assigned Admin', text: (r) => r.info.admin },
  { key: 'approved', label: 'Approved Surveys', text: (r) => r.info.approved },
  { key: 'rejected', label: 'Rejected Surveys', text: (r) => r.info.rejected },
  { key: 'duplicates', label: 'Duplicate Surveys', text: (r) => r.info.duplicates },
  { key: 'adminId', label: 'Admin Zymo ID', text: (r) => r.adminId, hidden: true },
  { key: 'validatorId', label: 'Validator Zymo ID', text: (r) => r.validatorId, hidden: true },
  { key: 'created', label: 'Created At', text: (r) => dmy(r.createdAt) },
];

const sentence = (t: string) => t.charAt(0) + t.slice(1).toLowerCase();
const badge = (w: string) => (w === 'Ready for rewards' ? 'b-sky' : w === 'Rewards credited' ? 'b-green' : 'b-amber');

const cardOf = (id: string) => document.querySelector<HTMLElement>(`[data-batch="${id}"]`);

const Selected: React.FC<{ row?: Row }> = ({ row }) => {
  const navigate = useNavigate();
  const { act, toast } = useApp();
  const user = useUser();
  const [archive, setArchive] = useState(false);
  if (!row) return <Empty title="Select a batch" text="Details will appear here." />;
  const { info } = row;
  const kinds = [['Independent Surveys', info.list.filter((s) => s.type === 'independent')], ['Shop Surveys', info.list.filter((s) => s.type === 'shop')]] as const;
  const setState = (state: Batch['state'], text: string, undo?: () => void) => {
    act((d) => { const b = d.batches.find((x) => x.id === row.id); if (b) b.state = state; }, { module: 'batches', action: `Batch ${state === 'live' ? 'restored' : state}`, details: row.id });
    toast(text, 'success', undo);
    setArchive(false);
  };
  return (
    <>
      <div className="flex items-start justify-between gap-2 p-4">
        <div className="min-w-0"><p className="stat-label">Selected batch</p><p className="id text-[1.05rem] font-medium">{row.id}</p><p className="muted text-sm">{info.surveyor} - {dmy(row.createdAt)}</p></div>
        <button type="button" className="btn btn-primary btn-sm !py-1" onClick={() => morph(cardOf(row.id), () => navigate(`/batches/${row.id}`), '[data-batch-open]')}><Icon name="search" /> Open</button>
      </div>
      <div className="rule space-y-3 p-4">
        <dl className="space-y-3">
          {[['Assigned validator', info.validator], ['Assigned admin', info.admin], ['Workflow status', info.workflow], ['Reward status', info.reward], ['Stage', row.stage]].map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="muted">{k}</dt><dd className="text-right font-medium">{k === 'Stage' ? sentence(v) : v}</dd></div>)}
        </dl>
        <div className="rule grid grid-cols-3 gap-x-3 gap-y-4 pt-4">
          {([['Total', info.total], ['Fully approved', info.approved], ['Validator pending', info.validatorPending], ['Admin pending', info.adminPending], ['Rejected surveys', info.rejected], ['Duplicate flags', info.duplicates]] as const).map(([k, v]) => <div key={k}><p className="text-xl font-semibold tabular-nums">{v}</p><p className="muted text-xs">{k}</p></div>)}
        </div>
        <p className="rule pt-4 font-medium">Survey breakdown</p>
        {kinds.filter(([, l]) => l.length > 0).map(([name, list]) => {
          const ok = list.filter((s) => s.validator === 'Approved' && s.admin === 'Approved').length;
          const waiting = list.filter((s) => s.validator === 'Pending' || (s.validator === 'Approved' && s.admin === 'Pending')).length;
          return (
            <div key={name} className="flex items-center justify-between">
              <div><p className="font-medium">{name}</p><p className="muted text-sm">{list.length} surveys recorded</p></div>
              {waiting ? <span className="badge b-amber">{waiting} pending</span> : ok ? <span className="badge b-green">{ok} approved</span> : <span className="badge b-red">{list.length} rejected</span>}
            </div>
          );
        })}
        {user.role === 'super_admin' && row.state !== 'live' && <button type="button" className="btn btn-primary w-full" onClick={() => setState('live', 'Batch restored.')}>Restore batch</button>}
        {user.role === 'super_admin' && row.state === 'live' && row.stage === 'REWARD CREDITED' && <button type="button" className="btn btn-outline w-full" onClick={() => setArchive(true)}><Icon name="archive" /> Archive batch</button>}
      </div>
      {archive && <Confirm text="Move this completed batch to the archive? You can restore it later." yes="Archive" onYes={() => setState('archived', 'Batch archived.', () => setState('live', 'Batch restored.'))} onClose={() => setArchive(false)} />}
    </>
  );
};

export const BatchesPage: React.FC = () => {
  const { db } = useApp();
  const user = useUser();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState('');
  const navigate = useNavigate();
  const { loading, refresh } = useRefresh();
  const columns = useColumns(COLUMNS);
  const isSuper = user.role === 'super_admin';
  const isAdmin = user.role === 'admin';

  const rows: Row[] = db.batches.filter((b) => isSuper || (b.state === 'live' && (isAdmin ? b.adminId === user.id : b.validatorId === user.id))).map((b) => ({ ...b, info: batchInfo(db, b) }));
  const live = rows.filter((r) => r.state === 'live');
  const requests = db.reevaluations.filter((r) => r.assignedTo === user.id && r.status === 'Pending review');
  const mineActive = (r: Row) => r.stage === (isAdmin ? 'VALIDATOR REVIEW COMPLETED' : 'SUBMITTED FOR APPROVAL');
  const started = (r: Row) => r.info.list.some((s) => (isAdmin ? s.admin !== 'Pending' : s.validator !== 'Pending'));

  const tabs: [key: string, label: string, list: Row[]][] = isSuper
    ? [
        ['all', 'All', live],
        ['active', 'In review', live.filter((r) => r.info.workflow === 'In review')],
        ['flags', 'Review flags', live.filter((r) => r.info.rejected || r.info.duplicates)],
        ['reward-ready', 'Ready for rewards', live.filter((r) => r.stage === 'BATCH REVIEW COMPLETED')],
        ['completed', 'Rewards credited', live.filter((r) => r.stage === 'REWARD CREDITED')],
        ['legacy-completed', 'Legacy complete', []],
      ]
    : [
        ['review', 'To Review', live.filter((r) => mineActive(r) && !started(r))],
        ['progress', 'In Progress', live.filter((r) => mineActive(r) && started(r))],
        ['revaluation', 'Re-evaluation', []],
        ['completed', 'Completed', live.filter((r) => !mineActive(r))],
      ];
  const extra: Record<string, Row[]> = { removed: rows.filter((r) => r.state === 'removed'), archived: rows.filter((r) => r.state === 'archived') };
  const tab = params.get('tab') ?? tabs[0][0];
  const base = extra[tab] ?? (tabs.find(([k]) => k === tab) ?? tabs[0])[2];
  const q = query.trim().toLowerCase();
  const list = base.filter((r) => [r.id, r.info.surveyor, r.info.validator, r.info.admin, r.surveyorId].some((t) => t.toLowerCase().includes(q)));
  const current = list.find((r) => r.id === selected) ?? list[0];
  const sum = (f: (r: Row) => number) => live.reduce((t, r) => t + f(r), 0);
  const stats: [string, number][] = isSuper
    ? [['Open reviews', sum((r) => r.info.validatorPending)], ['Total batches', live.length], ['Total surveys', sum((r) => r.info.total)], ['Review flags', live.filter((r) => r.info.rejected || r.info.duplicates).length]]
    : [[`${user.roleLabel} pending`, sum((r) => (mineActive(r) ? (isAdmin ? r.info.adminPending : r.info.validatorPending) : 0))], ['Total batches', live.length], ['Total surveys', sum((r) => r.info.total)], ['Review flags', live.filter((r) => r.info.rejected || r.info.duplicates).length]];
  const open = (id: string) => morph(cardOf(id), () => navigate(`/batches/${id}`), '[data-batch-open]');
  const go = (key: string) => { setParams(key === tabs[0][0] ? {} : { tab: key }); setSelected(''); };
  const inRevaluation = tab === 'revaluation';

  return (
    <div className="page !px-4 sm:!px-9">
      <PageHead
        eyebrow={isSuper ? 'Zymo review system' : `${user.roleLabel} review`}
        title={isSuper ? 'Super Admin Control Room' : 'My Assigned Batches'}
        text={isSuper ? 'Track review progress, flagged outcomes, and reward credits.' : undefined}
        aside={<><span className="muted mr-1 font-medium">{inRevaluation ? requests.length : list.length} results</span><span className="flex gap-2 text-base"><ColumnsMenu columns={columns} /><ExportMenu name="batch_review_list" columns={columns.shown} page={list} all={list} /></span></>}
      />
      <div className="metrics">{stats.map(([k, v]) => <div key={k} className="metric"><p className="stat-label">{k}</p><p className="figure mt-2"><Roll value={v} /></p></div>)}</div>
      <div className="my-3 flex flex-wrap items-center gap-2">
        {tabs.map(([key, label, l]) => (
          <button key={key} type="button" aria-pressed={tab === key} className={`pill ${tab === key ? 'on' : ''}`} onClick={() => { cue('tab'); go(key); }}>{tab === key && <PillPlate group="batch-tabs" />}{label} <span className="count"><Roll value={key === 'revaluation' ? requests.length : l.length} /></span></button>
        ))}
        {isSuper && (
          <>
            <span className="muted px-1">|</span>
            <button type="button" title="Removed records" aria-label="Removed records" aria-pressed={tab === 'removed'} className={`rounded px-2 py-1 text-[var(--danger)] ${tab === 'removed' ? 'bg-[var(--chip)]' : ''}`} onClick={() => go('removed')}><Icon name="trash" /></button>
            <button type="button" title="Archived batches" aria-label="Archived batches" aria-pressed={tab === 'archived'} className={`rounded px-2 py-1 text-[var(--muted)] ${tab === 'archived' ? 'bg-[var(--chip)]' : ''}`} onClick={() => go('archived')}><Icon name="archive" /></button>
          </>
        )}
      </div>
      {inRevaluation ? <div className="card p-4"><ReevaluationList mine /></div> : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(280px,29%)]">
          <div className="card flex flex-col lg:h-[620px]">
            <div className="flex items-center gap-4 p-3" style={{ borderBottom: '1px solid var(--line)' }}>
              <div className="relative flex-1 sm:max-w-[52%]"><Icon name="search" className="muted absolute left-3 top-2" /><input className="field !pl-10" aria-label="Search batches" placeholder="Search batch, surveyor, reviewer" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
              <span className="muted mx-auto hidden text-sm font-medium sm:inline">{list.length} results</span>
              <button type="button" className="btn btn-outline btn-icon" aria-label="Refresh batches" onClick={refresh}><Icon name="arrow-clockwise" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-3" data-elastic="">
              <Slide at={[...tabs.map(([k]) => k), 'removed', 'archived'].indexOf(tab)} className="cascade space-y-2">
              {loading ? <Skeleton label="Loading batches" /> : list.length === 0 ? <Empty title="No matching batches" text="Change the tab or search text." /> : list.map((r) => {
                const { info } = r;
                const ready = !isSuper && mineActive(r) && info.pending === 0;
                return (
                  <button key={r.id} type="button" data-batch={r.id} className={`row-card ${current?.id === r.id ? 'on' : ''}`} onDoubleClick={() => open(r.id)} onClick={(e) => (e.detail === 0 && current?.id === r.id ? open(r.id) : setSelected(r.id))}>
                    <span className="flex items-start justify-between gap-2"><span className="id font-medium">{r.id}</span><span className={`badge ${badge(info.workflow)}`}>{info.workflow}</span></span>
                    <span className="muted block text-sm">{info.surveyor}</span>
                    <span className="muted mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                      <span>{info.type}</span><span>{info.total} surveys</span><span>{info.submitted ? `${info.pending} pending` : 'Not submitted'}</span><span>{dmy(r.createdAt)}</span>
                      {info.rejected ? <span className="chip bad">{info.rejected} rejected</span> : info.duplicates ? <span className="chip bad">{info.duplicates} duplicate</span> : <span>No review flags</span>}
                      {ready && <span className="chip ok">Ready to complete review</span>}
                    </span>
                    <BatchRoute batch={r} info={info} />
                  </button>
                );
              })}
              </Slide>
            </div>
          </div>
          <div className={`card overflow-y-auto lg:h-[620px] ${current ? '' : 'p-2'}`}><Selected key={current?.id} row={current} /></div>
        </div>
      )}
    </div>
  );
};
