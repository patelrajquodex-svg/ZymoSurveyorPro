import React, { lazy, Suspense, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ReevaluationList } from '../../components/Reevaluation';
import { useRefresh } from '../../components/dashboard';
import { ColumnsMenu, DataTable, ExportMenu, useCsv, Pager, useColumns, useDateFilter, usePager } from '../../components/table';
import type { Column } from '../../components/table';
import { Empty, Icon, PageHead, Select } from '../../components/ui';
import { dmy, findPerson, fullName, isDuplicate, STATUS_COLOR, surveyKind, surveyStatus, SURVEY_STATUSES, surveyTitle } from '../../data/model';
import type { SurveyStatus } from '../../data/model';
import type { Survey } from '../../data/types';
import { useApp } from '../../store/AppContext';
import { SelectionBar, Skeleton, useSelection } from '../../components/Live';

const SurveyMap = lazy(() => import('../../components/SurveyMap'));
type Row = Survey & { status: SurveyStatus; surveyor: string };

const COLUMNS: Column<Row>[] = [
  { key: 'surveyor', label: 'Surveyor Name', text: (r) => r.surveyor },
  { key: 'shop', label: 'Shop Name', text: (r) => surveyKind(r) },
  { key: 'work', label: 'Work Type', text: (r) => r.workTypes.join(', ') },
  { key: 'shopType', label: 'Shop Type', text: (r) => r.shopTypes.join(', ') },
  { key: 'tags', label: 'Tags', text: (r) => r.tags.join(', ') },
  { key: 'pin', label: 'Pin Code', text: (r) => r.shop?.pin ?? '' },
  { key: 'dup', label: 'Duplicate Status', text: (r) => r.duplicate, cell: (r) => <span className={`badge ${isDuplicate(r) ? 'b-soft-amber' : 'b-outline'}`}>{r.duplicate}</span> },
  { key: 'id', label: 'Survey ID', text: (r) => r.id, hidden: true },
  { key: 'batch', label: 'Batch ID', text: (r) => r.batchId, hidden: true },
  { key: 'region', label: 'Region', text: (r) => r.region, hidden: true },
  { key: 'status', label: 'Review Status', text: (r) => r.status, hidden: true },
  { key: 'created', label: 'Created At', text: (r) => dmy(r.createdAt) },
];

