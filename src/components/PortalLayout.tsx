import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { us, wallet } from '../data/model';
import { menuFor } from '../nav';
import type { NavGroup } from '../nav';
import { useApp, useUser } from '../store/AppContext';
import { Caps, Keyboard } from './Keyboard';
import { Logo } from './Logo';
import { usePopup } from './table';
import { Roll, SoundButton, ThemeSwitch } from './Touch';
import { Avatar, Icon } from './ui';

const inGroup = (group: NavGroup, pathname: string) => !!group.items?.some((i) => pathname === i.to || pathname.startsWith(`${i.to}/`));

/** Every page of the portal, one click away. The group you are in stays open. */
const SideNav: React.FC<{ groups: NavGroup[]; onGo?: () => void }> = ({ groups, onGo }) => {
  const { pathname } = useLocation();
  const [picked, setPicked] = useState<{ at: string; label: string }>({ at: '', label: '' });
  // Few groups fit on the screen together; the Super Admin has many, so they open one at a time.
  const all = groups.length < 5;
  const opened = picked.at === pathname ? picked.label : groups.find((g) => inGroup(g, pathname))?.label;
  return (
    <nav aria-label="Main" className="side-nav">
      {groups.map((g) => g.to ? (
        <NavLink key={g.label} to={g.to} onClick={onGo} className="side-link"><Icon name={g.icon} /><span className="flex-1">{g.label}</span></NavLink>
      ) : (
        <div key={g.label}>
          {all ? <p className="side-title">{g.label}</p> : (
            <button type="button" className="side-link" aria-expanded={opened === g.label} data-here={inGroup(g, pathname) || undefined} onClick={() => setPicked({ at: pathname, label: opened === g.label ? '' : g.label })}>
              <Icon name={g.icon} /><span className="flex-1">{g.label}</span><Icon name="chevron-down" className="side-turn" />
            </button>
          )}
          {(all || opened === g.label) && (
            <ul className={all ? '' : 'side-sub'}>
              {g.items?.map(({ label, to, go }) => (
                <li key={to}><Link to={to} onClick={onGo} aria-current={pathname === to || pathname.startsWith(`${to}/`) ? 'page' : undefined} className="side-link">{all && <Icon name={g.icon} />}<span className="flex-1">{label}</span>{go && <Caps keys={`g ${go}`} />}</Link></li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </nav>
  );
};

const Points: React.FC = () => {
  const { db, toast } = useApp();
  const user = useUser();
  return (
    <div className="side-points">
      <p className="flex items-center justify-between text-sm font-medium">Your points<button type="button" aria-label="Refresh points" onClick={() => toast('Points are up to date.')}><Icon name="arrow-clockwise" /></button></p>
      <p className="mt-1 text-[2rem] leading-none"><Roll value={wallet(db, user.id).points} /> <span className="text-base">pts</span></p>
      <Link to="/redeem-points" className="mt-3 inline-block font-medium underline underline-offset-4">Redeem</Link>
    </div>
  );
};

const Bell: React.FC = () => {
  const { db, act } = useApp();
  const user = useUser();
  const { open, setOpen, ref } = usePopup();
  const mine = db.bell.filter((b) => b.to === user.role || b.to === user.id).sort((a, b) => b.at.localeCompare(a.at));
  const unread = mine.filter((b) => !b.read).length;
  const ids = new Set(mine.map((b) => b.id));
  return (
    <div className="relative" ref={ref}>
      <button type="button" className="round relative" aria-label={`Notifications, ${unread} unread`} aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="bell" />
        {unread > 0 && <span className="badge b-red solid absolute -right-2 -top-2.5">{unread}</span>}
      </button>
      {open && (
        <div className="menu right-0 mt-2 max-h-[24rem] w-[min(23rem,90vw)] overflow-y-auto !py-0">
          <div className="flex items-center gap-1 px-4 py-2.5">
            <strong className="flex-1 font-semibold">Notifications</strong>
            <button type="button" className="px-2" title="Refresh notifications" aria-label="Refresh notifications" ><Icon name="arrow-repeat" /></button>
            <button type="button" className="px-2 disabled:opacity-40" title="Mark all as read" aria-label="Mark all as read" disabled={!unread} onClick={() => act((d) => d.bell.forEach((b) => { if (ids.has(b.id)) b.read = true; }))}><Icon name="check2-all" /></button>
            <button type="button" className="px-2 disabled:opacity-40" title="Clear notifications" aria-label="Clear notifications" disabled={!mine.length} onClick={() => act((d) => { d.bell = d.bell.filter((b) => !ids.has(b.id)); })}><Icon name="trash" /></button>
          </div>
          {mine.length === 0 && <p className="rule muted px-4 py-3">No notifications.</p>}
          {mine.map((b) => (
            <button key={b.id} type="button" className="rule block w-full px-4 py-2 text-left hover:bg-[var(--tint-strong)]" onClick={() => act((d) => { const x = d.bell.find((i) => i.id === b.id); if (x) x.read = true; })}>
              <span className="block font-medium">{b.title}</span>
              <span className="muted block text-sm">{b.text}</span>
              <span className="muted block text-sm">{us(b.at)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const Account: React.FC<{ onKeys: () => void }> = ({ onKeys }) => {
  const { signOut } = useApp();
  const user = useUser();
  const navigate = useNavigate();
  const { open, setOpen, ref } = usePopup();
  return (
    <div className="relative" ref={ref}>
      <button type="button" aria-label={`Account menu, ${user.initials}`} aria-expanded={open} onClick={() => setOpen(!open)}><Avatar initials={user.initials} image={user.avatar} /></button>
      {open && (
        <div className="menu right-0 mt-2 w-56">
          <p className="px-4 pb-2 text-sm font-semibold">Account</p>
          <div className="rule flex items-center gap-3 px-4 py-2"><Icon name="person" /><span><span className="block font-medium leading-tight">{user.first}</span><span className="muted text-xs">{user.roleLabel}</span></span></div>
          <Link to="/profile" className="menu-item rule mt-1" onClick={() => setOpen(false)}><Icon name="person" className="mr-2" />View Profile</Link>
          <button type="button" className="menu-item w-[calc(100%-1rem)]" onClick={() => { setOpen(false); onKeys(); }}><Icon name="keyboard" className="mr-2" />Keyboard shortcuts</button>
          <button type="button" className="menu-item w-[calc(100%-1rem)]" onClick={() => { signOut(); navigate(user.role === 'super_admin' ? '/slogin' : '/login'); }}><Icon name="box-arrow-left" className="mr-2" />Logout</button>
        </div>
      )}
    </div>
  );
};

export const PortalLayout: React.FC = () => {
  const { db } = useApp();
  const user = useUser();
  const { pathname } = useLocation();
  const [mobile, setMobile] = useState(false);
  const [panel, setPanel] = useState<'' | 'menu' | 'help'>('');
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  useEffect(() => {
    if (!mobile) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMobile(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mobile]);
  const groups = menuFor(user.role);
  const staff = user.role !== 'super_admin';
  const brand = (
    <Link to="/dashboard" className="flex flex-col gap-1.5 rounded-lg px-3 pb-5 pt-3" onClick={() => setMobile(false)}>
      <Logo className="h-[26px] self-start" />
      <span className="text-sm" style={{ color: 'var(--muted)' }}>{user.roleLabel}</span>
    </Link>
  );
  return (
    <div className="shell">
      <a href="#main" className="skip" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to content</a>
      <aside className="side"><div className="side-in ink">{brand}<SideNav groups={groups} />{staff && <Points />}</div></aside>
      <div className="min-w-0">
        <header className="topbar">
          <button type="button" className="btn btn-outline btn-icon shrink-0 xl:hidden" aria-label="Menu" aria-expanded={mobile} onClick={() => setMobile(!mobile)}><Icon name="list" className="text-xl" /></button>
          <Link to="/dashboard" className="xl:hidden" aria-label="Zymo, dashboard"><Logo className="h-[20px]" /></Link>
          <button type="button" className="find" aria-keyshortcuts="Control+K Meta+K" title="Search pages, records and actions" onClick={() => setPanel('menu')}><Icon name="search" /><span className="find-text">Search pages, records and actions</span><Caps keys="$mod+k" /></button>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-3">
            {staff && <span className="hidden text-sm sm:inline xl:hidden">{wallet(db, user.id).points} pts</span>}
            <span className="hidden sm:block"><SoundButton /></span>
            <ThemeSwitch />
            <Bell />
            <Account onKeys={() => setPanel('help')} />
          </div>
        </header>
        {mobile && (
          <div className="drawer xl:hidden" onClick={(e) => e.target === e.currentTarget && setMobile(false)}>
            <div className="side-in ink">{brand}<SideNav groups={groups} onGo={() => setMobile(false)} />{staff && <Points />}</div>
          </div>
        )}
        <main id="main" tabIndex={-1} className="outline-none"><Outlet /></main>
      </div>
      <Keyboard panel={panel} setPanel={setPanel} />
    </div>
  );
};
