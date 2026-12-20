export type UserRole = 'validator' | 'admin' | 'super_admin';

export interface SurveyItem {
  id: string;
  batchId: string;
  surveyorName: string;
  surveyorId: string;
  shopName: string;
  surveyType: 'Independent Surveys' | 'Shop Survey';
  workType: string;
  region: string;
  city: string;
  address: string;
  email: string;
  phone: string;
  status: 'pending' | 'approved' | 'rejected' | 'duplicate' | 're-evaluation';
  validatorComment: string;
  tags: string[];
  createdAt: string;
  lat: number;
  lng: number;
}

export interface BatchItem {
  id: string;
  surveyorName: string;
  batchType: 'Independent Surveys' | 'Shop Surveys';
  workflowStatus: 'To Review' | 'In Progress' | 'Re-evaluation' | 'Completed';
  rewardStatus: 'Not ready for credit' | 'Ready for rewards' | 'Credited';
  status: 'SUBMITTED FOR APPROVAL' | 'IN REVIEW' | 'BATCH REVIEW COMPLETED' | 'RE-EVALUATION';
  assignedValidator: string;
  assignedAdmin: string;
  reviewFlags: number;
  createdAt: string;
}

export interface TicketMessage {
  id: string;
  author: string;
  role: string;
  message: string;
  timestamp: string;
  isInternal?: boolean;
}

export interface SupportTicket {
  id: string;
  subject: string;
  category:
    | 'General'
    | 'Account and login'
    | 'Profile'
    | 'Surveys and batches'
    | 'Shop duplicates'
    | 'Rewards and wallet'
    | 'Technical issue';
  status: 'Open' | 'In progress' | 'Pending' | 'Resolved' | 'Closed';
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  assignedTo: string;
  requesterName: string;
  requesterEmail: string;
  zymoId: string;
  createdAt: string;
  updatedAt: string;
  resolutionNote: string;
  messages: TicketMessage[];
}

export interface PersonRecord {
  id: string;
  zymoId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: 'Admin' | 'Validator' | 'Surveyor';
  status: 'Active' | 'Inactive';
  upiId?: string;
  upiStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
  restricted?: boolean;
}

export interface RedeemRequest {
  id: string;
  userId: string;
  userName: string;
  userRole: 'Surveyor' | 'Validator' | 'Admin';
  points: number;
  amountInr: number;
  upiId: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  createdAt: string;
}

export interface BannerItem {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  targetUrl: string;
  active: boolean;
  createdAt: string;
}

export interface StoryItem {
  id: string;
  title: string;
  mediaType: 'Image' | 'Video';
  audience: 'All' | 'Surveyors' | 'Validators';
  durationSec: number;
  active: boolean;
  createdAt: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
  active: boolean;
}

export interface TaxonomyItem {
  id: string;
  name: string;
  parent?: string;
  active: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  channel: 'Push' | 'In-App';
  target: string;
  timestamp: string;
  read: boolean;
}

