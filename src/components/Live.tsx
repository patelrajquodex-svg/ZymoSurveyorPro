import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, useMotionValue, useSpring, useTransform, useVelocity } from 'motion/react';
import * as m from 'motion/react-m';
import { Icon } from './ui';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE = 'cubic-bezier(.22, 1, .36, 1)';

/** Chips thrown from a point when a check or a payment goes through. They remove themselves. */
export const burst = (from: Element | null, delay = 0) => {
  if (!from || calm()) return;
  const r = from.getBoundingClientRect();
  const css = getComputedStyle(document.documentElement);
  const colors = ['--neon', '--accent', '--signal'].map((k) => css.getPropertyValue(k));
  const layer = document.createElement('div');
  layer.className = 'burst';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px`;
  document.body.append(layer);
  const runs = Array.from({ length: 16 }, (_, i) => {
    const chip = document.createElement('i');
    chip.style.background = colors[i % 5 === 4 ? 2 : i % 2];
    layer.append(chip);
    const angle = (i / 16) * Math.PI * 2 + Math.random() * 0.3;
    const far = 46 + Math.random() * 42;
    const x = Math.cos(angle) * (far + r.width / 4);
    const y = Math.sin(angle) * far;
    return chip.animate(
      [{ transform: 'scale(.4)', opacity: 0 }, { transform: `translate(${x * 0.75}px, ${y * 0.75}px) rotate(${angle * 90}deg)`, opacity: 1, offset: 0.35 }, { transform: `translate(${x}px, ${y + 30}px) rotate(${angle * 200}deg) scale(.5)`, opacity: 0 }],
      { duration: 620 + Math.random() * 180, delay, easing: EASE, fill: 'both' }
    ).finished;
  });
  void Promise.allSettled(runs).then(() => layer.remove());
};

/** Grey shapes in the size of what is loading. What replaces them settles in row by row. */
export const Skeleton: React.FC<{ label: string; kind?: 'rows' | 'chart' | 'stats' }> = ({ label, kind = 'rows' }) => {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = box.current;
    const parent = el?.parentElement;
    if (!el || !parent) return;
    const at = [...parent.children].indexOf(el);
    return () => {
      if (calm()) return;
      // A copy of the shapes stays on top and dissolves while the real rows come up through it.
      const r = el.getBoundingClientRect();
      const ghost = el.cloneNode(true) as HTMLElement;
      ghost.setAttribute('aria-hidden', 'true');
      ghost.removeAttribute('role');
      ghost.querySelector('.sr-only')?.remove();
      ghost.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;z-index:20;pointer-events:none`;
      document.body.append(ghost);
      ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 360, easing: 'ease-out', fill: 'forwards' }).onfinish = () => ghost.remove();
      // The new content is in the page by the next frame, before it is painted.
      queueMicrotask(() => [...parent.children].slice(at, at + 8).forEach((c, i) => c.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 280, delay: i * 50, easing: EASE, fill: 'backwards' })));
    };
  }, []);
  return (
    <div ref={box} className={`skeleton is-${kind}`} role="status">
      <span className="sr-only">{label}</span>
      {Array.from({ length: kind === 'stats' ? 6 : kind === 'chart' ? 14 : 5 }, (_, i) => <span key={i} aria-hidden="true" style={{ '--i': i } as React.CSSProperties} />)}
    </div>
  );
};

/** Says how an entry is doing while it is typed: counting, right, or what is wrong once typing pauses. */
export const Typing: React.FC<{ value: string; ok: boolean; good: string; hint: string; bad?: string; id?: string }> = ({ value, ok, good, hint, bad, id }) => {
  const [paused, setPaused] = useState('');
  useEffect(() => { const t = setTimeout(() => setPaused(value), 700); return () => clearTimeout(t); }, [value]);
  const state = !value ? 'idle' : ok ? 'ok' : bad || paused === value ? 'bad' : 'idle';
  const text = state === 'ok' ? good : (state === 'bad' && bad) || hint;
  return (
    <p id={id} className="typing" data-state={state}>
      <span className="typing-mark" aria-hidden="true">{state === 'ok' && <svg viewBox="0 0 16 16"><path d="m3.5 8.5 3 3 6-7" pathLength="1" /></svg>}</span>
      <span role="status" key={state === 'idle' ? 'idle' : text} className={state === 'idle' ? '' : 'typing-text'}>{text}</span>
    </p>
  );
};

