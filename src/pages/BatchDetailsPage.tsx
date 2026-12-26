import React, { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { MultiSelect, SurveyDetails } from '../components/SurveyDetails';
import { BatchRoute } from '../components/Road';
import { Confirm, decisionBadge, Empty, Field, Icon, Info, Modal, Select } from '../components/ui';
import { HoldButton, Stamp, TabLine } from '../components/Touch';
import { cue } from '../feel';
import { useKeys } from '../keys';
import { batchInfo, findPerson, isClassified, isDuplicate, isRejected, isVerified, newId, nowIso, pickReviewer, payFor, points2, reverifyPoints, surveyKind, surveyTitle } from '../data/model';
import type { Shortcut } from '../keys';
import type { Pay } from '../data/model';
import type { Database, Survey } from '../data/types';
import { matchesFor, useFound, useShops } from '../components/ShopMatches';
import { corrected, fieldChecks, NOT_CHECKED } from '../data/shops';
import { useApp, useUser } from '../store/AppContext';

export const REJECT_REASONS = ['Incomplete Information', 'Duplicate Submission', 'Incorrect Location', 'Unclear Photos', 'Other'];

/** Records the in-app message that the surveyor receives. */
export const notifyUser = (d: Database, title: string, message: string, by = 'system') => {
  d.notifications.unshift({ id: newId('NT', 8), at: nowIso(), title, message, channel: 'Internal app', image: false, target: 'direct', status: 'Failed', requested: 1, sent: 0, failed: 1, by, note: 'The surveyor app is not connected to this portal yet.' });
};
export const ring = (d: Database, to: string, title: string, text: string) => {
  d.bell.unshift({ id: newId('BL', 8), to, title, text, at: nowIso(), read: false });
};

const RejectModal: React.FC<{ survey: Survey; onReject: (reason: string, comment: string) => void; onClose: () => void }> = ({ survey, onReject, onClose }) => {
  const [reason, setReason] = useState('');
  const [comment, setComment] = useState('');
  return (
    <Modal title="Reject Survey" onClose={onClose} footer={<><button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button><button type="button" className="btn btn-danger" disabled={!reason || (reason === 'Other' && !comment.trim())} onClick={() => onReject(reason === 'Other' ? comment.trim() : reason, comment.trim())}>Reject</button></>}>
      <p className="mb-3">{surveyTitle(survey)} <span className="muted">({survey.id})</span></p>
      <Field label="Reason" className="mb-3"><Select value={reason} onChange={setReason} options={[['', 'Select...'], ...REJECT_REASONS.map((r): [string, string] => [r, r])]} /></Field>
      <Field label="Comment"><textarea className="field" rows={3} value={comment} onChange={(e) => setComment(e.target.value)} /></Field>
    </Modal>
  );
};

const UpdateModal: React.FC<{ survey: Survey; onClose: () => void }> = ({ survey, onClose }) => {
  const { act, toast } = useApp();
  const [form, setForm] = useState({ email: survey.email, address: survey.address, comment: survey.comment, tags: survey.tags });
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    act((d) => { const s = d.surveys.find((x) => x.id === survey.id); if (s) Object.assign(s, form, { updatedAt: nowIso() }); }, { module: 'survey', action: 'Update survey', details: survey.id });
    toast('Survey updated.');
    onClose();
  };
  return (
    <Modal title="Update Survey" onClose={onClose} footer={<><button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button><button type="submit" form="update-survey" className="btn btn-primary">Update</button></>}>
      <form id="update-survey" onSubmit={save} className="space-y-3">
        <Field label="Email"><input type="email" className="field" placeholder="Enter email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
        <Field label="Address"><textarea className="field" rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
        <Field label="Validator Comment"><textarea className="field" rows={2} placeholder="Type Comment" value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} /></Field>
        <Field label="Tags"><MultiSelect free options={[]} placeholder="Type a tag and press Enter" value={form.tags} onChange={(tags) => setForm({ ...form, tags })} /></Field>
      </form>
    </Modal>
  );
};

/** How the surveyor's points for this batch add up. */
const CreditSum: React.FC<{ surveys: Survey[]; db: Database }> = ({ surveys, db }) => {
  const { rewards } = db;
  const pays = surveys.map((s) => payFor(db, s));
  const count = (kind: Pay) => pays.filter((p) => p.kind === kind).length;
  const rows: [string, number, number][] = [['New shops', count('new'), rewards.shopPoints], [`Reverified shops (${rewards.reverifyPercent}%)`, count('reverified'), reverifyPoints(rewards)], ['Shops already verified', count('already paid'), 0], ['Worker surveys', count('worker'), rewards.normalPoints]];
  return (
    <table className="table mb-4"><tbody>
      {rows.filter(([, n]) => n > 0).map(([label, n, each]) => <tr key={label}><td>{label}</td><td className="text-right tabular-nums">{n} x {each}</td><td className="text-right tabular-nums">{points2(n * each)}</td></tr>)}
      <tr><td className="font-medium" colSpan={2}>Surveyor receives</td><td className="text-right font-medium tabular-nums">{points2(pays.reduce((t, p) => t + p.points, 0))} points</td></tr>
    </tbody></table>
  );
};

