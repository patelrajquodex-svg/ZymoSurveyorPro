export type UserRole = 'validator' | 'admin' | 'super_admin';
export type PersonRole = 'Admin' | 'Validator' | 'Surveyor';
export type Decision = 'Pending' | 'Approved' | 'Rejected';
export type DuplicateStatus = 'No Issue' | 'Possible Duplicate' | 'Confirmed Duplicate' | 'Needs Recheck';
export type BatchStage =
  | 'PENDING'
  | 'SUBMITTED FOR APPROVAL'
  | 'VALIDATOR REVIEW COMPLETED'
  | 'BATCH REVIEW COMPLETED'
  | 'REWARD CREDITED';

export interface FieldChange {
  at: string;
  field: string;
  before: string;
  after: string;
  by: string;
}

export interface Person {
  id: string;
  role: PersonRole;
  first: string;
  last: string;
  email: string;
  mobile: string;
  upi: string;
  upiStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  loginSource: 'google' | 'email' | 'N/A';
  active: boolean;
  restrictions: string[];
  restrictionReason: string;
  createdAt: string;
  updatedAt: string;
  lastLogin: string;
  avatar: string;
  history: FieldChange[];
}

export interface ShopDetails {
  name: string;
  ownerFirst: string;
  ownerLast: string;
  email: string;
  contact: string;
  address: string;
  landmark: string;
  city: string;
  state: string;
  pin: string;
  website?: string;
}

/** What the validator decided about a surveyed shop and the scraped shop list. */
export interface ListingDecision {
  /** The listed shop this survey reverifies, or empty when it is a new shop. */
  shopId: string;
  name: string;
  signals: string[];
  by: string;
  at: string;
}

/** A validator's work on one shop of the scraped list. */
export interface ShopCheck {
  status: 'open' | 'exists' | 'visit' | 'gone';
  reason: string;
  /** Doubtful details the validator confirmed as they are. */
  confirmed: string[];
  fixes: { name?: string; type?: string; address?: string; pin?: string; phone?: string; website?: string };
  by: string;
  at: string;
  surveyId?: string;
}

export interface Survey {
  id: string;
  batchId: string;
  type: 'independent' | 'shop';
  first: string;
  last: string;
  email: string;
  mobile: string;
  address: string;
  tags: string[];
  workTypes: string[];
  shopTypes: string[];
  region: string;
  servicePins: string;
  lat: number;
  lng: number;
  createdAt: string;
  updatedAt: string;
  validator: Decision;
  admin: Decision;
  reason: string;
  comment: string;
  duplicate: DuplicateStatus;
  priority: boolean;
  classification: string[];
  shop?: ShopDetails;
  listing?: ListingDecision;
  /** Points the surveyor was paid for it, set when the batch is credited. */
  paid?: number;
  photo?: string;
  removed?: boolean;
}

export interface Batch {
  id: string;
  surveyorId: string;
  createdAt: string;
  validatorId: string;
  adminId: string;
  stage: BatchStage;
  state: 'live' | 'removed' | 'archived';
}

export type ReevaluationStatus =
  | 'Pending review'
  | 'Approved'
  | 'Rejected'
  | 'Escalated to Super Admin'
  | 'Final approval'
  | 'Final rejection';

export interface Reevaluation {
  id: string;
  surveyId: string;
  reviewRole: 'validator' | 'admin';
  assignedTo: string;
  originalReviewer: string;
  status: ReevaluationStatus;
  reason: string;
  lastDecisionBy: string;
  submittedAt: string;
  history: { at: string; reviewer: string; review: string; decision: string; reason: string }[];
}

export type TicketStatus = 'Open' | 'In progress' | 'Pending' | 'Resolved' | 'Closed';
export type TicketPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export interface TicketMessage {
  id: string;
  staff: boolean;
  author: string;
  via: string;
  text: string;
  at: string;
  image?: string;
  internal?: boolean;
}