export const INITIAL_BATCHES: BatchItem[] = [
  {
    id: 'BT-ZQZOP7WM9J5WHOU',
    surveyorName: 'rahul',
    batchType: 'Independent Surveys',
    workflowStatus: 'To Review',
    rewardStatus: 'Not ready for credit',
    status: 'SUBMITTED FOR APPROVAL',
    assignedValidator: 'Harry Williams',
    assignedAdmin: 'Unassigned',
    reviewFlags: 0,
    createdAt: '10/21/2026',
  },
  {
    id: 'BT-IEHEJ4QFQTOUWHM',
    surveyorName: 'Rajan Patel',
    batchType: 'Independent Surveys',
    workflowStatus: 'In Progress',
    rewardStatus: 'Not ready for credit',
    status: 'IN REVIEW',
    assignedValidator: 'Harry Williams',
    assignedAdmin: 'Gabriel Martin',
    reviewFlags: 1,
    createdAt: '10/20/2026',
  },
  {
    id: 'BT-ZOFBSLWOURTT184',
    surveyorName: 'Rajan Patel',
    batchType: 'Independent Surveys',
    workflowStatus: 'Completed',
    rewardStatus: 'Ready for rewards',
    status: 'BATCH REVIEW COMPLETED',
    assignedValidator: 'Harry Williams',
    assignedAdmin: 'Gabriel Martin',
    reviewFlags: 0,
    createdAt: '10/18/2026',
  },
  {
    id: 'BT-77XMAFI873KO5D6',
    surveyorName: 'Chetna Patel',
    batchType: 'Shop Surveys',
    workflowStatus: 'To Review',
    rewardStatus: 'Not ready for credit',
    status: 'SUBMITTED FOR APPROVAL',
    assignedValidator: 'James Bennett',
    assignedAdmin: 'Unassigned',
    reviewFlags: 1,
    createdAt: '10/19/2026',
  },
  {
    id: 'BT-R3ZAFQA315WNODJ',
    surveyorName: 'Ramesh Verma',
    batchType: 'Shop Surveys',
    workflowStatus: 'Re-evaluation',
    rewardStatus: 'Not ready for credit',
    status: 'RE-EVALUATION',
    assignedValidator: 'James Bennett',
    assignedAdmin: 'Gabriel Martin',
    reviewFlags: 2,
    createdAt: '10/17/2026',
  },
];

