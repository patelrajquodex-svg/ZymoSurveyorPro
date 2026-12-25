import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Command } from 'cmdk';
import { useNavigate } from 'react-router-dom';
import { batchInfo, findPerson, fullName, surveyKind, surveyTitle } from '../data/model';
import { cue, isMuted, setMuted } from '../feel';
import type { Shortcut } from '../keys';
import { pagesFor } from '../nav';
import { useApp, useUser } from '../store/AppContext';
import { Caps } from './Keyboard';
import { Icon } from './ui';

const PATH = { Admin: 'admin', Validator: 'validators', Surveyor: 'surveyors' } as const;

/** The Ctrl+K menu. It lists only what this person may open, by the same rules as the pages. */
const Palette: React.FC<{ page: Shortcut[]; onClose: () => void; onHelp: () => void }> = ({ page, onClose, onHelp }) => {
  const { db, toggleTheme, theme, signOut } = useApp();
  const user = useUser();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    box.current?.querySelector('input')?.focus();
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; before?.focus?.(); };
  }, []);

  const isSuper = user.role === 'super_admin';
  const restricted = !!findPerson(db, user.id)?.restrictions.includes('Admin panel access');
  const pages = pagesFor(user.role).filter((p) => !restricted || p.to.startsWith('/support'));
  const deep = query.trim().length > 1 && !restricted;
  const batches = deep ? db.batches.filter((b) => b.state === 'live' && (isSuper || (user.role === 'admin' ? b.adminId : b.validatorId) === user.id)) : [];
  const mine = new Set(batches.map((b) => b.id));
  const surveys = deep ? db.surveys.filter((s) => !s.removed && mine.has(s.batchId)) : [];
  const people = deep && isSuper ? db.people : [];
  const tickets = deep ? db.tickets.filter((t) => !t.deleted && (isSuper || !t.staff || t.userId === user.id)) : [];

  const run = (action: () => void) => () => { onClose(); setTimeout(action); };
  const open = (to: string) => run(() => navigate(to));
  const item = (key: string, icon: string, label: string, note: string, action: () => void, keys?: string, extra: string[] = []) => (
    <Command.Item key={key} value={key} keywords={[label, note, ...extra]} onSelect={action}>
      <Icon name={icon} /><span className="min-w-0 flex-1 truncate">{label}{note && <span className="muted ml-2 text-sm">{note}</span>}</span>{keys && <Caps keys={keys} />}
    </Command.Item>
  );
  // Match on what the person can read, not on the internal key. Every typed word must appear.
  const filter = (_: string, search: string, words: string[] = []) => {
    const text = words.join(' ').toLowerCase();
    const parts = search.toLowerCase().split(/\s+/).filter(Boolean);
    if (!parts.every((p) => text.includes(p))) return 0;
    return words[0]?.toLowerCase().startsWith(parts[0]) ? 1 : text.split(/\s+/).some((w) => w.startsWith(parts[0])) ? 0.7 : 0.4;
  };

  return createPortal(
    <div className="fixed inset-0 z-50 bg-black/50 px-3 pt-[12vh]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={box} role="dialog" aria-modal="true" aria-label="Search pages, records and actions" className="palette modal-in" onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } if (e.key === 'Tab') e.preventDefault(); }}>
        <Command label="Search pages, records and actions" loop filter={filter}>
          <div className="palette-top"><Icon name="search" className="muted" /><Command.Input value={query} onValueChange={setQuery} placeholder={isSuper ? 'Search a page, batch, survey, person or ticket' : 'Search a page, batch, survey or ticket'} /><kbd aria-hidden="true">Esc</kbd></div>
          <Command.List>
            <Command.Empty>Nothing matches “{query}”. Try an ID, a name or a page</Command.Empty>
            {page.length > 0 && <Command.Group heading="On this page">{page.map((s) => item(`do-${s.keys}`, 'arrow-return-right', s.label, '', run(() => s.run?.()), s.keys))}</Command.Group>}
            <Command.Group heading="Go to">{pages.map((p) => item(`page-${p.to}`, 'arrow-right-short', p.label, p.group, open(p.to), p.go && `g ${p.go}`))}</Command.Group>
            {batches.length > 0 && <Command.Group heading="Batches">{batches.map((b) => { const i = batchInfo(db, b); return item(`batch-${b.id}`, 'collection', b.id, `${i.surveyor}, ${i.workflow}`, open(`/batches/${b.id}`)); })}</Command.Group>}
            {surveys.length > 0 && <Command.Group heading="Surveys">{surveys.map((s) => item(`survey-${s.id}`, 'file-text', surveyTitle(s) || surveyKind(s), `${s.id}, ${surveyKind(s)}`, open(`/batches/${s.batchId}?survey=${s.id}`), undefined, [s.batchId]))}</Command.Group>}
            {people.length > 0 && <Command.Group heading="People">{people.map((p) => item(`person-${p.id}`, 'person', fullName(p), `${p.role}, ${p.id}`, open(`/users/${PATH[p.role]}/${p.id}`), undefined, [p.email]))}</Command.Group>}
            {tickets.length > 0 && <Command.Group heading="Tickets">{tickets.map((t) => item(`ticket-${t.id}`, 'chat', t.subject, `${t.id}, ${t.userName}, ${t.status}`, open(`/support/tickets?scope=${isSuper ? 'all' : t.userId === user.id ? 'mine' : 'queue'}&ticket=${t.id}`)))}</Command.Group>}
            <Command.Group heading="Actions">
              {item('theme', theme === 'dark' ? 'sun' : 'moon', `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`, '', run(() => { cue('flip'); toggleTheme(); }), undefined, ['theme'])}
              {item('sound', 'volume-up', isMuted() ? 'Turn sounds on' : 'Turn sounds off', '', run(() => { setMuted(!isMuted()); window.dispatchEvent(new Event('zymo-sound')); }), undefined, ['mute'])}
              {item('help', 'keyboard', 'Keyboard shortcuts', '', () => onHelp(), '?')}
              {item('out', 'box-arrow-left', 'Logout', '', run(() => { signOut(); navigate(isSuper ? '/slogin' : '/login'); }), undefined, ['sign out'])}
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>,
    document.body
  );
};
export default Palette;