/** Lists marked data-elastic stretch a little when they are pulled past their end, then spring back. */
export const watchElastic = () => {
  let el: HTMLElement | null = null;
  let pull = 0;
  let timer = 0;
  const release = () => {
    const was = el;
    if (!was) return;
    const from = pull;
    el = null;
    pull = 0;
    was.removeAttribute('data-pulled');
    for (const c of was.children) c.animate([{ translate: `0 ${from}px` }, { translate: `0 ${-from * 0.18}px`, offset: 0.55 }, { translate: '0 0' }], { duration: 380, easing: 'ease-out' });
  };
  const add = (target: EventTarget | null, by: number) => {
    const list = (target as Element | null)?.closest?.<HTMLElement>('[data-elastic]');
    if (!list || calm() || list.scrollHeight <= list.clientHeight + 1) return;
    const root = document.documentElement;
    const atEnd = by > 0 ? list.scrollTop + list.clientHeight >= list.scrollHeight - 1 && scrollY + innerHeight >= root.scrollHeight - 1 : list.scrollTop <= 0 && scrollY <= 0;
    if (!atEnd) return release();
    if (el && el !== list) release();
    el = list;
    pull = Math.max(-18, Math.min(18, pull - by * 0.09 * (1 - Math.abs(pull) / 20)));
    list.style.setProperty('--pull', `${pull}px`);
    list.setAttribute('data-pulled', '');
    clearTimeout(timer);
    timer = window.setTimeout(release, 90);
  };
  document.addEventListener('wheel', (e) => { if (!e.ctrlKey) add(e.target, e.deltaMode ? e.deltaY * 16 : e.deltaY); }, { passive: true });
  // iPhones and iPads already stretch lists themselves.
  if (CSS.supports('-webkit-touch-callout', 'none')) return;
  let y = 0;
  document.addEventListener('touchstart', (e) => { y = e.touches[0].clientY; }, { passive: true });
  document.addEventListener('touchmove', (e) => { const now = e.touches[0].clientY; add(e.target, (y - now) * 2); y = now; }, { passive: true });
  document.addEventListener('touchend', release, { passive: true });
};

/** A row that can be pulled aside. Past a third of its width, letting go runs the action. */
export const Swipe: React.FC<{ onLeft: () => void; onRight?: () => void; left: string; right: string; children: React.ReactNode }> = ({ onLeft, onRight, left, right, children }) => {
  const [side, setSide] = useState<'' | 'left' | 'right'>('');
  const [armed, setArmed] = useState(false);
  const x = useMotionValue(0);
  const tilt = useSpring(useTransform(useVelocity(x), [-1400, 0, 1400], [-5, 0, 5]), { stiffness: 380, damping: 22 });
  const box = useRef<HTMLDivElement>(null);
  const dragged = useRef(false);
  const limit = () => (box.current?.offsetWidth ?? 300) / 3;
  return (
    <m.div ref={box} layout="position" exit={{ opacity: 0, x: -80, transition: { duration: 0.16 } }} className="swipe" data-side={side || undefined} data-armed={armed || undefined}>
      <span className="swipe-under" aria-hidden="true"><span><Icon name="check2" /> {right}</span><span>{left} <Icon name="trash" /></span></span>
      <m.div
        className="swipe-top"
        style={{ x, rotate: tilt }}
        drag="x"
        dragDirectionLock
        dragSnapToOrigin
        dragElastic={{ left: 0.9, right: onRight ? 0.9 : 0.1 }}
        dragConstraints={{ left: 0, right: 0 }}
        dragTransition={{ bounceStiffness: 520, bounceDamping: 34 }}
        onDragStart={() => { dragged.current = true; }}
        onDrag={(_, i) => { setSide(i.offset.x < 0 ? 'left' : 'right'); setArmed(Math.abs(i.offset.x) > limit() && (i.offset.x < 0 || !!onRight)); }}
        onDragEnd={(_, i) => {
          setArmed(false);
          setTimeout(() => { dragged.current = false; }, 0);
          if (i.offset.x < -limit()) onLeft();
          else if (i.offset.x > limit()) onRight?.();
        }}
        onClickCapture={(e) => { if (dragged.current) { e.preventDefault(); e.stopPropagation(); } }}
      >
        {children}
      </m.div>
    </m.div>
  );
};