export interface Ticket {
  id: string;
  subject: string;
  text: string;
  category: string;
  status: TicketStatus;
  priority: TicketPriority;
  userId: string;
  userName: string;
  email: string;
  staff: '' | 'Validator' | 'Admin' | 'Super Admin';
  source: 'Android app' | 'Admin Panel';
  assignedTo: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string;
  workingMinutes: number;
  reopened: boolean;
  deleted: boolean;
  messages: TicketMessage[];
  history: { action: string; by: string; at: string; status: string; assigned: string; note: string }[];
}

export interface Banner {
  id: string;
  content: string;
  url: string;
  image: string;
  show: boolean;
  order: number;
  seconds: number;
  createdAt: string;
}

export interface Story {
  id: string;
  title: string;
  media: string;
  type: 'image' | 'video';
  audience: string;
  duration: number;
  link: string;
  expiresAt: string;
  enabled: boolean;
  opens: number;
  unique: number;
}

export interface NotificationRecord {
  id: string;
  at: string;
  title: string;
  message: string;
  channel: 'Global push' | 'Internal app';
  image: boolean;
  target: string;
  status: 'Sent' | 'Partial' | 'Failed';
  requested: number;
  sent: number;
  failed: number;
  by: string;
  note: string;
}

export interface BellItem {
  id: string;
  to: string;
  title: string;
  text: string;
  at: string;
  read: boolean;
}

export interface Faq {
  id: string;
  question: string;
  answer: string;
  category: string;
  active: boolean;
}

export interface MediaFile {
  id: string;
  name: string;
  folder: string;
  path: string;
  kb: number;
  source: string;
  usedBy: string;
  updatedAt: string;
  preview: string;
}

export interface Payment {
  id: string;
  userId: string;
  points: number;
  amount: number;
  conversion: string;
  upi: string;
  status: 'REQUESTED' | 'PAID' | 'FAILED';
  createdAt: string;
  /** 12-digit bank reference of the UPI payment. */
  utr: string;
  proof: string;
  note: string;
}

export interface Credit {
  id: string;
  userId: string;
  batchId: string;
  points: number;
  at: string;
}

export interface RewardSettings {
  surveysPerBatch: number;
  normalPoints: number;
  shopPoints: number;
  /** Share of the shop survey points paid when the shop was already on the list. */
  reverifyPercent: number;
  adminPoints: number;
  validatorPoints: number;
  minSurveyor: number;
  minAdmin: number;
  minValidator: number;
  conversion: Record<PersonRole, { points: number; rupees: number }>;
}

export interface Option {
  id: string;
  name: string;
  active: boolean;
  createdAt: string;
}

export interface Suggestion {
  id: string;
  text: string;
  classification: 'Work type' | 'Shop type' | 'Region';
  surveys: number;
  status: 'Pending' | 'Resolved' | 'Dismissed';
  linkedTo: string;
}

export interface AuditRecord {
  id: string;
  at: string;
  module: string;
  action: string;
  status: 'Success' | 'Sent' | 'Failed';
  actor: string;
  details: string;
}

export interface LoginRecord {
  id: string;
  ok: boolean;
  user: string;
  role: string;
  session: '' | 'Session' | 'Revoked';
  userId: string;
  at: string;
  ip: string;
  device: string;
  reason: string;
}

export interface MaintenancePeriod {
  id: string;
  start: string;
  by: string;
  reason: string;
  endBy: string;
  end: string;
}

export interface Database {
  people: Person[];
  batches: Batch[];
  surveys: Survey[];
  reevaluations: Reevaluation[];
  tickets: Ticket[];
  banners: Banner[];
  stories: Story[];
  notifications: NotificationRecord[];
  bell: BellItem[];
  faqs: Faq[];
  media: MediaFile[];
  payments: Payment[];
  credits: Credit[];
  rewards: RewardSettings;
  /** By listed shop. The list itself is loaded from a file, not kept here. */
  shopChecks: Record<string, ShopCheck>;
  /** Areas the Super Admin gave to a validator by hand. */
  shopAreas: Record<string, string>;
  workTypes: Option[];
  shopTypes: Option[];
  regions: Option[];
  suggestions: Suggestion[];
  audit: AuditRecord[];
  logins: LoginRecord[];
  maintenance: { active: boolean; message: string; updatedAt: string; periods: MaintenancePeriod[] };
}