export const INITIAL_SURVEYS: SurveyItem[] = [
  {
    id: 'SV-90124',
    batchId: 'BT-ZQZOP7WM9J5WHOU',
    surveyorName: 'rahul',
    surveyorId: 'SD-UN69ZK7IT',
    shopName: 'Again Again Workshop',
    surveyType: 'Independent Surveys',
    workType: 'Plumber',
    region: 'Andheri West (Mumbai)',
    city: 'Mumbai',
    address: 'Link Road, Andheri West, Mumbai 400053',
    email: 'again@workshop.in',
    phone: '9820112233',
    status: 'pending',
    validatorComment: '',
    tags: ['Plumber'],
    createdAt: '10/21/2026 10:15 AM',
    lat: 19.1364,
    lng: 72.8296,
  },
  {
    id: 'SV-90125',
    batchId: 'BT-ZQZOP7WM9J5WHOU',
    surveyorName: 'rahul',
    surveyorId: 'SD-UN69ZK7IT',
    shopName: 'Okay Bro Electricals',
    surveyType: 'Independent Surveys',
    workType: 'Electrician',
    region: 'Bandra West (Mumbai)',
    city: 'Mumbai',
    address: 'Hill Road, Bandra West, Mumbai 400050',
    email: 'okaybro@gmail.com',
    phone: '9820445566',
    status: 'pending',
    validatorComment: '',
    tags: ['Electrician'],
    createdAt: '10/21/2026 10:42 AM',
    lat: 19.0596,
    lng: 72.8295,
  },
  {
    id: 'SV-90126',
    batchId: 'BT-ZQZOP7WM9J5WHOU',
    surveyorName: 'rahul',
    surveyorId: 'SD-UN69ZK7IT',
    shopName: 'Draft User Services',
    surveyType: 'Independent Surveys',
    workType: 'Painter',
    region: 'Dadar (Mumbai)',
    city: 'Mumbai',
    address: 'Shivaji Park, Dadar, Mumbai 400028',
    email: 'draftuser@zymo.in',
    phone: '9820778899',
    status: 'pending',
    validatorComment: '',
    tags: ['Painter'],
    createdAt: '10/21/2026 11:05 AM',
    lat: 19.0178,
    lng: 72.8478,
  },
  {
    id: 'SV-88410',
    batchId: 'BT-IEHEJ4QFQTOUWHM',
    surveyorName: 'Rajan Patel',
    surveyorId: 'SD-BHH7JJHHP',
    shopName: 'Ramesh Shah Auto Works',
    surveyType: 'Independent Surveys',
    workType: 'Carpenter, Wood Work, Doors',
    region: 'Andheri East (Mumbai)',
    city: 'Mumbai',
    address: 'MIDC Central Road, Andheri East',
    email: 'ramesh@gmail.com',
    phone: '9819223344',
    status: 'approved',
    validatorComment: 'Verified contact and location.',
    tags: ['Carpenter'],
    createdAt: '10/20/2026 02:10 PM',
    lat: 19.1197,
    lng: 72.8697,
  },
  {
    id: 'SV-88411',
    batchId: 'BT-IEHEJ4QFQTOUWHM',
    surveyorName: 'Rajan Patel',
    surveyorId: 'SD-BHH7JJHHP',
    shopName: 'Tariq Ilahi Interiors',
    surveyType: 'Independent Surveys',
    workType: 'Aluminium & Glass',
    region: 'Kurla (Mumbai)',
    city: 'Mumbai',
    address: 'LBS Marg, Kurla West',
    email: 'tariq@interiors.in',
    phone: '9819556677',
    status: 'rejected',
    validatorComment: 'Phone unreachable on 2 attempts.',
    tags: ['Glass'],
    createdAt: '10/20/2026 03:00 PM',
    lat: 19.0726,
    lng: 72.8845,
  },
  {
    id: 'SV-88412',
    batchId: 'BT-IEHEJ4QFQTOUWHM',
    surveyorName: 'Rajan Patel',
    surveyorId: 'SD-BHH7JJHHP',
    shopName: 'Manisha Chetri Hardware',
    surveyType: 'Independent Surveys',
    workType: 'Plumbing & Sanitary',
    region: 'Thane (Mumbai)',
    city: 'Thane',
    address: 'Ghodbunder Road, Thane',
    email: 'manisha@hardware.in',
    phone: '9819889900',
    status: 'approved',
    validatorComment: 'Approved by validator.',
    tags: ['Plumber'],
    createdAt: '10/20/2026 04:15 PM',
    lat: 19.2183,
    lng: 72.9781,
  },
  {
    id: 'SV-77101',
    batchId: 'BT-ZOFBSLWOURTT184',
    surveyorName: 'Rajan Patel',
    surveyorId: 'SD-BHH7JJHHP',
    shopName: 'Milanova Viswanath Studio',
    surveyType: 'Independent Surveys',
    workType: 'AC and Refrigeration',
    region: 'Powai (Mumbai)',
    city: 'Mumbai',
    address: 'Hiranandani Gardens, Powai',
    email: 'milanova@studio.in',
    phone: '9821001122',
    status: 'approved',
    validatorComment: 'Complete and verified.',
    tags: ['AC'],
    createdAt: '10/18/2026 11:30 AM',
    lat: 19.1176,
    lng: 72.906,
  },
  {
    id: 'SV-66201',
    batchId: 'BT-R3ZAFQA315WNODJ',
    surveyorName: 'Ramesh Verma',
    surveyorId: 'SD-XU83PPOSI',
    shopName: 'Shree Ganesh Paint Mart',
    surveyType: 'Shop Survey',
    workType: 'Painter',
    region: 'Borivali (Mumbai)',
    city: 'Mumbai',
    address: 'SV Road, Borivali West',
    email: 'ganeshpaints@gmail.com',
    phone: '9833114455',
    status: 're-evaluation',
    validatorComment: 'Shopfront photo slightly blurry, requested re-check.',
    tags: ['Painter', 'Shop'],
    createdAt: '10/17/2026 09:40 AM',
    lat: 19.2307,
    lng: 72.8567,
  },
];

