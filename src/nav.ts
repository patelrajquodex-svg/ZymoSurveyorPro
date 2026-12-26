import type { UserRole } from './data/types';

export interface NavItem { label: string; to: string; /** Second key after G. */ go?: string }
export interface NavGroup { label: string; icon: string; to?: string; go?: string; items?: NavItem[] }

const item = (label: string, to: string, go?: string): NavItem => ({ label, to, go });
const DASHBOARD: NavGroup = { label: 'Dashboard', icon: 'speedometer2', to: '/dashboard', go: 'd' };
const staff = (shopList: NavItem[]): NavGroup[] => [
  DASHBOARD,
  { label: 'Reviews', icon: 'list-check', items: [item('My Assigned Batches', '/batches', 'b'), ...shopList] },
  { label: 'Rewards', icon: 'gift', items: [item('Reward History', '/reward-history', 'h'), item('Redeem Points', '/redeem-points', 'p')] },
  { label: 'Support', icon: 'chat', items: [item('Support Tickets', '/support/tickets', 't')] },
];
const SUPER: NavGroup[] = [
  DASHBOARD,
  { label: 'People', icon: 'people', items: [item('Admin', '/users/admin', 'a'), item('Validators', '/users/validators', 'v'), item('Surveyors', '/users/surveyors', 'y'), item('Restricted Access', '/users/restricted-access'), item('Permissions', '/control/permissions')] },
  { label: 'Operations', icon: 'clipboard', items: [item('Surveys', '/surveys', 's'), item('Batches', '/batches', 'b'), item('Shop List', '/shops', 'o'), item('Revaluation', '/survey/revaluation', 'e')] },
  { label: 'Engagement', icon: 'bell', items: [item('App Home Banner', '/announcement'), item('Stories', '/stories'), item('Notifications', '/notifications', 'n'), item('FAQ', '/faqs'), item('Media Library', '/media-library'), item('Support Tickets', '/support/tickets', 't')] },
  { label: 'Finance', icon: 'gift', items: [item('Redeem Request', '/payment/request', 'p'), item('Reward Settings', '/reward-settings', 'w')] },
  { label: 'System', icon: 'check2-square', items: [item('Maintenance Mode', '/control/maintenance'), item('Health Status', '/control/health', 'h'), item('Work & Shop Types', '/work/worktype'), item('Region', '/work/region'), item('Classification Suggestions', '/work/suggestions'), item('Advanced Filters', '/control/advanced-filters'), item('Audit Logs', '/control/audit-logs', 'l'), item('Reports', '/control/reports'), item('Login History', '/control/login-history')] },
];
export const menuFor = (role: UserRole) => (role === 'super_admin' ? SUPER : staff(role === 'validator' ? [item('Shop List', '/shops', 'o')] : []));
export const pagesFor = (role: UserRole): (NavItem & { group: string })[] => [
  ...menuFor(role).flatMap((g) => (g.to ? [{ label: g.label, to: g.to, go: g.go, group: '' }] : (g.items ?? []).map((i) => ({ ...i, group: g.label })))),
  { label: 'My Profile', to: '/profile', go: 'm', group: 'Account' },
];
