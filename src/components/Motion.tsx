// Interaction parts shared by the whole portal. Every one falls back to a plain change when the system asks for less motion.
import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cue } from '../feel';
import { skipLoading } from '../loading';
import { Icon } from './ui';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE = 'cubic-bezier(.22, 1, .36, 1)';

/** Buttons marked data-magnet lean towards a mouse that comes close. A [data-lean] label inside leans a little further. */
export const watchMagnets = () => {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  let frame = 0;
  const lean = (b: HTMLElement, x: number, y: number) => {
    b.style.translate = x || y ? `${x}px ${y}px` : '';
    const label = b.querySelector<HTMLElement>('[data-lean]');
    if (label) label.style.translate = x || y ? `${x * 0.6}px ${y * 0.6}px` : '';
  };
  document.addEventListener('pointermove', (e) => {
    if (frame || calm()) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      document.querySelectorAll<HTMLElement>('[data-magnet]').forEach((b) => {
        const r = b.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        const near = !b.matches(':disabled') && Math.abs(dx) < r.width / 2 + 26 && Math.abs(dy) < r.height / 2 + 26;
        if (near) lean(b, (dx / (r.width / 2 + 26)) * 7, (dy / (r.height / 2 + 26)) * 5);
        else if (b.style.translate) lean(b, 0, 0);
      });
    });
  }, { passive: true });
};

/** Slides its content in from the side the choice lies on, compared with the last one. */
export const Slide: React.FC<{ at: number; className?: string; children: React.ReactNode }> = ({ at, className, children }) => {
  const box = useRef<HTMLDivElement>(null);
  const last = useRef(at);
  useLayoutEffect(() => {
    const by = Math.sign(at - last.current);
    last.current = at;
    const el = box.current;
    const frame = el?.parentElement;
    if (!by || !el || !frame || calm()) return;
    frame.style.overflowX = 'clip'; // no sideways scroll bar during the move
    const run = el.animate([{ opacity: 0, transform: `translateX(${by * 34}px)` }, { opacity: 1, transform: 'none' }], { duration: 300, easing: EASE });
    const tidy = () => { frame.style.overflowX = ''; };
    run.onfinish = tidy;
    return () => { run.cancel(); tidy(); };
  }, [at]);
  return <div ref={box} className={className}>{children}</div>;
};

/** Copies text. The icon flips over to a check mark, and back. */
export const CopyButton: React.FC<{ text: string; label: string; children?: React.ReactNode; className?: string }> = ({ text, label, children, className = 'copy-icon' }) => {
  const [state, setState] = useState<'' | 'done' | 'failed'>('');
  useEffect(() => {
    if (!state) return;
    const t = setTimeout(() => setState(''), 1800);
    return () => clearTimeout(t);
  }, [state]);
  return (
    <button type="button" className={className} title={label} aria-label={children ? undefined : label} onClick={(e) => { e.stopPropagation(); navigator.clipboard.writeText(text).then(() => setState('done'), () => setState('failed')); }}>
      <span className="copy-flip" data-on={state === 'done' || undefined} aria-hidden="true"><Icon name="copy" /><Icon name="check-lg" /></span>
      {children && <span>{children}</span>}
      <span className="sr-only" role="status">{state === 'done' ? 'Copied' : state === 'failed' ? 'Could not copy. Select the text and copy it' : ''}</span>
    </button>
  );
};

/** Opens to its own height. The words follow a moment later. */
export const Accordion: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="accordion rule pt-4" data-open={open || undefined}>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}><Icon name="chevron-right" /> {title}</button>
      <div id={id} className="accordion-body" inert={!open}><div>{children}</div></div>
    </div>
  );
};

/** A rail with one stop for each item. The knob springs from stop to stop, and the stop it lands on pulses. */
export const Scrubber: React.FC<{ at: number; stops: { name: string; tone: 'good' | 'bad' | '' }[]; label: string; onMove: (i: number) => void }> = ({ at, stops, label, onMove }) => {
  const last = stops.length - 1;
  return (
    <div className="scrub" style={{ '--at': last ? at / last : 0 } as React.CSSProperties}>
      <div className="scrub-rail" aria-hidden="true">
        {stops.map((s, i) => <i key={i} data-tone={s.tone || undefined} data-here={i === at || undefined} style={{ left: `${(i / last) * 100}%` }} />)}
        <b />
      </div>
      <input type="range" min={0} max={last} step={1} value={at} aria-label={label} aria-valuetext={`${at + 1} of ${stops.length}, ${stops[at]?.name}`} title={stops[at]?.name} onChange={(e) => { cue('tab'); onMove(Number(e.target.value)); }} />
    </div>
  );
};