export interface Selection { ids: string[]; has: (id: string) => boolean; pick: (id: string, page: string[], range: boolean) => void; all: (page: string[]) => void; clear: () => void }
/** Chosen rows of a list. Rows that a filter hides stop counting. */
export function useSelection(rows: { id: string }[]): Selection {
  const [chosen, setChosen] = useState<string[]>([]);
  const last = useRef('');
  const here = new Set(rows.map((r) => r.id));
  const ids = chosen.filter((id) => here.has(id));
  return {
    ids,
    has: (id) => ids.includes(id),
    pick: (id, page, range) => {
      const [a, b] = [page.indexOf(last.current), page.indexOf(id)];
      const span = range && a >= 0 ? page.slice(Math.min(a, b), Math.max(a, b) + 1) : [id];
      setChosen(ids.includes(id) ? ids.filter((x) => !span.includes(x)) : [...ids.filter((x) => !span.includes(x)), ...span]);
      last.current = id;
    },
    all: (page) => setChosen(page.every((id) => ids.includes(id)) ? ids.filter((id) => !page.includes(id)) : [...new Set([...ids, ...page])]),
    clear: () => setChosen([]),
  };
}

/** Rises while rows are chosen. The chosen rows pile up in it, and its buttons follow how many there are. */
export const SelectionBar: React.FC<{ selection: Selection; name: (id: string) => string; one?: (id: string) => React.ReactNode; children: React.ReactNode }> = ({ selection, name, one, children }) => {
  const { ids, clear } = selection;
  const on = ids.length > 0;
  useEffect(() => {
    if (!on) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('[role=dialog], .menu')) clear(); };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  });
  return createPortal(
    <AnimatePresence>
      {on && (
        <m.div role="region" aria-label="Selected rows" className="select-bar" initial={{ opacity: 0, y: 28, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }} exit={{ opacity: 0, y: 28, x: '-50%', transition: { duration: 0.16 } }} transition={{ type: 'spring', stiffness: 460, damping: 34 }}>
          <span className="pile" aria-hidden="true">
            <AnimatePresence initial={false}>
              {ids.slice(-4).map((id, i, pile) => {
                const up = pile.length - 1 - i;
                return <m.span key={id} initial={{ opacity: 0, y: -34, rotate: 0, scale: 1.1 }} animate={{ opacity: 1, y: -up * 3, x: -up * 5, rotate: -up * 5, scale: 1 }} exit={{ opacity: 0, y: -24, transition: { duration: 0.14 } }} transition={{ type: 'spring', stiffness: 420, damping: 26 }}>{name(id).slice(0, 2).toUpperCase()}</m.span>;
              })}
            </AnimatePresence>
          </span>
          <span role="status" className="min-w-0 truncate">{ids.length === 1 ? name(ids[0]) : `${ids.length} selected`}</span>
          <span className="flex items-center gap-1">
            {ids.length === 1 && one?.(ids[0])}
            {children}
            <button type="button" aria-label="Clear selection" title="Clear selection (Esc)" onClick={clear}><Icon name="x-lg" /></button>
          </span>
        </m.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
