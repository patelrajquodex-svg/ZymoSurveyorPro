import React, { useEffect, useState } from 'react';
import { RowMenu } from './Motion';
import { AnimatePresence } from 'motion/react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { us, wallet } from '../data/model';
import { menuFor, pagesFor } from '../nav';
import type { NavGroup } from '../nav';
import { useApp, useUser } from '../store/AppContext';
import { Swipe } from './Live';
import { Caps, Keyboard } from './Keyboard';
import { Logo } from './Logo';
import { usePopup } from './table';
import { Roll, SoundButton, ThemeSwitch } from './Touch';
import { Avatar, Icon } from './ui';

const Group: React.FC<{ group: NavGroup }> = ({ group }) => {
  const { open, setOpen, ref } = usePopup();
  const { pathname } = useLocation();
  const here = group.items?.some((i) => pathname.startsWith(i.to));
  const base = 'nav-item';
  if (group.to) {
    return (
      <NavLink to={group.to} className={base}>
        <Icon name={group.icon} /> {group.label}
      </NavLink>
    );
  }
  return (
    <div className="relative" ref={ref} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(true)} className={base} data-here={here || undefined}>
        <Icon name={group.icon} /> {group.label} <Icon name="chevron-down" className="text-[.6rem] opacity-60" />
      </button>
      {open && (
        <div className="absolute left-0 top-full z-40 pt-1">
          <div className="menu static min-w-[11.5rem]">
            {group.items?.map(({ label, to, go }) => (
              <Link key={to} to={to} onClick={() => setOpen(false)} className={`menu-item !flex items-center justify-between gap-6 ${pathname === to ? 'on' : ''}`}>{label}{go && <Caps keys={`g ${go}`} />}</Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const Bell: React.FC = () => {
  const { db, act, toast } = useApp();
  const user = useUser();
  const { open, setOpen, ref } = usePopup();
  const mine = db.bell.filter((b) => b.to === user.role || b.to === user.id).sort((a, b) => b.at.localeCompare(a.at));
  const unread = mine.filter((b) => !b.read).length;
  const ids = new Set(mine.map((b) => b.id));
  return (
    <div className="relative" ref={ref}>
      <button type="button" className="round relative" aria-label={`Notifications, ${unread} unread`} aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="bell" />
        {unread > 0 && <span className="badge b-red absolute -right-2 -top-2.5">{unread}</span>}
      </button>
      {open && (
        <div className="menu right-0 mt-2 max-h-[24rem] w-[min(23rem,90vw)] overflow-y-auto !py-0">
          <div className="flex items-center gap-1 px-4 py-2.5">
            <strong className="flex-1 font-semibold">Notifications</strong>
            <button type="button" className="px-2" title="Refresh notifications" aria-label="Refresh notifications" ><Icon name="arrow-repeat" /></button>
            <button type="button" className="px-2 disabled:opacity-40" title="Mark all as read" aria-label="Mark all as read" disabled={!unread} onClick={() => act((d) => d.bell.forEach((b) => { if (ids.has(b.id)) b.read = true; }))}><Icon name="check2-all" /></button>
            <button type="button" className="px-2 disabled:opacity-40" title="Clear notifications" aria-label="Clear notifications" disabled={!mine.length} onClick={() => { act((d) => { d.bell = d.bell.filter((b) => !ids.has(b.id)); }); toast('Notifications cleared.', 'success', () => act((d) => { d.bell = [...mine, ...d.bell].sort((a, b) => b.at.localeCompare(a.at)); })); }}><Icon name="trash" /></button>
          </div>
          <AnimatePresence initial={false}>
            {mine.map((b) => {
              const read = () => act((d) => { const x = d.bell.find((i) => i.id === b.id); if (x) x.read = true; });
              const drop = () => act((d) => { d.bell = d.bell.filter((x) => x.id !== b.id); });
              return (
                <Swipe key={b.id} left="Clear" right="Read" onLeft={drop} onRight={read}>
                  <button type="button" data-unread={!b.read || undefined} aria-description="Press Delete to clear this notification" className="bell-row rule block w-full px-4 py-2 text-left" onKeyDown={(e) => { if (e.key !== 'Delete') return; const next = e.currentTarget.closest('.swipe')?.nextElementSibling?.querySelector('button') ?? ref.current?.querySelector('button'); drop(); next?.focus(); }} onClick={read}>
                    <span className="block font-medium">{b.title}</span>
                    <span className="muted block text-sm">{b.text}</span>
                    <span className="muted block text-sm">{us(b.at)}</span>
                  </button>
                </Swipe>
              );
            })}
          </AnimatePresence>
          {mine.length === 0 && <p className="empty rule muted flex items-center gap-2 px-4 py-3"><Icon name="bell-slash" /> No notifications.</p>}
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
      <button type="button" aria-label="Account menu" aria-expanded={open} onClick={() => setOpen(!open)}><Avatar initials={user.initials} image={user.avatar} /></button>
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
  const { db, toast } = useApp();
  const user = useUser();
  const { pathname } = useLocation();
  const [mobile, setMobile] = useState(false);
  const [panel, setPanel] = useState<'' | 'menu' | 'help'>('');
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  const groups = menuFor(user.role);
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 masthead flex h-16 items-center gap-2 px-3 sm:gap-3 sm:px-6">
        <button type="button" className="btn btn-outline btn-icon shrink-0 xl:hidden" aria-label="Menu" aria-expanded={mobile} onClick={() => setMobile(!mobile)}><Icon name="list" className="text-xl" /></button>
        <Link to="/dashboard" className="flex h-9 items-center gap-3">
          <Logo className="h-[20px] sm:h-[26px]" />
          <span className="role-tag">{user.roleLabel}</span>
        </Link>
        <nav className="mx-auto hidden items-center gap-1 xl:flex" aria-label="Main">{groups.map((g) => <Group key={g.label} group={g} />)}</nav>
        <div className="ml-auto flex items-center gap-1.5 sm:gap-3 xl:ml-0">
          {user.role !== 'super_admin' && (
            <span className="points hidden sm:flex">
              <Icon name="wallet2" />
              <span className="font-semibold tabular-nums"><Roll value={wallet(db, user.id).points} /> pts</span>
              <button type="button" aria-label="Refresh points" onClick={() => toast('Points are up to date.')}><Icon name="arrow-clockwise" /></button>
            </span>
          )}
          <button type="button" className="find" aria-label="Search pages, records and actions" aria-keyshortcuts="Control+K Meta+K" title="Search pages, records and actions" onClick={() => setPanel('menu')}><Icon name="search" /><span>Search</span><Caps keys="$mod+k" /></button>
          <span className="hidden sm:block"><SoundButton /></span>
          <ThemeSwitch />
          <Bell />
          <Account onKeys={() => setPanel('help')} />
        </div>
      </header>
      {mobile && (
        <nav className="card unfold grid gap-1 !rounded-none p-3 sm:grid-cols-3 xl:hidden" aria-label="Main">
          {pagesFor(user.role).map(({ label, to }) => <Link key={to} to={to} onClick={() => setMobile(false)} className={`menu-item ${pathname === to ? 'on' : ''}`}>{label}</Link>)}
        </nav>
      )}
      <main><Outlet /></main>
      <RowMenu />
      <Keyboard panel={panel} setPanel={setPanel} />
    </div>
  );
};