export const INITIAL_TICKETS: SupportTicket[] = [
  {
    id: 'TK-MVRNFPGCXYUF',
    subject: 'Hi',
    category: 'General',
    status: 'Resolved',
    priority: 'Medium',
    assignedTo: 'Super Admin',
    requesterName: 'rahul',
    requesterEmail: 'rahulworks@gmail.com',
    zymoId: 'SD-UN69ZK7IT',
    createdAt: '28/10/2026 10:33 AM',
    updatedAt: '03/11/2026 10:56 PM',
    resolutionNote: 'Issue verified and resolved with surveyor.',
    messages: [
      {
        id: 'm1',
        author: 'Support team: Jose Mourinho',
        role: 'Super Admin',
        message: 'solved',
        timestamp: '29/10/2026 11:00 AM',
      },
      {
        id: 'm2',
        author: 'Surveyor: rahul',
        role: 'Surveyor',
        message: 'ok',
        timestamp: '30/10/2026 09:15 AM',
      },
      {
        id: 'm3',
        author: 'Surveyor: rahul',
        role: 'Surveyor',
        message: 'check',
        timestamp: '03/11/2026 10:56 PM',
      },
    ],
  },
  {
    id: 'TK-MVR0MWWIIUU9',
    subject: 'Test by validator',
    category: 'Surveys and batches',
    status: 'Open',
    priority: 'High',
    assignedTo: 'Super Admin',
    requesterName: 'James Bennett',
    requesterEmail: 'james.validator@zymo.com',
    zymoId: 'VD-00001',
    createdAt: '27/10/2026 03:24 PM',
    updatedAt: '28/10/2026 01:09 AM',
    resolutionNote: '',
    messages: [
      {
        id: 'm4',
        author: 'Validator: James Bennett',
        role: 'Validator',
        message: 'Batch BT-77XMAFI873KO5D6 has a duplicate shop entry.',
        timestamp: '27/10/2026 03:24 PM',
      },
    ],
  },
];

export const INITIAL_PEOPLE: PersonRecord[] = [
  {
    id: 'p1',
    zymoId: 'AD-00001',
    firstName: 'Gabriel',
    lastName: 'Martin',
    email: 'iamadmin@zymo.com',
    phone: '9820001122',
    role: 'Admin',
    status: 'Active',
    createdAt: '10/01/2026',
  },
  {
    id: 'p2',
    zymoId: 'VD-00002',
    firstName: 'Harry',
    lastName: 'Williams',
    email: 'iamvalidator@zymo.com',
    phone: '3434325255',
    role: 'Validator',
    status: 'Active',
    upiId: 'harry@okaxis',
    upiStatus: 'APPROVED',
    createdAt: '10/04/2026',
  },
  {
    id: 'p3',
    zymoId: 'VD-00001',
    firstName: 'James',
    lastName: 'Bennett',
    email: 'james.validator@zymo.com',
    phone: '0222245342',
    role: 'Validator',
    status: 'Active',
    upiId: 'james@ybl',
    upiStatus: 'APPROVED',
    createdAt: '10/02/2026',
  },
  {
    id: 'p4',
    zymoId: 'SD-UN69ZK7IT',
    firstName: 'rahul',
    lastName: 'works',
    email: 'rahulworks@gmail.com',
    phone: '9811223344',
    role: 'Surveyor',
    status: 'Active',
    upiId: 'rahul@okicici',
    upiStatus: 'APPROVED',
    createdAt: '16/10/2026',
  },
  {
    id: 'p5',
    zymoId: 'SD-BHH7JJHHP',
    firstName: 'Rajan',
    lastName: 'Patel',
    email: 'rajanpatel@gmail.com',
    phone: '9822334455',
    role: 'Surveyor',
    status: 'Active',
    upiId: 'rajan123@hdfc',
    upiStatus: 'PENDING',
    createdAt: '22/10/2026',
  },
  {
    id: 'p6',
    zymoId: 'SD-Y3OT4HJWVB',
    firstName: 'Chetna',
    lastName: 'Patel',
    email: 'chetnap402@gmail.com',
    phone: '9833445566',
    role: 'Surveyor',
    status: 'Active',
    upiId: 'chetna@sbi',
    upiStatus: 'PENDING',
    createdAt: '23/10/2026',
  },
  {
    id: 'p7',
    zymoId: 'SD-XU83PPOSI',
    firstName: 'Ramesh',
    lastName: 'Verma',
    email: 'rameshverma@gmail.com',
    phone: '9844556677',
    role: 'Surveyor',
    status: 'Active',
    upiId: 'ramesh@paytm',
    upiStatus: 'PENDING',
    createdAt: '27/10/2026',
  },
];

