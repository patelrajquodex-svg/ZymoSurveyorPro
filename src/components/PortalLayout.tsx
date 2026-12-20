import React, { useState, useRef, useEffect } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { ZymoLogo } from './ZymoLogo';

interface NavGroup {
  label: string;
  icon: string;
  to?: string;
  items?: { label: string; to: string; icon?: string }[];
}

export const PortalLayout: React.FC = () => {
  const { role, theme, toggleTheme, logout, loginAs, notifications, markAllNotificationsRead, maintenanceMode } =
    useApp();
  const navigate = useNavigate();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const valAdminMenus: NavGroup[] = [
    { label: 'Dashboard', icon: 'dashboard', to: '/dashboard' },
    {
      label: 'Reviews',
      icon: 'fact_check',
      items:
        role === 'admin'
          ? [
              { label: 'Admin Assigned Batches', to: '/admin/batches', icon: 'inventory_2' },
              { label: 'Admin Final Review Desk', to: '/admin/final-review', icon: 'verified' },
              { label: 'My Assigned Batches (Validator View)', to: '/batches', icon: 'assignment' },
            ]
          : [
              { label: 'My Assigned Batches', to: '/batches', icon: 'assignment' },
              { label: 'Admin Assigned Batches', to: '/admin/batches', icon: 'inventory_2' },
            ],
    },
    {
      label: 'Rewards',
      icon: 'redeem',
      items: [
        { label: 'Redeem Points', to: '/rewards/redeem', icon: 'payments' },
        { label: 'Reward History', to: '/rewards/history', icon: 'history' },
      ],
    },
    {
      label: 'Support',
      icon: 'support_agent',
      items: [
        { label: 'Support Tickets', to: '/support', icon: 'confirmation_number' },
        { label: 'Raise Support Ticket', to: '/support/new', icon: 'add_circle' },
      ],
    },
  ];

  const superAdminMenus: NavGroup[] = [
    { label: 'Dashboard', icon: 'dashboard', to: '/super-admin/dashboard' },
    {
      label: 'People',
      icon: 'group',
      items: [
        { label: 'Admins', to: '/super-admin/admins', icon: 'admin_panel_settings' },
        { label: 'Validators', to: '/super-admin/validators', icon: 'verified_user' },
        { label: 'Surveyors', to: '/super-admin/surveyors', icon: 'badge' },
        { label: 'Role Permissions', to: '/super-admin/permissions', icon: 'security' },
      ],
    },
    {
      label: 'Operations',
      icon: 'work',
      items: [
        { label: 'Surveys List', to: '/super-admin/surveys', icon: 'list_alt' },
        { label: 'Surveys Map', to: '/super-admin/surveys-map', icon: 'map' },
        { label: 'Batches Control Room', to: '/super-admin/batches', icon: 'view_kanban' },
        { label: 'Re-evaluation', to: '/super-admin/re-evaluation', icon: 'replay' },
        { label: 'Report Center', to: '/super-admin/reports', icon: 'assessment' },
      ],
    },
    {
      label: 'Engagement',
      icon: 'campaign',
      items: [
        { label: 'App Home Banner', to: '/super-admin/banners', icon: 'view_carousel' },
        { label: 'Stories', to: '/super-admin/stories', icon: 'auto_stories' },
        { label: 'Notifications', to: '/super-admin/notifications', icon: 'notifications_active' },
        { label: 'FAQ', to: '/super-admin/faq', icon: 'help' },
        { label: 'Media Library', to: '/super-admin/media', icon: 'perm_media' },
        { label: 'Support Tickets', to: '/super-admin/support', icon: 'support_agent' },
      ],
    },
    {
      label: 'Finance',
      icon: 'account_balance_wallet',
      items: [
        { label: 'Redeem Requests', to: '/super-admin/redeem', icon: 'request_quote' },
        { label: 'Reward Settings', to: '/super-admin/reward-settings', icon: 'tune' },
      ],
    },
    {
      label: 'System',
      icon: 'settings',
      items: [
        { label: 'Health Status', to: '/super-admin/health', icon: 'monitor_heart' },
        { label: 'Work & Shop Types', to: '/super-admin/work-types', icon: 'category' },
        { label: 'Regions', to: '/super-admin/regions', icon: 'location_on' },
        { label: 'Advanced Filter Center', to: '/super-admin/filters', icon: 'filter_alt' },
        { label: 'Audit Logs', to: '/super-admin/audit-logs', icon: 'receipt_long' },
        { label: 'Login History', to: '/super-admin/login-history', icon: 'login' },
        { label: 'Maintenance Mode', to: '/super-admin/maintenance', icon: 'engineering' },
        { label: 'Restricted Access', to: '/super-admin/restricted', icon: 'block' },
      ],
    },
  ];

  const menus = role === 'super_admin' ? superAdminMenus : valAdminMenus;

  const userDisplay =
    role === 'super_admin'
      ? { name: 'Jose Mourinho', initials: 'JM', email: 'zymosuperadmin@zymo.com' }
      : role === 'admin'
      ? { name: 'Gabriel Martin', initials: 'GM', email: 'iamadmin@zymo.com' }
      : { name: 'Harry Williams', initials: 'HW', email: 'iamvalidator@zymo.com' };

  return (
    <div ref={navRef} className="min-h-screen flex flex-col bg-light-background dark:bg-dark-background">
      {maintenanceMode && (
        <div className="bg-warning-amber text-white text-label-md py-1.5 px-4 text-center flex items-center justify-center gap-2">
          <span className="material-symbols-outlined text-[16px]">engineering</span>
          <span>Maintenance Mode is currently ACTIVE (Super Admin preview)</span>
        </div>
      )}

      {/* Sticky 64px Global Top Navigation Bar */}
      <header className="sticky top-0 z-30 h-16 bg-light-surface dark:bg-dark-surface border-b border-light-outline dark:border-dark-outline">
        <div className="max-w-[1440px] mx-auto h-full px-page-margin flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 min-w-0">
            <Link to={role === 'super_admin' ? '/super-admin/dashboard' : '/dashboard'} className="shrink-0">
              <ZymoLogo role={role} />
            </Link>

            <nav className="hidden lg:flex items-center gap-0.5">
              {menus.map((group) =>
                group.to ? (
                  <NavLink
                    key={group.label}
                    to={group.to}
                    onClick={() => setOpenMenu(null)}
                    className={({ isActive }) =>
                      `px-2.5 py-2 rounded text-label-md whitespace-nowrap flex items-center gap-1 transition-colors ${
                        isActive
                          ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                          : 'text-light-on-surface-subtle dark:text-dark-on-surface-subtle hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted'
                      }`
                    }
                  >
                    <span className="material-symbols-outlined text-[17px]">{group.icon}</span>
                    <span>{group.label}</span>
                  </NavLink>
                ) : (
                  <div key={group.label} className="relative">
                    <button
                      type="button"
                      onClick={() => setOpenMenu(openMenu === group.label ? null : group.label)}
                      className={`px-2.5 py-2 rounded text-label-md whitespace-nowrap flex items-center gap-1 transition-colors ${
                        openMenu === group.label
                          ? 'bg-light-surface-muted dark:bg-dark-surface-muted text-light-on-surface dark:text-dark-on-surface'
                          : 'text-light-on-surface-subtle dark:text-dark-on-surface-subtle hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[17px]">{group.icon}</span>
                      <span>{group.label}</span>
                      <span className="material-symbols-outlined text-[15px]">expand_more</span>
                    </button>

                    {openMenu === group.label && group.items && (
                      <div className="absolute left-0 mt-1.5 w-64 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline shadow-xl py-1.5 z-40">
                        {group.items.map((item) => (
                          <NavLink
                            key={item.to}
                            to={item.to}
                            onClick={() => setOpenMenu(null)}
                            className={({ isActive }) =>
                              `flex items-center gap-2.5 px-3.5 py-2 text-body-sm transition-colors ${
                                isActive
                                  ? 'bg-light-primary-container/60 dark:bg-dark-primary-container/60 text-light-on-primary-container dark:text-dark-on-primary-container font-semibold'
                                  : 'text-light-on-surface-subtle dark:text-dark-on-surface-subtle hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted'
                              }`
                            }
                          >
                            {item.icon && (
                              <span className="material-symbols-outlined text-[17px] opacity-80">
                                {item.icon}
                              </span>
                            )}
                            <span>{item.label}</span>
                          </NavLink>
                        ))}
                      </div>
                    )}
                  </div>
                )
              )}
            </nav>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Quick Role Switcher Pill */}
            <div className="hidden 2xl:flex items-center bg-light-surface-muted dark:bg-dark-surface-muted p-0.5 rounded-full border border-light-outline dark:border-dark-outline mr-1 whitespace-nowrap">
              {(['validator', 'admin', 'super_admin'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    loginAs(r);
                    navigate(r === 'super_admin' ? '/super-admin/dashboard' : '/dashboard');
                  }}
                  className={`px-2.5 py-1 rounded-full text-label-sm transition-colors ${
                    role === r
                      ? 'bg-brand-green text-light-on-primary font-semibold'
                      : 'text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface'
                  }`}
                >
                  {r === 'super_admin' ? 'Super Admin' : r === 'admin' ? 'Admin' : 'Validator'}
                </button>
              ))}
            </div>

            {/* Notifications Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(!notifOpen);
                  setProfileOpen(false);
                }}
                className="relative p-2 rounded-full hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted text-light-on-surface-subtle dark:text-dark-on-surface-subtle"
                title="Notifications"
              >
                <span className="material-symbols-outlined text-[21px]">notifications</span>
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-danger-red text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline shadow-xl z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-light-outline dark:border-dark-outline flex items-center justify-between">
                    <span className="font-semibold text-body-md">Notifications</span>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-label-sm text-info-blue hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-light-outline dark:divide-dark-outline">
                    {notifications.slice(0, 6).map((n) => (
                      <div
                        key={n.id}
                        className={`px-4 py-3 text-body-sm ${
                          !n.read ? 'bg-light-primary-container/20 dark:bg-dark-primary-container/15' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                            {n.title}
                          </span>
                          <span className="text-[11px] text-light-on-surface-muted dark:text-dark-on-surface-muted">
                            {n.channel}
                          </span>
                        </div>
                        <p className="text-light-on-surface-subtle dark:text-dark-on-surface-subtle mt-0.5">
                          {n.body}
                        </p>
                        <span className="text-[11px] text-light-on-surface-muted dark:text-dark-on-surface-muted mt-1 block">
                          {n.timestamp}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-full hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted text-light-on-surface-subtle dark:text-dark-on-surface-subtle"
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              <span className="material-symbols-outlined text-[21px]">
                {theme === 'dark' ? 'light_mode' : 'dark_mode'}
              </span>
            </button>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(!profileOpen);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted"
              >
                <div className="w-8 h-8 rounded-full bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary font-bold text-label-md flex items-center justify-center">
                  {userDisplay.initials}
                </div>
                <span className="hidden sm:inline text-label-lg font-medium">{userDisplay.name}</span>
                <span className="material-symbols-outlined text-[16px]">expand_more</span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline shadow-xl py-1.5 z-40">
                  <div className="px-4 py-2 border-b border-light-outline dark:border-dark-outline">
                    <p className="text-body-sm font-semibold">{userDisplay.name}</p>
                    <p className="text-[11px] text-light-on-surface-muted dark:text-dark-on-surface-muted truncate">
                      {userDisplay.email}
                    </p>
                  </div>
                  <div className="px-3 py-2 border-b border-light-outline dark:border-dark-outline">
                    <p className="text-[10px] uppercase tracking-wider text-light-on-surface-muted dark:text-dark-on-surface-muted mb-1 px-1">
                      Switch Role
                    </p>
                    <div className="grid grid-cols-3 gap-1">
                      {(['validator', 'admin', 'super_admin'] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => {
                            setProfileOpen(false);
                            loginAs(r);
                            navigate(r === 'super_admin' ? '/super-admin/dashboard' : '/dashboard');
                          }}
                          className={`px-1.5 py-1 rounded text-[11px] font-medium text-center ${
                            role === r
                              ? 'bg-brand-green text-light-on-primary font-semibold'
                              : 'bg-light-surface-muted dark:bg-dark-surface-muted hover:bg-light-outline'
                          }`}
                        >
                          {r === 'super_admin' ? 'Super' : r === 'admin' ? 'Admin' : 'Validator'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <Link
                    to={role === 'super_admin' ? '/super-admin/profile' : '/profile'}
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-body-sm hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted"
                  >
                    <span className="material-symbols-outlined text-[18px]">person</span>
                    <span>My Profile</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      const target = role === 'super_admin' ? '/super-admin/login' : '/login';
                      logout();
                      navigate(target);
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2 text-body-sm text-danger-red hover:bg-light-danger-container/40 dark:hover:bg-dark-danger-container/40"
                  >
                    <span className="material-symbols-outlined text-[18px]">logout</span>
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-page-margin py-6">
        <Outlet />
      </main>
    </div>
  );
};