const ReviewKeys: React.FC<{ keys: Shortcut[] }> = ({ keys }) => { useKeys(keys); return null; };

type Dialog = '' | 'reject' | 'update' | 'complete' | 'credit' | 'credited' | 'remove-batch' | 'remove-survey';

/** Starts fresh for every batch, and opens the survey named in the address when there is one. */
export const BatchDetailsPage: React.FC = () => {
  const { batchId = '' } = useParams();
  const wanted = useSearchParams()[0].get('survey') ?? '';
  return <Details key={`${batchId} ${wanted}`} batchId={batchId} wanted={wanted} />;
};

const Details: React.FC<{ batchId: string; wanted: string }> = ({ batchId, wanted }) => {
  const { db, act, toast } = useApp();
  const user = useUser();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState('All');
  const [selected, setSelected] = useState(wanted);
  const [dialog, setDialog] = useState<Dialog>('');
  const [stamped, setStamped] = useState('');
  const close = () => setDialog('');

  const shopList = useShops();
  const found = useFound(shopList);

  const isSuper = user.role === 'super_admin';
  const isAdmin = user.role === 'admin';
  const batch = db.batches.find((b) => b.id === batchId);
  if (!batch || !(isSuper || (batch.state === 'live' && (isAdmin ? batch.adminId : batch.validatorId) === user.id))) {
    return <div className="page flex flex-col items-center"><Empty figure="loupe" title="Batch not found" text="It may have been removed or assigned to someone else" /><Link to="/batches" className="btn btn-outline mt-4">Back to batches</Link></div>;
  }

  const info = batchInfo(db, batch);
  const mine = batch.stage === (isAdmin ? 'VALIDATOR REVIEW COMPLETED' : 'SUBMITTED FOR APPROVAL') && !isSuper;
  const field = isAdmin ? 'admin' : 'validator';
  const isOpen = (s: Survey) => (isAdmin ? s.validator === 'Approved' && s.admin === 'Pending' : s.validator === 'Pending');
  const waiting = isSuper ? (s: Survey) => s.validator === 'Pending' || (s.validator === 'Approved' && s.admin === 'Pending') : isOpen;
  const q = query.trim().toLowerCase();
  const list = info.list.filter((s) => (tab === 'All' || (tab === 'Pending' ? waiting(s) : tab === 'Reviewed' ? !waiting(s) : s.priority || isDuplicate(s))) && [surveyTitle(s), surveyKind(s), s.id].some((t) => t.toLowerCase().includes(q)));
  const survey = list.find((s) => s.id === selected) ?? list[0];
  const index = survey ? list.indexOf(survey) : -1;
  const canReview = mine && !!survey && isOpen(survey);
  const openCount = info.list.filter(isOpen).length;
  // A shop that resembles a listed one needs the validator's answer first, because it decides the points.
  const needsListing = !isAdmin && survey?.type === 'shop' && !survey.listing && (!shopList || matchesFor(shopList, found, survey).length > 0);
  const canApprove = canReview && isClassified(survey) && !needsListing;

  const decide = (decision: 'Approved' | 'Rejected', reason = '', comment = '') => {
    if (!survey) return;
    act((d) => {
      const s = d.surveys.find((x) => x.id === survey.id);
      if (!s) return;
      s[field] = decision;
      if (decision === 'Approved' && s.type === 'shop' && !s.listing) s.listing = { shopId: '', name: '', signals: [], by: user.id, at: nowIso() };
      if (decision === 'Approved' && s.listing?.shopId) {
        const listed = shopList?.byId.get(s.listing.shopId);
        if (listed && s.shop) {
          // The surveyor stood in the shop, so what the scraped record lacks is filled in from the survey.
          const old = d.shopChecks[listed.id] ?? NOT_CHECKED;
          const lacks = new Set(fieldChecks(corrected(listed, old), old.confirmed).filter((f) => f.state !== 'ok').map((f) => f.key));
          const { name, address, pin, contact, website } = s.shop;
          const seen = { name, type: s.shopTypes.join(', '), address: `${address}, ${pin}`, pin, phone: contact };
          const fill = Object.fromEntries(Object.entries(seen).filter(([k, v]) => v && lacks.has(k as keyof typeof seen)));
          d.shopChecks[listed.id] = { ...old, fixes: { ...old.fixes, ...fill, ...(website && !listed.website && !old.fixes.website ? { website } : {}) }, status: 'exists', reason: '', by: user.id, at: nowIso(), surveyId: old.surveyId ?? s.id };
        }
      }
      s.reason = reason;
      if (comment) s.comment = comment;
      s.updatedAt = nowIso();
      notifyUser(d, `Survey review ${decision.toLowerCase()}`, `${s.id}: ${field} review ${decision.toLowerCase()}. ${reason || 'Open your batch for current progress.'}`);
    }, { module: 'survey', action: `Survey ${decision.toLowerCase()}`, details: survey.id });
    setStamped(survey.id);
    cue(decision === 'Approved' ? 'approve' : 'reject');
    toast(`Survey ${decision.toLowerCase()}.`);
    close();
  };

  const complete = () => {
    let next = '';
    act((d) => {
      const b = d.batches.find((x) => x.id === batch.id);
      if (!b) return;
      const nothingLeft = !d.surveys.some((s) => s.batchId === b.id && !s.removed && s.validator === 'Approved');
      if (isAdmin) b.stage = 'BATCH REVIEW COMPLETED';
      else {
        const reviewer = b.adminId ? findPerson(d, b.adminId) : pickReviewer(d, 'Admin');
        b.adminId = reviewer?.id ?? '';
        b.stage = nothingLeft ? 'BATCH REVIEW COMPLETED' : 'VALIDATOR REVIEW COMPLETED';
        if (reviewer && !nothingLeft) {
          next = `${reviewer.first} ${reviewer.last}`;
          ring(d, reviewer.id, 'Batch assigned to you', `${b.id}: ready for your final review.`);
        }
      }
      if (b.stage === 'BATCH REVIEW COMPLETED') ring(d, 'super_admin', 'Batch ready for rewards', `${b.id}: review completed.`);
    }, { module: 'batches', action: 'Complete review', details: batch.id });
    cue('complete');
    toast(next ? `Review completed. Sent to ${next} for final review.` : 'Review completed. Sent to Super Admin.');
    navigate('/batches');
  };

  const credit = () => {
    act((d) => {
      const b = d.batches.find((x) => x.id === batch.id);
      if (!b || b.stage !== 'BATCH REVIEW COMPLETED') return;
      const r = d.rewards;
      const ok = d.surveys.filter((s) => s.batchId === b.id && !s.removed && isVerified(s));
      const add = (userId: string, points: number) => userId && points > 0 && d.credits.push({ id: newId('CR', 8), userId, batchId: b.id, points, at: nowIso() });
      const earned = points2(ok.map((s) => (s.paid = payFor(d, s).points)).reduce((t, n) => t + n, 0));
      add(b.surveyorId, earned);
      add(b.validatorId, r.validatorPoints);
      add(b.adminId, r.adminPoints);
      b.stage = 'REWARD CREDITED';
      notifyUser(d, 'Rewards credited', `${earned} points credited for batch ${b.id}.`);
      for (const id of [b.validatorId, b.adminId]) if (id) ring(d, id, 'Rewards credited', `Points credited for batch ${b.id}.`);
    }, { module: 'survey', action: 'Credit wallet', details: batch.id });
    cue('paid');
    setDialog('credited');
  };

  const removeBatch = () => {
    act((d) => { const b = d.batches.find((x) => x.id === batch.id); if (b) b.state = 'removed'; }, { module: 'batches', action: 'Batch removed', details: batch.id });
    toast('Batch moved to removed records.');
    navigate('/batches');
  };
  const removeSurvey = () => {
    if (!survey) return;
    act((d) => {
      const s = d.surveys.find((x) => x.id === survey.id);
      if (s) s.removed = true;
      notifyUser(d, 'Survey records removed by Super Admin', `${survey.id}. Open Batches > Removed records or contact Support.`, user.email);
    }, { module: 'survey', action: 'Survey removed', details: survey.id });
    toast('Survey removed.');
    close();
  };

  return (
    <div className="page-wide !px-4 sm:!px-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <button type="button" className="btn btn-light btn-icon mt-1" aria-label="Back to batches" onClick={() => navigate('/batches')}><Icon name="arrow-left" /></button>
          <div className="min-w-0"><h1 className="title">{info.surveyor}</h1><p className="muted id">{batch.id}</p></div>
        </div>
        <div className="flex flex-wrap gap-2 pt-2">
          {mine && openCount === 0 && info.total > 0 && <button type="button" className="btn btn-primary arrive" onClick={() => setDialog('complete')}><Icon name="check2" /> Complete Review</button>}
          {isSuper && batch.state === 'live' && <button type="button" className="btn btn-outline-danger" onClick={() => setDialog('remove-batch')}>Remove batch</button>}
          {isSuper && batch.state === 'live' && batch.stage === 'BATCH REVIEW COMPLETED' && <button type="button" className="btn btn-primary" onClick={() => setDialog('credit')}>Credit Rewards</button>}
        </div>
      </div>
      <div className="card my-4 flex flex-wrap items-center gap-x-10 gap-y-3 px-5 py-4"><p className="flex gap-6">{([[info.total, info.total === 1 ? 'survey' : 'surveys'], [info.pending, 'pending']] as const).map(([n, t]) => <span key={t}><span className="block text-[1.9rem] leading-none">{n}</span>{' '}<span className="muted text-sm">{t}</span></span>)}</p><span className="min-w-0 flex-1 basis-[460px]"><BatchRoute batch={batch} info={info} /></span></div>
      <ReviewKeys keys={[
        { keys: 'j', label: 'Next survey (or →)', run: index >= 0 && index < list.length - 1 ? () => setSelected(list[index + 1].id) : undefined },
        { keys: 'k', label: 'Previous survey (or ←)', run: index > 0 ? () => setSelected(list[index - 1].id) : undefined },
        { keys: 'ArrowRight', label: 'Next survey', keyOnly: true, run: index >= 0 && index < list.length - 1 ? () => setSelected(list[index + 1].id) : undefined },
        { keys: 'ArrowLeft', label: 'Previous survey', keyOnly: true, run: index > 0 ? () => setSelected(list[index - 1].id) : undefined },
        { keys: 'a', label: 'Approve this survey', keyOnly: true, run: canApprove ? () => decide('Approved') : undefined },
        { keys: 'r', label: 'Reject this survey', run: canReview ? () => setDialog('reject') : undefined },
        { keys: 'c', label: 'Classify: region and types', run: canReview ? () => document.querySelector<HTMLElement>('[data-classify]')?.click() : undefined },
        { keys: 'e', label: 'Edit survey', run: canReview ? () => setDialog('update') : undefined },
        { keys: 'f', label: isSuper ? 'Credit rewards' : 'Finish this review', run: mine && openCount === 0 && info.total > 0 ? () => setDialog('complete') : isSuper && batch.state === 'live' && batch.stage === 'BATCH REVIEW COMPLETED' ? () => setDialog('credit') : undefined },
        { keys: 'u', label: 'Back to batches', run: () => navigate('/batches') },
      ]} />
      <div data-own-keys="" className="card grid grid-cols-[minmax(0,1fr)] overflow-hidden lg:h-[calc(100vh-268px)] lg:min-h-[500px] lg:grid-cols-[300px_minmax(0,1fr)]">
        <div className="flex min-h-0 flex-col" style={{ borderRight: '1px solid var(--line)' }}>
          <div className="relative p-3"><Icon name="search" className="muted absolute left-6 top-[1.2rem]" /><input className="field !pl-9" aria-label="Search surveys" placeholder="Search surveys" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
          <div className="tabs px-1">{['All', 'Pending', 'Reviewed', 'Priority'].map((t) => <button key={t} type="button" aria-pressed={tab === t} className={`tab ${tab === t ? 'on' : ''}`} onClick={() => { cue('tab'); setTab(t); }}>{t}</button>)}<TabLine on={tab} /></div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {list.length === 0 && <Empty title="No matching surveys" />}
            {list.map((s) => (
              <button key={s.id} type="button" onClick={() => setSelected(s.id)} className={`pick ${s === survey ? 'on' : ''}`}>
                <span className="block font-medium">{surveyTitle(s)}</span>
                <span className="block text-sm">{surveyKind(s)}</span>
                <span className="muted id block text-xs">{s.id}</span>
                <span className="mt-1.5 flex flex-wrap gap-1">{isSuper || isAdmin ? <><span className={decisionBadge(s.validator)}>Validator: {s.validator}</span><span className={decisionBadge(s.admin)}>Admin: {s.admin}</span></> : <span className={decisionBadge(s.validator)}>{s.validator}</span>}</span>
              </button>
            ))}
          </div>
        </div>
        {survey ? (
          <div className="flex min-h-0 flex-col">
            <div className="ink flex flex-wrap items-center justify-between gap-3 px-5 py-3">
              <div><p className="muted text-sm">{survey.type === 'shop' ? 'Shop Survey' : 'Independent Surveys'}</p><h2 className="text-xl font-medium">{surveyTitle(survey)}</h2><p className="muted id text-xs">{survey.id}</p></div>
              <div className="flex flex-wrap items-center gap-2">
                {isSuper && batch.state === 'live' && batch.stage !== 'REWARD CREDITED' && <button type="button" className="btn btn-sm btn-outline-danger !py-1" onClick={() => setDialog('remove-survey')}>Remove survey</button>}
                <button type="button" className="px-2 disabled:opacity-40" aria-label="Previous survey" disabled={index === 0} onClick={() => setSelected(list[index - 1].id)}><Icon name="chevron-left" /></button>
                <span className="text-sm">{index + 1} / {list.length}</span>
                <button type="button" className="px-2 disabled:opacity-40" aria-label="Next survey" disabled={index === list.length - 1} onClick={() => setSelected(list[index + 1].id)}><Icon name="chevron-right" /></button>
                {canReview && (
                  <>
                    <button type="button" className="btn btn-sm btn-outline !py-1.5" aria-label="Edit survey" onClick={() => setDialog('update')}><Icon name="pencil" /></button>
                    <button type="button" className="btn btn-sm btn-outline-danger !py-1" aria-keyshortcuts="r" onClick={() => setDialog('reject')}>Reject <kbd aria-hidden="true">R</kbd></button>
                    <button type="button" className="btn btn-sm btn-primary !py-1" disabled={!canApprove} aria-describedby="approve-hint" aria-keyshortcuts="a" onClick={() => decide('Approved')}>Approve <kbd aria-hidden="true">A</kbd></button>
                  </>
                )}
              </div>
            </div>
            {canReview && !isClassified(survey) && <p id="approve-hint" className="need">Add the region and types under Reviewer Classification to approve this survey <button type="button" className="need-key" onClick={() => document.querySelector<HTMLElement>('[data-classify]')?.click()}>Classify <kbd aria-hidden="true">C</kbd></button></p>}
            {canReview && isClassified(survey) && needsListing && <p id="approve-hint" className="need">{shopList ? <>Say whether this is a listed shop to approve this survey <button type="button" className="need-key" onClick={() => document.querySelector('[data-shop-check]')?.scrollIntoView({ block: 'center', behavior: 'smooth' })}>Compare</button></> : 'Comparing with the shop list'}</p>}
            <div className="relative min-h-0 flex-1 overflow-y-auto p-5" key={survey.id}>
              {isRejected(survey) ? <Stamp decision="Rejected" by={`by ${survey.admin === 'Rejected' ? 'Admin' : 'Validator'}`} fresh={stamped === survey.id} /> : survey.validator === 'Approved' && <Stamp decision="Approved" by={`by ${survey.admin === 'Approved' ? 'Admin' : 'Validator'}`} fresh={stamped === survey.id} />}
              <div className="mb-3 flex gap-1.5"><span className={decisionBadge(survey.validator)}>Validator: {survey.validator}</span><span className={decisionBadge(survey.admin)}>Admin: {survey.admin}</span></div>
              <SurveyDetails survey={survey} editable={canReview} />
            </div>
          </div>
        ) : <div className="p-1"><Empty title="No matching surveys" /></div>}
      </div>
      {dialog === 'reject' && survey && <RejectModal survey={survey} onClose={close} onReject={(r, c) => decide('Rejected', r, c)} />}
      {dialog === 'update' && survey && <UpdateModal survey={survey} onClose={close} />}
      {dialog === 'complete' && <Confirm text={isAdmin ? 'Complete the final review of this batch and send it for reward credit?' : 'Complete the review of this batch and send it to an admin for final review?'} yes="Complete" onYes={complete} onClose={close} />}
      {dialog === 'credit' && <Modal title="Confirm Action" onClose={close} footer={<><button type="button" className="btn btn-secondary" onClick={close}>Cancel</button><HoldButton label="Credit" onDone={credit} /></>}><CreditSum surveys={info.list.filter(isVerified)} db={db} />Are you sure you want to credit reward for this batch? Points go to the wallets at once and cannot be taken back here.</Modal>}
      {dialog === 'credited' && <Info title="Success" text="Reward credited successfully." onClose={() => navigate('/batches')} />}
      {dialog === 'remove-batch' && <Confirm danger text="Remove this batch? You can restore it from the removed records." yes="Remove" onYes={removeBatch} onClose={close} />}
      {dialog === 'remove-survey' && <Confirm danger text="Remove this survey from the batch? It will no longer count for review or rewards." yes="Remove" onYes={removeSurvey} onClose={close} />}
    </div>
  );
};