export const INITIAL_REDEEM_REQUESTS: RedeemRequest[] = [
  {
    id: 'RR-20261028-01',
    userId: 'SD-UN69ZK7IT',
    userName: 'rahul',
    userRole: 'Surveyor',
    points: 500,
    amountInr: 500,
    upiId: 'rahul@okicici',
    status: 'Pending',
    createdAt: '28/10/2026 04:12 PM',
  },
  {
    id: 'RR-20261025-02',
    userId: 'VD-00002',
    userName: 'Harry Williams',
    userRole: 'Validator',
    points: 1200,
    amountInr: 1200,
    upiId: 'harry@okaxis',
    status: 'Approved',
    createdAt: '25/10/2026 11:30 AM',
  },
];

export const INITIAL_BANNERS: BannerItem[] = [
  {
    id: 'BN-01',
    title: 'Diwali Survey Bonus',
    subtitle: 'Earn 2x points on verified shop surveys this week',
    imageUrl: '/stitch-images/super_admin_media_library/images/image_1.png',
    targetUrl: 'https://zymo.in/rewards',
    active: true,
    createdAt: '24/10/2026',
  },
];

export const INITIAL_STORIES: StoryItem[] = [
  {
    id: 'ST-01',
    title: 'How to capture clear shopfront photos',
    mediaType: 'Image',
    audience: 'Surveyors',
    durationSec: 15,
    active: true,
    createdAt: '20/10/2026',
  },
];

export const INITIAL_FAQS: FaqItem[] = [
  {
    id: 'FQ-01',
    question: 'How long does batch validation take?',
    answer: 'Submitted batches are typically reviewed by a Validator and Admin within 24-48 hours.',
    category: 'Surveys & Batches',
    active: true,
  },
  {
    id: 'FQ-02',
    question: 'When can I redeem my reward points?',
    answer: 'Once your UPI ID is verified and your balance reaches the minimum 100 points threshold.',
    category: 'Rewards & Wallet',
    active: true,
  },
];

export const INITIAL_REGIONS: TaxonomyItem[] = [
  { id: 'RG-01', name: 'Andheri West (Mumbai)', parent: 'Mumbai', active: true },
  { id: 'RG-02', name: 'Andheri East (Mumbai)', parent: 'Mumbai', active: true },
  { id: 'RG-03', name: 'Bandra West (Mumbai)', parent: 'Mumbai', active: true },
  { id: 'RG-04', name: 'Dadar (Mumbai)', parent: 'Mumbai', active: true },
  { id: 'RG-05', name: 'Powai (Mumbai)', parent: 'Mumbai', active: true },
  { id: 'RG-06', name: 'Thane (Mumbai)', parent: 'Thane', active: true },
];

export const INITIAL_WORK_TYPES: TaxonomyItem[] = [
  { id: 'WT-01', name: 'AC and Refrigeration', active: true },
  { id: 'WT-02', name: 'Aluminium & Glass', active: true },
  { id: 'WT-03', name: 'Carpenter, Wood Work, Doors', active: true },
  { id: 'WT-04', name: 'Electrician', active: true },
  { id: 'WT-05', name: 'Painter', active: true },
  { id: 'WT-06', name: 'Plumber', active: true },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'NT-01',
    title: 'New support ticket',
    body: 'TK-MVR0MWWIIUU9 raised by James Bennett',
    channel: 'In-App',
    target: 'Validators & Admins',
    timestamp: '10/28/2026 03:24 PM',
    read: false,
  },
  {
    id: 'NT-02',
    title: 'Batch assigned to you',
    body: 'BT-ZQZOP7WM9J5WHOU has 3 pending surveys',
    channel: 'Push',
    target: 'Harry Williams',
    timestamp: '10/21/2026 11:10 AM',
    read: false,
  },
  {
    id: 'NT-03',
    title: 'Survey review completed',
    body: 'BT-ZOFBSLWOURTT184 approved by Admin',
    channel: 'In-App',
    target: 'All Admins',
    timestamp: '10/18/2026 05:45 PM',
    read: true,
  },
];
