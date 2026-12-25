import React, { lazy, Suspense, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { tinykeys } from 'tinykeys';
import { activeShortcuts, caps, GO_WAIT, keysOn, setKeysOn, useKeys } from '../keys';
import type { Shortcut } from '../keys';
import { pagesFor } from '../nav';
import { useUser } from '../store/AppContext';
import { Modal } from './ui';

const Palette = lazy(() => import('./Palette'));

export const Caps: React.FC<{ keys: string }> = ({ keys }) => (
  <span className="caps" aria-hidden="true">{caps(keys).map((press, i) => <span key={i}>{press.map((k) => <kbd key={k}>{k}</kbd>)}</span>)}</span>
);

const main = () => document.querySelector('main');
const shown = (el: HTMLElement) => el.offsetParent !== null;
const all = (selector: string) => Array.from(main()?.querySelectorAll<HTMLElement>(selector) ?? []).filter(shown);
const press = (selector: string) => all(selector).find((b) => !(b as HTMLButtonElement).disabled)?.click();

/** J and K: choose the next card in a list, or move the focus to the next row's first button in a table. */
const step = (by: number) => {
  const cards = all('.row-card');
  if (cards.length) {
    const next = cards[Math.min(cards.length - 1, Math.max(0, cards.findIndex((c) => c.classList.contains('on')) + by))];
    if (!next.classList.contains('on')) next.click();
    return next.focus();
  }
  const rows = all('.table tbody tr').map((r) => r.querySelector<HTMLElement>('a[href], button:not(:disabled)')).filter((x): x is HTMLElement => !!x);
  const at = rows.findIndex((r) => r.closest('tr')?.contains(document.activeElement));
  rows[at < 0 ? (by > 0 ? 0 : rows.length - 1) : Math.min(rows.length - 1, Math.max(0, at + by))]?.focus();
};
const pickTab = (n: number) => all('.pill, .tabs .tab, [data-tabs] > button')[n - 1]?.click();
const search = () => {
  const box = all('input').find((i) => /^search/i.test(`${i.getAttribute('aria-label') ?? ''}${(i as HTMLInputElement).placeholder}`)) as HTMLInputElement | undefined;
  box?.focus();
  box?.select();
};

const Help: React.FC<{ go: Shortcut[]; page: Shortcut[]; onClose: () => void }> = ({ go, page, onClose }) => {
  const [on, setOn] = useState(keysOn);
  const here = page.length > 0;
  const lists: [string, { keys: string; label: string }[]][] = [
    ...(here ? [['On this page', page.filter((s) => !s.keys.startsWith('Arrow'))] as [string, Shortcut[]]] : []),
    ['Lists and tables', [{ keys: '/', label: 'Search this page' }, ...(page.some((s) => s.keys === 'j') ? [] : [{ keys: 'j', label: 'Next row' }, { keys: 'k', label: 'Previous row' }]), { keys: 'Enter', label: 'Open the chosen row' }, { keys: '1', label: 'First filter; 2 is the second, and so on' }, { keys: ']', label: 'Next page of results' }, { keys: '[', label: 'Previous page of results' }]],
    ['Anywhere', [{ keys: '$mod+k', label: 'Search pages, records and actions' }, { keys: '?', label: 'Show this list' }, { keys: '$mod+Enter', label: 'Press the main button of an open dialog' }, { keys: 'Escape', label: 'Close, or leave a search box' }]],
    ['Go to a page', go],
  ];
  return (
    <Modal wide title="Keyboard shortcuts" onClose={onClose} footer={<button type="button" className="btn btn-primary" onClick={onClose}>Done</button>}>
      <label className="mb-5 flex cursor-pointer items-center gap-2.5"><input type="checkbox" checked={on} onChange={(e) => { setKeysOn(e.target.checked); setOn(e.target.checked); }} /> <span>Use single-key shortcuts <span className="muted">(Ctrl+K always works)</span></span></label>
      <div className="keys-help">
        {lists.map(([title, list]) => (
          <section key={title}><h3>{title}</h3><dl>{list.map((s) => <div key={s.keys}><dt>{s.label}</dt><dd><Caps keys={s.keys} /><span className="sr-only">{caps(s.keys).map((p) => p.join(' + ')).join(' then ')}</span></dd></div>)}</dl></section>
        ))}
      </div>
    </Modal>
  );
};

/** Everything the keyboard can do inside the portal. Mounted once, in the layout. */
export const Keyboard: React.FC<{ panel: '' | 'menu' | 'help'; setPanel: (p: '' | 'menu' | 'help') => void }> = ({ panel, setPanel }) => {
  const user = useUser();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [going, setGoing] = useState(false);
  const go: Shortcut[] = pagesFor(user.role).filter((p) => p.go).map((p) => ({ keys: `g ${p.go}`, label: p.label, run: () => navigate(p.to) }));
  const own = () => !!document.querySelector('[data-own-keys]');
  const everywhere: Shortcut[] = [
    { keys: '[Shift]+?', label: 'Shortcuts', run: () => setPanel('help') },
    { keys: '/', label: 'Search this page', run: search },
    { keys: 'j', label: 'Next row', run: () => own() || step(1) },
    { keys: 'k', label: 'Previous row', run: () => own() || step(-1) },
    { keys: ']', label: 'Next page', run: () => press('[aria-label="Next page"]') },
    { keys: '[', label: 'Previous page', run: () => press('[aria-label="Previous page"]') },
    ...[1, 2, 3, 4, 5, 6].map((n) => ({ keys: String(n), label: `Filter ${n}`, run: () => pickTab(n) })),
    { keys: 'g', label: 'Go to', run: () => setGoing(true) },
  ].map((s) => ({ ...s, keyOnly: true }));
  useKeys([...go, ...everywhere]);

  // Ctrl+K also works while typing, but never on top of another dialog.
  useEffect(() => tinykeys(window, {
    '$mod+k': (e: KeyboardEvent) => {
      e.preventDefault();
      if (panel === 'menu') setPanel('');
      else if (!document.querySelector('[role=dialog]')) setPanel('menu');
    },
  }, { ignore: (e) => e.isComposing || e.repeat }), [panel, setPanel]);

  // The list of destinations shows while the portal waits for the key after G.
  useEffect(() => {
    if (!going) return;
    const t = setTimeout(() => setGoing(false), GO_WAIT);
    const done = () => setGoing(false);
    const later = setTimeout(() => window.addEventListener('keydown', done, { once: true }));
    return () => { clearTimeout(t); clearTimeout(later); window.removeEventListener('keydown', done); };
  }, [going]);

  // Escape leaves a search box, so the single keys work again.
  useEffect(() => {
    const leave = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === 'Escape' && main()?.contains(t) && t.matches('input, select, textarea')) t.blur();
    };
    window.addEventListener('keydown', leave);
    return () => window.removeEventListener('keydown', leave);
  }, []);

  const page = () => activeShortcuts().filter((s) => !go.some((x) => x.keys === s.keys) && !everywhere.some((x) => x.keys === s.keys && x.label === s.label));
  return (
    <>
      {going && <div className="go-hint" aria-hidden="true"><strong>Go to</strong>{go.map((s) => <span key={s.keys}><kbd>{s.keys.slice(2).toUpperCase()}</kbd>{s.label}</span>)}</div>}
      {panel === 'help' && <Help go={go} page={page()} onClose={() => setPanel('')} />}
      {panel === 'menu' && <Suspense fallback={null}><Palette key={pathname} page={page().filter((s) => !s.keyOnly)} onClose={() => setPanel('')} onHelp={() => setPanel('help')} /></Suspense>}
    </>
  );
};
