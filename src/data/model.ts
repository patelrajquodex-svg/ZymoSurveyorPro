import type { Batch, Database, Person, PersonRole, RewardSettings, Survey } from './types';

const pad = (v: number) => String(v).padStart(2, '0');
export const toIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
export const nowIso = () => toIso(new Date());
/** 02/11/2026 */
export const dmy = (iso: string) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '-');
/** 11/4/2026, 8:20:08 AM */
export const us = (iso: string) => (iso ? new Date(iso).toLocaleString('en-US') : '-');
/** 03/11/2026 10:56 PM */
export const dmyTime = (iso: string) => {
  if (!iso) return '-';
  const d = new Date(iso);
  return `${dmy(iso)} ${pad(d.getHours() % 12 || 12)}:${pad(d.getMinutes())} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
};
export const inRange = (iso: string, from: string, to: string) => (!from || iso.slice(0, 10) >= from) && (!to || iso.slice(0, 10) <= to);

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
export const newId = (prefix: string, length = 12) =>
  `${prefix}-${Array.from(crypto.getRandomValues(new Uint8Array(length)), (b) => CHARS[b % CHARS.length]).join('')}`;

export const fullName = (p?: Person) => (p ? `${p.first} ${p.last}`.trim() : 'Unassigned');
export const findPerson = (db: Database, id: string) => db.people.find((p) => p.id === id);
export const batchSurveys = (db: Database, id: string) => db.surveys.filter((s) => s.batchId === id && !s.removed);
export const surveyTitle = (s: Survey) => `${s.first} ${s.last}`.trim();
export const surveyKind = (s: Survey) => (s.type === 'shop' ? s.shop?.name || 'Shop Survey' : 'Independent Surveys');
export const isClassified = (s: Survey) => !!s.region && (s.type === 'shop' ? s.shopTypes : s.workTypes).length > 0;
export const isRejected = (s: Survey) => s.validator === 'Rejected' || s.admin === 'Rejected';
export const isVerified = (s: Survey) => s.validator === 'Approved' && s.admin === 'Approved';
export const isDuplicate = (s: Survey) => s.duplicate !== 'No Issue';

export const SURVEY_STATUSES = ['Awaiting Batch Submission', 'Pending Review', 'Verified', 'Rejected', 'Re-evaluation', 'Escalated'] as const;
export type SurveyStatus = (typeof SURVEY_STATUSES)[number];
export const STATUS_COLOR: Record<SurveyStatus, string> = {
  'Awaiting Batch Submission': '#64748b',
  'Pending Review': '#e07a00',
  Verified: '#8dee02',
  Rejected: '#ce2a4b',
  'Re-evaluation': '#2f62d9',
  Escalated: '#6d28d9',
};

export function surveyStatus(db: Database, s: Survey): SurveyStatus {
  const review = db.reevaluations.find((r) => r.surveyId === s.id);
  if (review?.status === 'Pending review') return 'Re-evaluation';
  if (review?.status === 'Escalated to Super Admin') return 'Escalated';
  if (isRejected(s)) return 'Rejected';
  if (isVerified(s)) return 'Verified';
  return db.batches.find((b) => b.id === s.batchId)?.stage === 'PENDING' ? 'Awaiting Batch Submission' : 'Pending Review';
}

/** Surveys the open batches still have to get through validator review, plus everything else shown on a batch row. */
export function batchInfo(db: Database, b: Batch) {
  const list = batchSurveys(db, b.id);
  const submitted = b.stage !== 'PENDING';
  const shops = list.filter((s) => s.type === 'shop').length;
  const validatorPending = submitted ? list.filter((s) => s.validator === 'Pending').length : 0;
  const adminPending = submitted ? list.filter((s) => s.validator === 'Approved' && s.admin === 'Pending').length : 0;
  const rejected = list.filter(isRejected).length;
  const approved = list.filter(isVerified).length;
  const workflow = { PENDING: 'Collecting surveys', 'SUBMITTED FOR APPROVAL': 'In review', 'VALIDATOR REVIEW COMPLETED': 'In review', 'BATCH REVIEW COMPLETED': 'Ready for rewards', 'REWARD CREDITED': 'Rewards credited' }[b.stage];
  const reward = b.stage === 'REWARD CREDITED' ? 'Credited to wallets' : b.stage === 'BATCH REVIEW COMPLETED' ? 'Awaiting Super Admin credit' : 'Not ready for credit';
  return {
    list, total: list.length, approved, rejected, validatorPending, adminPending, workflow, reward, submitted,
    duplicates: list.filter(isDuplicate).length,
    pending: validatorPending || (b.stage === 'VALIDATOR REVIEW COMPLETED' ? adminPending : 0),
    type: shops === 0 ? 'Independent surveys' : shops === list.length ? 'Shop surveys' : 'Mixed batch',
    surveyor: fullName(findPerson(db, b.surveyorId)),
    validator: fullName(findPerson(db, b.validatorId)),
    admin: fullName(findPerson(db, b.adminId)),
  };
}

/** Reverified shops can earn part of a point, so points keep two decimals. */
export const points2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
export const reverifyPoints = (r: RewardSettings) => points2((r.shopPoints * r.reverifyPercent) / 100);
/** A shop first found by a surveyor joins the shop list under this ID. */
export const foundId = (surveyId: string) => `survey-${surveyId}`;
/** Approved surveys of the same shop, other than this one. */
export const sameShop = (db: Database, surveyId: string, shopId: string) => db.surveys.filter((t) => t.id !== surveyId && !t.removed && t.validator === 'Approved' && t.admin !== 'Rejected' && (t.listing?.shopId === shopId || foundId(t.id) === shopId));

export type Pay = 'worker' | 'new' | 'reverified' | 'already paid';
/**
 * What a survey earns. A shop pays its surveyor once: in full when a surveyor found it, or the reverified share when it
 * was on the scraped list. After that, more surveys of it earn nothing.
 */
export function payFor(db: Database, s: Survey, shopId = s.listing?.shopId ?? ''): { kind: Pay; points: number } {
  const r = db.rewards;
  if (s.type !== 'shop') return { kind: 'worker', points: s.paid ?? r.normalPoints };
  if (!shopId) return { kind: 'new', points: s.paid ?? r.shopPoints };
  if (s.paid !== undefined) return { kind: s.paid > 0 ? 'reverified' : 'already paid', points: s.paid };
  const others = sameShop(db, s.id, shopId);
  const mine = db.surveys.findIndex((t) => t.id === s.id);
  const taken = others.some((t) => foundId(t.id) === shopId || (t.paid ?? 0) > 0 || (t.batchId === s.batchId && isVerified(t) && db.surveys.indexOf(t) < mine));
  return taken ? { kind: 'already paid', points: 0 } : { kind: 'reverified', points: reverifyPoints(r) };
}

export const wallet = (db: Database, userId: string) => {
  const earned = db.credits.filter((c) => c.userId === userId).reduce((t, c) => t + c.points, 0);
  const mine = db.payments.filter((p) => p.userId === userId);
  const used = mine.filter((p) => p.status !== 'FAILED').reduce((t, p) => t + p.points, 0);
  return { earned: points2(earned), points: points2(earned - used), cash: mine.filter((p) => p.status === 'PAID').reduce((t, p) => t + p.amount, 0) };
};

export const conversionFor = (db: Database, role: PersonRole) => db.rewards.conversion[role];

/** Picks the active reviewer with the fewest open batches. */
export function pickReviewer(db: Database, role: 'Admin' | 'Validator', exclude: string[] = []) {
  const load = (id: string) => db.batches.filter((b) => b.state === 'live' && b.stage !== 'REWARD CREDITED' && (b.adminId === id || b.validatorId === id)).length;
  return db.people
    .filter((p) => p.role === role && p.active && !p.restrictions.length && !exclude.includes(p.id))
    .sort((x, y) => load(x.id) - load(y.id))[0];
}
/** 25/10/2026, 1:28:40 am */
export const usLower = (iso: string) => (iso ? `${dmy(iso)}, ${new Date(iso).toLocaleTimeString('en-US').toLowerCase()}` : '-');