export const SurveysPage: React.FC = () => {
  const { db } = useApp();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const status = params.get('reviewStatus') ?? 'All';
  const [query, setQuery] = useState('');
  const [type, setType] = useState('');
  const [dup, setDup] = useState('');
  const [map, setMap] = useState(false);
  const dates = useDateFilter();
  const columns = useColumns(COLUMNS);
  const { loading, refresh } = useRefresh();

  const all: Row[] = useMemo(() => {
    const live = new Map(db.batches.filter((b) => b.state !== 'removed').map((b) => [b.id, b]));
    return db.surveys.filter((s) => !s.removed && live.has(s.batchId)).map((s) => ({ ...s, status: surveyStatus(db, s), surveyor: fullName(findPerson(db, live.get(s.batchId)?.surveyorId ?? '')) }));
  }, [db]);
  const q = query.trim().toLowerCase();
  const rows = all.filter((r) => (status === 'All' || r.status === status) && (!type || r.type === type) && (!dup || r.duplicate === dup) && dates.test(r.createdAt) && [r.surveyor, surveyKind(r), surveyTitle(r), r.tags.join(' '), r.id, r.batchId, r.shop?.pin ?? '', r.region].some((t) => t.toLowerCase().includes(q)));
  const pager = usePager(rows);
  const selection = useSelection(rows);
  const csv = useCsv('surveys', columns.shown);
  const key = rows.map((r) => `${r.id}${r.status}${r.duplicate}`).join();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const points = useMemo(() => rows.map((r) => ({ id: r.id, lat: r.lat, lng: r.lng, color: STATUS_COLOR[r.status], ring: isDuplicate(r), label: `${surveyTitle(r)} - ${surveyKind(r)} (${r.status})` })), [key]);
  const pick = (s: string) => { setParams(s === 'All' ? {} : { reviewStatus: s }); pager.setPage(1); };

  return (
    <div className="page-wide !px-4 sm:!px-6">
      <PageHead eyebrow="Survey operations" title="Surveys" text="Review survey records, duplicate checks, work type, region, shop details, and recorded locations." aside={<span className="muted font-medium">{rows.length} surveys</span>} />
      <div className="panel">
        <div className="mb-3 flex flex-wrap gap-2">{['All', ...SURVEY_STATUSES].map((s) => <button key={s} type="button" aria-pressed={status === s} className={`btn btn-sm btn-outline ${status === s ? 'on' : ''}`} onClick={() => pick(s)}>{s}</button>)}</div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[14rem] flex-1"><Icon name="search" className="muted absolute left-3 top-2" /><input className="field !pl-10" aria-label="Search surveys" placeholder="Search surveys" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
          <label className="muted flex items-center gap-2 text-sm">From <input type="date" className="field !w-40 text-base" value={dates.draft.from} onChange={(e) => dates.setDraft({ ...dates.draft, from: e.target.value })} /></label>
          <label className="muted flex items-center gap-2 text-sm">To <input type="date" className="field !w-40 text-base" value={dates.draft.to} onChange={(e) => dates.setDraft({ ...dates.draft, to: e.target.value })} /></label>
          <button type="button" className="btn btn-primary btn-icon" title="Apply date filter" aria-label="Apply date filter" onClick={dates.apply}><Icon name="check2" /></button>
          <Select aria-label="Survey type" className="!w-48" value={type} onChange={setType} options={[['', 'All survey types'], ['shop', 'Shop surveys'], ['independent', 'Independent surveys']]} />
          <Select aria-label="Duplicate status" className="!w-48" value={dup} onChange={setDup} options={[['', 'All records'], ['Possible Duplicate', 'Possible duplicates'], ['Confirmed Duplicate', 'Confirmed duplicates'], ['Needs Recheck', 'Needs recheck'], ['No Issue', 'No issue']]} />
          <button type="button" className="btn btn-icon" title="Clear filters" aria-label="Clear filters" onClick={() => { setQuery(''); setType(''); setDup(''); dates.clear(); refresh(); }}><Icon name="arrow-counterclockwise" /></button>
          <div className="flex gap-1"><button type="button" aria-pressed={!map} className={`btn btn-outline ${map ? '' : 'on'}`} onClick={() => setMap(false)}><Icon name="list-ul" /> List</button><button type="button" aria-pressed={map} className={`btn btn-outline ${map ? 'on' : ''}`} onClick={() => setMap(true)}><Icon name="map" /> Map</button></div>
        </div>
        <div className="my-3 flex justify-end gap-2"><ColumnsMenu columns={columns} /><ExportMenu name="surveys" columns={columns.shown} page={pager.rows} all={rows} /></div>
        {map ? (
          <div className="card p-3">
            <div className="flex justify-between"><h2 className="font-medium">Survey locations</h2><span className="badge b-green">{points.length} mapped</span></div>
            <p className="muted text-sm">Recorded survey locations, not live surveyor tracking.</p>
            <ul className="my-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">{SURVEY_STATUSES.map((s) => <li key={s} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS_COLOR[s] }} />{s}</li>)}<li className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border-2 border-[#7c3aed]" />Possible duplicate</li></ul>
            {points.length === 0 && <p className="muted mb-2">No surveys with valid saved coordinates match these filters.</p>}
            <Suspense fallback={<div className="h-[440px]">Loading map...</div>}><SurveyMap points={points} /></Suspense>
            <p className="muted mt-2 text-sm">Only surveys saved to the server appear here. Unsynced drafts and partly filled forms on a phone are not visible to Super Admin.</p>
          </div>
        ) : loading ? <Skeleton label="Loading surveys" /> : (
          <>
            <DataTable select={selection} columns={columns.shown} rows={pager.rows} empty={<Empty title="No surveys found" text="Try clearing search, date, or duplicate filters." />} actions={(r) => <button type="button" className="btn btn-primary btn-icon" aria-label={`Open ${r.id}`} onClick={() => navigate(`/batches/${r.batchId}`)}><Icon name="search" /></button>} />
            <Pager pager={pager} />
            <SelectionBar selection={selection} name={(id) => { const r = rows.find((x) => x.id === id); return r ? surveyTitle(r) : id; }} one={(id) => <button type="button" onClick={() => { const r = rows.find((x) => x.id === id); if (r) navigate(`/batches/${r.batchId}?survey=${id}`); }}><Icon name="search" /> Open</button>}>
              <button type="button" onClick={() => csv(rows.filter((r) => selection.has(r.id)), 'selected')}><Icon name="cloud-download" /> Export</button>
            </SelectionBar>
          </>
        )}
      </div>
    </div>
  );
};

export const RevaluationPage: React.FC = () => (
  <div className="page !px-4 sm:!px-9"><h1 className="mb-3 text-xl font-medium">Re-evaluation</h1><ReevaluationList /></div>
);
