// Sample records that mirror the reference recordings (Validator-Admin.mp4, Zymo-SuperAdmin.mp4).
// Contact details of surveyors and surveyed people are replaced with dummy values on purpose.
import type { Batch, BellItem, Database, NotificationRecord, Option, Person, PersonRole, Survey, Ticket } from './types';

export const REFERENCE_NOW = '2026-11-04T08:20:11';

const art = (a: string, b: string, label: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 260"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="640" height="260" fill="url(#g)"/><circle cx="520" cy="60" r="120" fill="#fff" opacity=".08"/><circle cx="110" cy="240" r="150" fill="#fff" opacity=".07"/><text x="50%" y="54%" text-anchor="middle" font-family="sans-serif" font-size="34" font-weight="600" fill="#fff" opacity=".85">${label}</text></svg>`
  )}`;

const IMG = {
  banner1: art('#111827', '#4b5563', 'Banner 911'),
  banner2: art('#3b0764', '#7c3aed', 'Banner c2'),
  story: art('#431407', '#9a3412', 'demo'),
  shot: art('#334155', '#64748b', 'Screenshot'),
  app: art('#166534', '#84cc16', 'App screen'),
  proof: art('#0f172a', '#7f1d1d', 'Payment proof'),
  shop: art('#0c4a6e', '#0891b2', 'Shop photo'),
};

const person = (
  id: string,
  role: PersonRole,
  first: string,
  last: string,
  email: string,
  mobile: string,
  createdAt: string,
  extra: Partial<Person> = {}
): Person => ({
  id,
  role,
  first,
  last,
  email,
  mobile,
  upi: '',
  upiStatus: 'PENDING',
  loginSource: 'email',
  active: true,
  restrictions: [],
  restrictionReason: '',
  createdAt,
  updatedAt: createdAt,
  lastLogin: '',
  avatar: '',
  history: [],
  ...extra,
});

const people: Person[] = [
  person('AD-00001', 'Admin', 'Gabriel', 'Martin', 'iamadmin@zymo.com', '', '2026-10-15T23:20:00', {
    lastLogin: '2026-11-04T08:17:44',
    updatedAt: '2026-10-25T02:33:52',
    history: [
      { at: '2026-10-25T02:33:52', field: 'firstName', before: 'Staging', after: 'Gabriel', by: 'iamsuperadmin@zymo.com' },
      { at: '2026-10-25T02:33:52', field: 'lastName', before: 'Admin', after: 'Martin', by: 'iamsuperadmin@zymo.com' },
    ],
  }),
  person('AD-00002', 'Admin', 'Camille', 'Bernard', 'iamadmin2@zymo.com', '3431431443', '2026-10-16T00:28:00'),
  person('AD-00003', 'Admin', 'Louis', 'Dubois', 'iamadmin3@zymo.com', '8798454646', '2026-10-16T00:29:00'),
  person('VD-00001', 'Validator', 'James', 'Bennett', 'iamvalidator@zymo.com', '1233245342', '2026-10-15T23:21:00'),
  person('VD-00002', 'Validator', 'Emily', 'Thompson', 'iamvalidator2@zymo.com', '1243243335', '2026-10-16T00:30:00'),
  person('VD-00003', 'Validator', 'Harry', 'Williams', 'iamvalidator3@zymo.com', '2434325255', '2026-10-16T00:31:25', {
    upi: 'okictest@icici',
    updatedAt: '2026-11-04T08:10:09',
    lastLogin: '2026-11-04T08:10:09',
  }),
  person('SD-0F5DBAA49F43F02F', 'Surveyor', 'Staging', 'Admin', 'iamadmin@zymo.com', '', '2026-10-16T00:10:00', { loginSource: 'N/A' }),
  person('SD-0E68ED58D2144FD4', 'Surveyor', 'Staging', 'Validator', 'iamvalidator@zymo.com', '', '2026-10-16T00:11:00', { loginSource: 'N/A' }),
  person('SD-LNE6ZR7IT', 'Surveyor', 'rahul', '', 'rahul@example.com', '', '2026-10-16T01:00:00', { loginSource: 'google', upi: 'testok@icici', upiStatus: 'APPROVED' }),
  person('SD-BHVTUHUHP', 'Surveyor', 'Rajan', 'Patel', 'rajan@example.com', '', '2026-10-22T10:00:00'),
  person('SD-N20VAL9AE', 'Surveyor', 'Rajan', 'Patel', 'rajan01@example.com', '', '2026-10-22T10:20:00', { upi: 'sample@upi' }),
  person('SD-Y3OTHUWV8', 'Surveyor', 'Chetna', 'Patel', 'chetna@example.com', '', '2026-10-23T09:00:00', { loginSource: 'google' }),
  person('SD-DSMLGEU7N', 'Surveyor', 'Aayush', 'Du', 'aayush@example.com', '', '2026-10-23T09:30:00', { loginSource: 'google' }),
  person('SD-KPSQAVGME', 'Surveyor', 'Test', 'User', 'testuser@example.com', '', '2026-10-27T11:00:00', { loginSource: 'google' }),
  person('SD-XUB3FPO5F', 'Surveyor', 'Ramesh', 'Verma', 'ramesh@example.com', '', '2026-10-27T12:00:00'),
];

/** The sample batch of ten shops for the shop list check. */
export const LIST_BATCH = 'BT-SHOPLIST10SAMPLE';

const batch = (id: string, surveyorId: string, createdAt: string, validatorId = '', adminId = '', stage: Batch['stage'] = 'SUBMITTED FOR APPROVAL'): Batch => ({
  id, surveyorId, createdAt, validatorId, adminId, stage, state: 'live',
});

const batches: Batch[] = [
  batch(LIST_BATCH, 'SD-BHVTUHUHP', '2026-11-03T18:45:00', 'VD-00003'),
  batch('BT-4SY4LNT8AZAM5CN', 'SD-LNE6ZR7IT', '2026-11-02T20:30:00', '', '', 'PENDING'),
  batch('BT-7TXMAFIS73KGSD6', 'SD-LNE6ZR7IT', '2026-11-02T07:40:00', 'VD-00001'),
  batch('BT-H9QSEH20QXRL5AM', 'SD-LNE6ZR7IT', '2026-11-02T19:10:00', 'VD-00002'),
  batch('BT-ZQZOP7WM9JSWH0U', 'SD-LNE6ZR7IT', '2026-11-02T18:20:00', 'VD-00003'),
  batch('BT-SKMYXHBPASJ8G9B', 'SD-LNE6ZR7IT', '2026-11-02T17:30:00', 'VD-00001'),
  batch('BT-P4KD8WQX2MLZ7TC', 'SD-N20VAL9AE', '2026-10-27T13:00:00', '', '', 'PENDING'),
  batch('BT-IEHEJ40FQTOUWHM', 'SD-N20VAL9AE', '2026-10-23T18:00:00', 'VD-00003'),
  batch('BT-ZOFBSLWOURTTIB4', 'SD-N20VAL9AE', '2026-10-23T15:00:00', 'VD-00003', 'AD-00001', 'BATCH REVIEW COMPLETED'),
  batch('BT-D6QY3HN9RVK1EUS', 'SD-DSMLGEU7N', '2026-10-23T12:00:00', '', '', 'PENDING'),
  batch('BT-R3ZAFQA3I5WNGDJ', 'SD-LNE6ZR7IT', '2026-10-16T02:07:00', 'VD-00002', 'AD-00003', 'REWARD CREDITED'),
];

const survey = (id: string, batchId: string, first: string, last: string, tags: string[], extra: Partial<Survey> = {}): Survey => {
  const createdAt = batches.find((b) => b.id === batchId)?.createdAt ?? REFERENCE_NOW;
  return {
    id, batchId, type: 'independent', first, last, email: '', mobile: '9000000001', address: '', tags,
    workTypes: [], shopTypes: [], region: '', servicePins: '', lat: 19.391, lng: 72.839, createdAt, updatedAt: createdAt,
    validator: 'Pending', admin: 'Pending', reason: '', comment: '', duplicate: 'No Issue', priority: false, classification: [],
    ...extra,
  };
};
const approved = { validator: 'Approved', admin: 'Approved' } as const;
const mumbai = { lat: 19.062, lng: 72.93 };
const kalyan = { lat: 19.163, lng: 73.14 };

const surveys: Survey[] = [
  survey('SV-4SY4A1B2C3D4E5F', 'BT-4SY4LNT8AZAM5CN', 'Test', 'Worker', ['Plumber']),
  survey('SV-7TXMP0Q1R2S3T4U', 'BT-7TXMAFIS73KGSD6', 'Sample', 'One', ['Plumber']),
  survey('SV-7TXMV5W6X7Y8Z9A', 'BT-7TXMAFIS73KGSD6', 'Sample', 'Two', ['Plumber']),
  survey('SV-H9QSB0C1D2E3F4G', 'BT-H9QSEH20QXRL5AM', 'Sample', 'Three', ['Kadia']),
  survey('SV-H9QSH5J6K7L8M9N', 'BT-H9QSEH20QXRL5AM', 'Sample', 'Four', ['Plumber']),
  survey('SV-H9QSP0Q1R2S3T4V', 'BT-H9QSEH20QXRL5AM', 'Sample', 'Five', ['Kadia'], kalyan),
  survey('SV-AHPMDECYY4LFZSD', 'BT-ZQZOP7WM9JSWH0U', 'Again', 'Again', ['Plumber'], { address: 'Again', servicePins: '400071' }),
  survey('SV-883Y6RMQL0NFEFQ', 'BT-ZQZOP7WM9JSWH0U', 'Okay', 'Bro', ['Electrician', 'Plumber'], { servicePins: '400071' }),
  survey('SV-LT17VSFMMJU6TG8', 'BT-ZQZOP7WM9JSWH0U', 'Draft', 'User', ['Kadia', 'Plumber'], { servicePins: '400071' }),
  survey('SV-SKMYW0X1Y2Z3A4B', 'BT-SKMYXHBPASJ8G9B', 'Sample', 'Six', ['Plumber']),
  survey('SV-SKMYC5D6E7F8G9H', 'BT-SKMYXHBPASJ8G9B', 'Sample', 'Seven', ['Electrician']),
  survey('SV-SKMYJ0K1L2M3N4P', 'BT-SKMYXHBPASJ8G9B', 'Sample', 'Eight', ['Plumber'], kalyan),
  survey('SV-P4KDQ5R6S7T8U9V', 'BT-P4KD8WQX2MLZ7TC', 'Sample', 'Nine', ['Tv Technician']),
  survey('SV-SKX2X0EUFO3HLUL', 'BT-IEHEJ40FQTOUWHM', 'Raman', 'Shah', ['Carpentar', 'Wood Work', 'Doors'], {
    validator: 'Approved', email: 'raman@example.com', workTypes: ['Electrician'], region: 'Antop Hill (Mumbai)', servicePins: '401208',
    address: 'Sample House\n1 Sample Road\nColaba\nMumbai\nMaharashtra\n400005\nIndia',
    classification: ['classified - validator - VD-00003 - 11/1/2026, 9:56:56 PM'],
  }),
  survey('SV-YMMB4XUAHLQMGKB', 'BT-IEHEJ40FQTOUWHM', 'Tariq', 'Bain', ['Plumbing', 'Basin', 'Washing Machine'], {
    validator: 'Rejected', reason: 'Incomplete Information', email: 'tariq@example.com', address: 'Sample address, Mumbai',
  }),
  survey('SV-OWAF0YIRCUMFVNL', 'BT-IEHEJ40FQTOUWHM', 'Marisha', 'Chetri', ['Tv Technician', 'Electronics', 'Air Conditioning'], {
    validator: 'Approved', email: 'marisha@example.com', workTypes: ['POP and False Ceiling Installer'], region: 'Agripada (Mumbai)', address: 'Sample address, Mumbai',
    classification: ['classified - validator - VD-00003 - 11/1/2026, 10:01:58 PM'],
  }),
  survey('SV-1CD2IX6KTOFMOI4', 'BT-ZOFBSLWOURTTIB4', 'Adharma', 'Viswanath', ['Mosquito', 'Jaali'], {
    ...approved, email: 'adharma@example.com', workTypes: ['Waterproofing Worker'], region: 'Goregaon East (Mumbai)', address: 'Sample address, Mumbai',
  }),
  survey('SV-CZ5WILVRRQPY7YS', 'BT-ZOFBSLWOURTTIB4', 'Niyati', 'Sant', ['Tiles', 'Marble', 'Otla'], {
    ...approved, email: 'niyati@example.com', workTypes: ['Metal Fabricator'], region: 'Andheri West (Mumbai)', address: 'Sample address, Mumbai',
  }),
  survey('SV-BQDTVS9BWPC8I0R', 'BT-ZOFBSLWOURTTIB4', 'Ananga', 'Kapoor', ['shop'], {
    ...approved, type: 'shop', shopTypes: ['Plumbing and Sanitary'], region: 'Andheri West (Mumbai)', ...mumbai, photo: IMG.shop,
    shop: { name: 'Ananga Electronic', ownerFirst: 'Ananga', ownerLast: 'Kapoor', email: '', contact: '9000000001', address: 'Sample address', landmark: 'Near Station', city: 'Mumbai', state: 'Maharashtra', pin: '400054' },
  }),
  survey('SV-D6QYW0X1Y2Z3A4B', 'BT-D6QY3HN9RVK1EUS', 'Sample', 'Ten', ['Plumber']),
  survey('SV-D6QYC5D6E7F8G9H', 'BT-D6QY3HN9RVK1EUS', 'Sample', 'Eleven', ['Painter']),
  survey('SV-R3ZAJ0K1L2M3N4P', 'BT-R3ZAFQA3I5WNGDJ', 'Chagan', 'Laal', ['shop'], {
    ...approved, type: 'shop', shopTypes: ['Hardware'], region: 'Anushakti Nagar (Mumbai)', ...mumbai, photo: IMG.shop,
    shop: { name: 'Bikaner Sweets', ownerFirst: 'Chagan', ownerLast: 'Laal', email: '', contact: '9000000001', address: 'Deonar colony', landmark: 'Behind Bus Stop', city: 'Mumbai', state: 'Maharashtra', pin: '400043' },
  }),
  survey('SV-R3ZAQ5R6S7T8U9V', 'BT-R3ZAFQA3I5WNGDJ', 'Sample', 'Twelve', ['Plumber'], {
    ...approved, workTypes: ['Aluminium and Glass Installer', 'Carpenter'], region: 'Agripada (Mumbai)',
  }),
  survey('SV-VZLDUEHLUABK9KM', 'BT-R3ZAFQA3I5WNGDJ', 'Chagan', 'Laal', ['shop'], {
    type: 'shop', validator: 'Rejected', reason: 'Duplicate Submission', duplicate: 'Possible Duplicate', ...mumbai, photo: IMG.shop, updatedAt: '2026-10-25T01:28:40',
    shop: { name: 'Bikaner Sweets', ownerFirst: 'Chagan', ownerLast: 'Laal', email: '', contact: '9000000001', address: 'Deonar colony', landmark: 'Behind Bus Stop', city: 'Mumbai', state: 'Maharashtra', pin: '400043' },
  }),
];

// Ten invented shops. The first six are on the sample shop list in some way, the last four are not.
const listed = (n: number, name: string, type: string, address: string, pin: string, contact: string, lat: number, lng: number, website = ''): Survey => {
  const [first, last] = ['Asha More', 'Imran Khan', 'Neha Rao', 'Vijay Patil', 'Farhan Ali', 'Kiran Joshi', 'Rekha Nair', 'Manoj Das', 'Sunil Gupta', 'Pooja Shah'][n - 1].split(' ');
  return survey(`SV-SHOPLIST${String(n).padStart(2, '0')}SMP`, LIST_BATCH, first, last, [type], {
    type: 'shop', lat, lng, photo: IMG.shop,
    shop: { name, ownerFirst: first, ownerLast: last, email: '', contact, address, landmark: 'Near the sample signal', city: 'Vasai-Virar', state: 'Maharashtra', pin, website },
  });
};
surveys.push(
  listed(1, 'Sample Suraj Hardware', 'Hardware', 'Shop No 4, Sample Plaza, Test Road, Vasai West', '401202', '9000000101', 19.36613, 72.81564),
  listed(2, 'Neelkamal Electricals', 'Electrical', 'Shop 11, Demo Market, Station Road, Vasai West', '401202', '9000000222', 19.36726, 72.81703),
  listed(3, 'Om Colour House', 'Paint', 'Link Road, Vasai East', '401208', '9000000103', 19.39215, 72.84011),
  listed(4, 'Riddhi Decorative Lighting', 'Lighting', 'Shop 9, Another Arcade, Ambadi Road, Vasai West', '401202', '9000000204', 19.37121, 72.82188, 'https://riddhi-lights.example.com/vasai'),
  listed(5, 'City Timber Mart', 'Plywood', 'Plot 18, Specimen Compound, Waliv Road, Vasai East', '401208', '9000000205', 19.40172, 72.85042),
  listed(6, 'Bright Star Traders', 'Hardware', 'Behind the bus depot, Vasai East', '401208', '9000000206', 19.39788, 72.84561),
  listed(7, 'Sample Morya Tools', 'Tools', 'Shop 3, Practice Building, Nallasopara East', '401209', '9000000207', 19.4175, 72.8199),
  listed(8, 'Sample Ganga Sanitary', 'Plumbing', 'Shop 21, Exercise Complex, Virar West', '401303', '9000000208', 19.4559, 72.8112),
  listed(9, 'Sample Vaibhav Cables', 'Electrical', 'Gala 5, Rehearsal Estate, Naigaon East', '401208', '9000000209', 19.3512, 72.8563),
  listed(10, 'Sample Ekta Tiles', 'Tiles', 'Shop 14, Draft Avenue, Virar East', '401305', '9000000210', 19.4551, 72.8203),
);

const SA = 'iamsuperadmin@zymo.com';
const RAHUL = { userId: 'SD-LNE6ZR7IT', userName: 'rahul', email: 'rahul@example.com' };

const tickets: Ticket[] = [
  {
    id: 'TK-MVRNFPGCXYUF', subject: 'Hi', text: 'Hi', category: 'General', status: 'Resolved', priority: 'Medium', ...RAHUL, staff: '', source: 'Android app', assignedTo: 'SD-00001',
    createdAt: '2026-10-28T10:33:33', updatedAt: '2026-11-03T22:56:41', resolvedAt: '2026-11-03T22:56:41', workingMinutes: 9381, reopened: false, deleted: false,
    messages: [
      { id: 'm1', staff: true, author: 'Support team: Jose Mourinho', via: 'Admin Panel', text: 'solved', at: '2026-11-03T22:56:41' },
      { id: 'm2', staff: false, author: 'Surveyor: rahul', via: 'Android app', text: 'ok', at: '2026-10-29T13:43:32' },
      { id: 'm3', staff: false, author: 'Surveyor: rahul', via: 'Android app', text: 'check', at: '2026-10-29T12:50:48', image: IMG.shot },
      { id: 'm4', staff: true, author: 'Support team: Super Super Admin', via: 'Admin Panel', text: 'ok', at: '2026-10-28T10:36:16', image: IMG.proof },
      { id: 'm5', staff: false, author: 'Surveyor: rahul', via: 'Android app', text: 'check', at: '2026-10-28T10:34:04', image: IMG.app },
      { id: 'm6', staff: false, author: 'Surveyor: rahul', via: 'Android app', text: 'Hi', at: '2026-10-28T10:33:33' },
    ],
    history: [
      { action: 'Ticket updated', by: SA, at: '2026-11-03T22:56:41', status: 'In progress to Resolved', assigned: SA, note: 'solved' },
      { action: 'Reply', by: RAHUL.email, at: '2026-10-29T13:43:32', status: 'In progress', assigned: SA, note: 'ok' },
      { action: 'Reply', by: RAHUL.email, at: '2026-10-29T12:50:48', status: 'In progress', assigned: SA, note: 'check' },
      { action: 'Comment', by: SA, at: '2026-10-28T10:36:16', status: 'In progress', assigned: SA, note: 'ok' },
      { action: 'Ticket updated', by: SA, at: '2026-10-28T10:35:00', status: 'Open to In progress', assigned: SA, note: '' },
      { action: 'Reply', by: RAHUL.email, at: '2026-10-28T10:34:04', status: 'Open', assigned: '', note: 'check' },
      { action: 'Created', by: RAHUL.email, at: '2026-10-28T10:33:33', status: 'Created to Open', assigned: '', note: '' },
    ],
  },
  {
    id: 'TK-MVR0MINW1UU9', subject: 'test by validator', text: 'test ticket ignore this', category: 'General', status: 'Closed', priority: 'Medium', userId: 'VD-00001', userName: 'James Bennett', email: 'iamvalidator@zymo.com', staff: 'Validator', source: 'Admin Panel', assignedTo: 'SD-00001',
    createdAt: '2026-10-27T23:54:00', updatedAt: '2026-10-30T02:29:59', resolvedAt: '2026-10-28T02:29:31', workingMinutes: 1, reopened: false, deleted: false,
    messages: [
      { id: 'm1', staff: true, author: 'Support team: Super Super Admin', via: 'Admin Panel', text: 'resolvedd ok', at: '2026-10-28T02:29:31' },
      { id: 'm2', staff: true, author: 'Support team: Super Super Admin', via: 'Admin Panel', text: 'ok', at: '2026-10-28T02:28:31' },
      { id: 'm3', staff: false, author: 'Validator: James Bennett', via: '', text: 'test ticket ignore this', at: '2026-10-27T23:54:00' },
    ],
    history: [
      { action: 'Auto closed', by: 'System', at: '2026-10-30T02:29:59', status: 'Resolved to Closed', assigned: SA, note: '' },
      { action: 'Ticket updated', by: SA, at: '2026-10-28T02:29:31', status: 'In progress to Resolved', assigned: SA, note: 'resolvedd ok' },
      { action: 'Created', by: 'iamvalidator@zymo.com', at: '2026-10-27T23:54:00', status: 'Created to Open', assigned: '', note: '' },
    ],
  },
  {
    id: 'TK-MVR15D8G4MJC', subject: 'Test', text: 'Test', category: 'General', status: 'Closed', priority: 'Medium', userId: 'SD-XUB3FPO5F', userName: 'Ramesh Verma', email: 'ramesh@example.com', staff: '', source: 'Android app', assignedTo: 'VD-00001',
    createdAt: '2026-10-28T00:09:39', updatedAt: '2026-10-30T02:05:59', resolvedAt: '2026-10-28T02:05:31', workingMinutes: 20, reopened: false, deleted: false,
    messages: [{ id: 'm1', staff: false, author: 'Surveyor: Ramesh Verma', via: 'Android app', text: 'Test', at: '2026-10-28T00:09:39' }],
    history: [
      { action: 'Auto closed', by: 'System', at: '2026-10-30T02:05:59', status: 'Resolved to Closed', assigned: 'iamvalidator@zymo.com', note: '' },
      { action: 'Created', by: 'ramesh@example.com', at: '2026-10-28T00:09:39', status: 'Created to Open', assigned: '', note: '' },
    ],
  },
];

let n = 0;
const note = (at: string, title: string, message: string, channel: NotificationRecord['channel'] = 'Internal app', by = 'system'): NotificationRecord => ({
  id: `NT-${++n}`, at, title, message, channel, image: false, target: 'direct', status: 'Sent', requested: 1, sent: 1, failed: 0, by, note: '',
});
const both = (at: string, title: string, message: string) => [note(at, title, message, 'Global push'), note(at, title, message)];
const reminder = 'Please accept the resolution or select Still Not Fixed before the 48-hour deadline.';

const notifications: NotificationRecord[] = [
  note('2026-11-03T22:56:41', 'Ticket resolved - confirmation needed', 'TK-MVRNFPGCXYUF: Accept the resolution or select Still Not Fixed within 48 hours. No response will auto-close the ticket.', 'Internal app', SA),
  note('2026-11-03T02:12:59', 'Batch assigned to you', 'BT-SKMYXHBPASJ8G9B: 3 surveys need your validator review. Completed decisions remain unchanged.', 'Global push'),
  ...both('2026-11-02T20:11:03', 'Survey records removed by Super Admin', 'SV-OLZVN96PGPIU0B3: test. Open Batches > Removed records or contact Support.'),
  ...both('2026-11-01T22:02:06', 'Survey review approved', 'SV-OWAF0YIRCUMFVNL: validator review approved. Open your batch for current progress.'),
  ...both('2026-11-01T22:01:36', 'Survey review rejected', 'SV-YMMB4XUAHLQMGKB: validator review rejected. Incomplete Information'),
  ...both('2026-11-01T22:01:27', 'Survey review approved', 'SV-SKX2X0EUFO3HLUL: validator review approved. Open your batch for current progress.'),
  ...both('2026-11-01T21:49:55', 'Survey review approved', 'SV-BQDTVS9BWPC8I0R: admin review approved. Open your batch for current progress.'),
  ...both('2026-11-01T21:49:48', 'Survey review approved', 'SV-CZ5WILVRRQPY7YS: admin review approved. Open your batch for current progress.'),
  ...both('2026-10-29T02:30:31', 'Resolution reminder', `TK-MVR0MINW1UU9: ${reminder}`),
  ...both('2026-10-29T02:05:31', 'Resolution reminder', `TK-MVR15D8G4MJC: ${reminder}`),
  { ...note('2026-10-16T01:54:47', 'hi', 'hi user', 'Global push', SA), target: 'surveyor', status: 'Partial', requested: 3, failed: 2, note: 'Some recipients did not receive the push: 2 missing app notification tokens.' },
  { ...note('2026-10-16T01:18:03', 'test', 'test', 'Global push', SA), target: 'surveyor', status: 'Failed', requested: 0, sent: 0, note: 'No app recipients were available when this request was sent.' },
];

const bell: BellItem[] = [
  ...['validator', 'admin'].flatMap((to) => [
    { id: `${to}-1`, to, title: 'New support ticket', text: 'TK-MVRNFPGCXYUF: Hi', at: '2026-10-28T10:33:33', read: false },
    { id: `${to}-2`, to, title: 'New support ticket', text: 'TK-MVR15D8G4MJC: Test', at: '2026-10-28T00:09:39', read: false },
  ]),
  { id: 'sa-1', to: 'super_admin', title: 'Ticket automatically closed', text: 'TK-MVR0MINW1UU9: Your resolved ticket has closed. Raise a new ticket if you need further help.', at: '2026-10-30T02:29:59', read: true },
  { id: 'sa-2', to: 'super_admin', title: 'Ticket automatically closed', text: 'TK-MVR15D8G4MJC: No response within 48 hours. You can reopen this ticket within 7 days.', at: '2026-10-30T02:05:59', read: true },
  { id: 'sa-3', to: 'super_admin', title: 'New reply from requester', text: 'TK-MVRNFPGCXYUF: ok', at: '2026-10-29T13:43:32', read: true },
  { id: 'sa-4', to: 'super_admin', title: 'New reply from requester', text: 'TK-MVRNFPGCXYUF: check', at: '2026-10-29T12:50:48', read: true },
  { id: 'sa-5', to: 'super_admin', title: 'Resolution reminder', text: `TK-MVR0MINW1UU9: ${reminder}`, at: '2026-10-29T02:30:31', read: true },
];

const options = (prefix: string, names: string[]): Option[] =>
  names.map((name, i) => ({ id: `${prefix}-${i + 1}`, name, active: true, createdAt: '2026-10-16T00:00:00' }));

let a = 0;
const audit = (at: string, module: string, action: string, actor: string, details = 'Server action completed.') => ({ id: `AU-${++a}`, at, module, action, status: 'Success' as const, actor, details });

let l = 0;
const login = (at: string, user: string, role: string, userId: string, session: 'Session' | 'Revoked') => ({ id: `LG-${++l}`, ok: true, user, role, session, userId, at, ip: '203.0.113.10', device: 'Chrome browser', reason: '' });

let f = 0;
const media = (folder: string, dir: string, name: string, kb: number, source: string, usedBy: string, updatedAt: string, preview = IMG.shot) => ({
  id: `MD-${++f}`, name, folder, path: `${folder === 'root' ? '' : `${folder}/`}${dir ? `${dir}/` : ''}${name}`, kb, source, usedBy, updatedAt, preview,
});

export const createSeed = (): Database => structuredClone({
  people,
  batches,
  surveys,
  reevaluations: [
    {
      id: 'RE-1', surveyId: 'SV-VZLDUEHLUABK9KM', reviewRole: 'validator', assignedTo: 'VD-00001', originalReviewer: 'VD-00002', status: 'Final rejection', reason: 'Duplicate Submission', lastDecisionBy: SA, submittedAt: '2026-10-23T23:50:56',
      history: [
        { at: '2026-10-25T01:28:40', reviewer: `${SA} (superadmin)`, review: 'validator / final', decision: 'reject', reason: 'Duplicate Submission' },
        { at: '2026-10-25T00:13:30', reviewer: 'SD-LNE6ZR7IT (surveyor)', review: 'validator / escalate', decision: 'request', reason: '' },
        { at: '2026-10-25T00:13:02', reviewer: 'VD-00001 (validator)', review: 'validator / re-evaluation', decision: 'reject', reason: 'Duplicate Submission' },
        { at: '2026-10-23T23:50:56', reviewer: 'SD-LNE6ZR7IT (surveyor)', review: 'validator / appeal', decision: 'request', reason: '' },
        { at: '2026-10-23T23:47:42', reviewer: 'VD-00002 (validator)', review: 'validator / initial', decision: 'reject', reason: 'Duplicate Submission' },
      ],
    },
  ],
  tickets,
  banners: [
    { id: '1234', content: 'c2', url: '', image: IMG.banner2, show: true, order: 2, seconds: 6, createdAt: '2026-10-26T00:56:32' },
    { id: '1233', content: '911', url: '', image: IMG.banner1, show: true, order: 1, seconds: 6, createdAt: '2026-10-25T02:02:54' },
  ],
  stories: [{ id: 'ST-1', title: 'demo', media: IMG.story, type: 'image', audience: 'Everyone', duration: 5, link: '', expiresAt: '2026-10-29T12:09:55', enabled: true, opens: 1, unique: 1 }],
  notifications,
  bell,
  faqs: [],
  media: [
    media('transaction_details', 'TR-7AC5ABNEE3TDUHD', 'transaction-1.jpg', 40.4, 'Payment proofs', 'Redeem request', '2026-11-03T10:57:02', IMG.proof),
    media('support-tickets', 'TK-MVRNFPGCXYUF', 'reply-596b92529d4bcb0807e2889e.jpg', 108.2, 'Tickets', 'TK-MVRNFPGCXYUF - Hi', '2026-10-29T12:50:48', IMG.shot),
    media('stories', '6ae198bb04120eba750712e5', 'story.jpg', 1740.8, 'Stories', 'demo', '2026-10-28T12:09:55', IMG.story),
    media('support-tickets', 'TK-MVRNFPGCXYUF', 'reply-b855dc131162bc7e814df031.jpg', 40.4, 'Tickets', 'TK-MVRNFPGCXYUF - Hi', '2026-10-28T10:36:16', IMG.proof),
    media('support-tickets', 'TK-MVRNFPGCXYUF', 'reply-ca23b75b5499708189dd1b15.jpg', 66.9, 'Tickets', 'TK-MVRNFPGCXYUF - Hi', '2026-10-28T10:34:04', IMG.app),
    media('announcements', '6ade57e8f4133499ccfc2cae', 'announcement.jpg', 258.8, 'Announcements', 'c2', '2026-10-26T00:56:32', IMG.banner2),
    media('announcements', '6add15f6cdef7c82ad8aeac0', 'announcement.jpg', 87.6, 'Announcements', '911', '2026-10-25T02:02:54', IMG.banner1),
    media('profiles', 'SD-00001', 'avatar.jpg', 92.1, 'Profile pictures', 'Jose Mourinho', '2026-10-25T01:40:00'),
    media('surveys', 'SV-BQDTVS9BWPC8I0R', 'shop-1.jpg', 214.6, 'Survey photos', 'Ananga Electronic', '2026-10-23T15:00:00', IMG.shop),
    media('surveys', 'SV-VZLDUEHLUABK9KM', 'shop-1.jpg', 226.3, 'Survey photos', 'Bikaner Sweets', '2026-10-16T02:07:00', IMG.shop),
    media('surveys', 'SV-R3ZAJ0K1L2M3N4P', 'shop-1.jpg', 218.9, 'Survey photos', 'Bikaner Sweets', '2026-10-16T02:05:00', IMG.shop),
    media('notifications', '6ad0c1', 'notification.jpg', 88.4, 'Notifications', 'test', '2026-10-16T01:18:03'),
    media('profiles', 'SD-LNE6ZR7IT', 'avatar.jpg', 74.8, 'Profile pictures', 'rahul', '2026-10-16T01:02:00'),
    media('root', '', 'sample.jpg', 121.4, 'Other', '', '2026-10-15T23:30:00'),
  ],
  payments: [{ id: 'TR-7AC5ABNEE3TDUHD', userId: 'SD-LNE6ZR7IT', points: 2, amount: 0.2, conversion: '100 points = Rs 10', upi: 'testok@icici', status: 'PAID', createdAt: '2026-11-01T22:19:11', utr: '', proof: IMG.proof, note: '' }],
  credits: ['SD-LNE6ZR7IT', 'VD-00002', 'AD-00003'].map((userId, i) => ({ id: `CR-${i + 1}`, userId, batchId: 'BT-R3ZAFQA3I5WNGDJ', points: 2, at: '2026-10-25T01:35:00' })),
  rewards: {
    surveysPerBatch: 10, normalPoints: 1, shopPoints: 1, reverifyPercent: 30, adminPoints: 2, validatorPoints: 2, minSurveyor: 1, minAdmin: 100, minValidator: 100,
    conversion: { Surveyor: { points: 100, rupees: 10 }, Admin: { points: 100, rupees: 10 }, Validator: { points: 100, rupees: 10 } },
  },
  shopChecks: {},
  shopAreas: {},
  workTypes: options('WT', ['AC and Refrigeration Technician', 'Aluminium and Glass Installer', 'Carpenter', 'Electrician', 'Mason (Kadia)', 'Metal Fabricator', 'POP and False Ceiling Installer', 'Painter', 'Plumber', 'Tile and Marble Installer', 'Waterproofing Worker', 'Welder']),
  shopTypes: options('SH', ['Hardware', 'Plumbing and Sanitary']),
  regions: options('RG', ['Aarey Colony (Mumbai)', 'Adai (Panvel)', 'Agripada (Mumbai)', 'Agroli (Navi Mumbai)', 'Airoli (Navi Mumbai)', 'Airoli MIDC (Navi Mumbai)', 'Akurli (Panvel)', 'Amboli (Mumbai)', 'Andheri East (Mumbai)', 'Andheri MIDC (Mumbai)', 'Andheri West (Mumbai)', 'Antop Hill (Mumbai)', 'Anushakti Nagar (Mumbai)', 'Goregaon East (Mumbai)']),
  suggestions: [],
  audit: [
    audit('2026-11-04T08:18:28', 'auth', 'POST logout', 'admin ()'),
    audit('2026-11-04T08:17:40', 'auth', 'POST logout', 'validator ()'),
    audit('2026-11-04T07:57:13', 'surveyor', 'POST login', 'surveyor ()'),
    audit('2026-11-03T22:56:41', 'support', 'POST tickets/TK-MVRNFPGCXYUF/action', 'superadmin ()'),
    audit('2026-11-03T22:03:37', 'notification', 'POST app/read', 'surveyor ()'),
    ...['2026-11-03T22:02:12', '2026-11-03T13:42:10', '2026-11-03T11:55:57', '2026-11-03T10:57:35'].map((at) => audit(at, 'surveyor', 'POST login', 'surveyor ()')),
    audit('2026-10-26T00:56:32', 'announcements', 'Add app announcement', 'superadmin (SD-00001)', 'c2'),
    audit('2026-10-25T02:02:55', 'announcements', 'Add app announcement', 'superadmin (SD-00001)', '911'),
  ],
  logins: [
    login('2026-11-04T08:17:44', 'iamadmin@zymo.com', 'Admin', 'AD-00001', 'Revoked'),
    login('2026-11-04T08:10:09', 'iamvalidator3@zymo.com', 'Validator', 'VD-00003', 'Revoked'),
    login('2026-11-03T22:48:11', SA, 'Super Admin', 'SD-00001', 'Revoked'),
    { ...login('2026-11-03T22:48:02', SA, 'Super Admin', '', 'Session'), ok: false, session: '', reason: 'Password entered is incorrect.' },
    login('2026-11-03T11:48:44', SA, 'Super Admin', 'SD-00001', 'Revoked'),
    login('2026-11-03T10:56:03', SA, 'Super Admin', 'SD-00001', 'Revoked'),
    login('2026-11-03T01:32:35', SA, 'Super Admin', 'SD-00001', 'Revoked'),
  ],
  maintenance: {
    active: false, message: 'You can still use the app, but some actions may be temporarily unavailable.', updatedAt: '2026-11-01T22:22:47',
    periods: [
      { id: 'MM-4', start: '2026-11-01T22:21:27', by: SA, reason: 'this is a test', endBy: SA, end: '2026-11-01T22:22:47' },
      { id: 'MM-3', start: '2026-10-25T04:49:46', by: SA, reason: 'testing', endBy: SA, end: '2026-10-25T04:55:50' },
      { id: 'MM-2', start: '2026-10-25T04:49:21', by: SA, reason: 'testing', endBy: SA, end: '2026-10-25T04:49:40' },
      { id: 'MM-1', start: '2026-10-25T03:51:10', by: SA, reason: 'testing', endBy: SA, end: '2026-10-25T03:51:40' },
    ],
  },
} satisfies Database);

/** Brings records saved in this browser by an earlier version up to date. */
export function upgrade(saved: Database): Database {
  const db = saved.payments.every((p) => p.utr !== undefined) ? saved : { ...saved, payments: saved.payments.map((p) => ({ ...p, utr: p.utr ?? '' })) };
  if (db.shopChecks) return db;
  const seed = createSeed();
  return {
    ...db,
    shopChecks: {},
    shopAreas: {},
    rewards: { ...db.rewards, reverifyPercent: seed.rewards.reverifyPercent, surveysPerBatch: seed.rewards.surveysPerBatch },
    batches: [...seed.batches.filter((b) => b.id === LIST_BATCH), ...db.batches],
    surveys: [...db.surveys, ...seed.surveys.filter((x) => x.batchId === LIST_BATCH)],
  };
}