/** Grows `from` into the element that `into` finds once `go` has drawn the next view. */
export const morph = (from: HTMLElement | null | undefined, go: () => void, into: string) => {
  if (!from || !document.startViewTransition || calm()) return go();
  const root = document.documentElement;
  skipLoading();
  root.classList.add('morphing');
  from.style.viewTransitionName = 'morph';
  let to: HTMLElement | null = null;
  const t = document.startViewTransition(async () => {
    go();
    for (let i = 0; i < 40 && !(to = document.querySelector<HTMLElement>(into)); i += 1) await new Promise((r) => setTimeout(r, 8));
    from.style.viewTransitionName = '';
    if (to) to.style.viewTransitionName = 'morph';
  });
  t.ready.catch(() => { /* a second press skipped it */ });
  void t.finished.finally(() => {
    root.classList.remove('morphing');
    if (to) to.style.viewTransitionName = '';
  });
};

interface Entry { label: string; bad?: boolean; run: () => void }
/** What a table row or a card can do, read from the buttons it already has. */
const entriesFor = (row: HTMLElement): Entry[] => {
  const list: Entry[] = [];
  const box = row.querySelector<HTMLInputElement>('td:first-child > input[type=checkbox]');
  if (row.dataset.batch) list.push({ label: 'Open batch', run: () => row.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })) });
  row.querySelectorAll<HTMLElement>('td button, td a[href]').forEach((b) => {
    const label = (b.getAttribute('aria-label') || b.title || b.innerText).trim();
    if (label && label.length < 40 && !b.matches(':disabled') && !list.some((x) => x.label === label)) list.push({ label, bad: /danger/.test(b.className), run: () => b.click() });
  });
  if (box) list.push({ label: box.checked ? 'Deselect row' : 'Select row', run: () => box.click() });
  const id = row.querySelector<HTMLElement>('.id')?.innerText.trim();
  if (id) list.push({ label: 'Copy ID', run: () => void navigator.clipboard.writeText(id) });
  return list;
};

/** The right-click menu of rows and cards. It opens out of the very point that was clicked. Shift keeps the browser's own menu. */
export const RowMenu: React.FC = () => {
  const [menu, setMenu] = useState<{ x: number; y: number; list: Entry[]; row: HTMLElement } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const show = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      const row = t.closest<HTMLElement>('main tbody tr, main [data-batch]');
      if (!row || e.shiftKey || t.closest('input:not([type=checkbox]), textarea, a, img, video') || getSelection()?.toString()) return setMenu(null);
      const list = entriesFor(row);
      if (!list.length) return;
      e.preventDefault();
      const r = row.getBoundingClientRect();
      const keyed = !e.clientX && !e.clientY;
      setMenu({ x: keyed ? r.left + 24 : e.clientX, y: keyed ? r.top + 24 : e.clientY, list, row });
    };
    document.addEventListener('contextmenu', show);
    return () => document.removeEventListener('contextmenu', show);
  }, []);
  useLayoutEffect(() => {
    const el = box.current;
    if (!menu || !el) return;
    const x = Math.min(menu.x, innerWidth - el.offsetWidth - 8);
    const y = Math.min(menu.y, innerHeight - el.offsetHeight - 8);
    Object.assign(el.style, { left: `${x}px`, top: `${y}px`, transformOrigin: `${menu.x - x}px ${menu.y - y}px` });
    menu.row.setAttribute('data-menu', '');
    el.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
    const close = (e: Event) => { if (!(e.target instanceof Node && el.contains(e.target))) setMenu(null); };
    const events = ['pointerdown', 'wheel', 'resize', 'hashchange'];
    events.forEach((n) => window.addEventListener(n, close));
    return () => { events.forEach((n) => window.removeEventListener(n, close)); menu.row.removeAttribute('data-menu'); };
  }, [menu]);
  if (!menu) return null;
  const leave = (back: boolean) => { setMenu(null); if (back) (menu.row.matches('button') ? menu.row : menu.row.querySelector<HTMLElement>('button, a[href], input'))?.focus(); };
  const key = (e: React.KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); return leave(true); }
    const by = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (!by) return;
    e.preventDefault();
    const all = [...box.current!.querySelectorAll('button')];
    all[(all.indexOf(document.activeElement as HTMLButtonElement) + by + all.length) % all.length].focus();
  };
  return createPortal(
    <div ref={box} key={`${menu.x} ${menu.y}`} role="menu" aria-label="Row actions" className="menu row-menu" onKeyDown={key} onContextMenu={(e) => e.preventDefault()}>
      {menu.list.map((x) => <button key={x.label} type="button" role="menuitem" className="menu-item" style={x.bad ? { color: 'var(--danger)' } : undefined} onClick={() => { leave(true); x.run(); }}>{x.label}</button>)}
    </div>,
    document.body
  );
};
