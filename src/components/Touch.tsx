// Micro-interactions, rewritten for this portal from four MIT-licensed collections:
// awesome-ui-interactions (stamp, code entry), microinteractions.dev (hold to confirm, tab line),
// uselayouts (save label, switch, gliding tab) and Foley (sounds, in feel.ts).
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { cue, isMuted, setMuted } from '../feel';
import { useApp } from '../store/AppContext';
import { burst } from './Live';
import { Icon } from './ui';

/** The rubber stamp on a decided survey. It lands only when the decision was made just now. */
export const Stamp: React.FC<{ decision: 'Approved' | 'Rejected'; by: string; fresh: boolean }> = ({ decision, by, fresh }) => {
  const mark = useRef<HTMLSpanElement>(null);
  useEffect(() => { if (fresh && decision === 'Approved') burst(mark.current, 190); }, [fresh, decision]);
  return <span ref={mark} className={`stamp ${decision === 'Rejected' ? 'bad' : ''} ${fresh ? 'land' : ''}`} aria-hidden="true">{decision}<small>{by}</small></span>;
};

const HOLD = 1200;
/** Runs the action only after an unbroken press, for steps that pay somebody or take something away. Letting go drains it again. */
export const HoldButton: React.FC<{ label: string; disabled?: boolean; danger?: boolean; onDone: () => void }> = ({ label, disabled, danger, onDone }) => {
  const time = danger ? 900 : HOLD;
  const [holding, setHolding] = useState(false);
  const timer = useRef(0);
  const key = useRef('');
  const button = useRef<HTMLButtonElement>(null);
  const done = () => { navigator.vibrate?.(14); if (!danger) burst(button.current); onDone(); };
  const stop = () => { clearTimeout(timer.current); timer.current = 0; key.current = ''; setHolding(false); };
  const start = () => {
    if (disabled || timer.current) return;
    setHolding(true);
    timer.current = window.setTimeout(() => { stop(); done(); }, time);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  const inside = (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return e.clientX >= r.left - 6 && e.clientX <= r.right + 6 && e.clientY >= r.top - 6 && e.clientY <= r.bottom + 6;
  };
  return (
    <span className="inline-flex flex-col items-center">
      <button
        ref={button}
        type="button"
        className={`btn hold ${danger ? 'btn-danger' : 'btn-primary'}`}
        style={{ '--hold': `${time}ms` } as React.CSSProperties}
        disabled={disabled}
        aria-label={`Hold to ${label.toLowerCase()}`}
        aria-description="Press and hold for about one second. Letting go cancels"
        data-holding={holding || undefined}
        onPointerDown={(e) => { if (e.button || e.ctrlKey || e.metaKey || e.altKey) return; e.currentTarget.setPointerCapture(e.pointerId); start(); }}
        onPointerMove={(e) => { if (timer.current && !key.current && !inside(e)) stop(); }}
        onLostPointerCapture={stop}
        onBlur={stop}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && timer.current) { e.stopPropagation(); stop(); }
          if (e.key !== ' ' && e.key !== 'Enter') return;
          e.preventDefault();
          if (!e.repeat) { start(); key.current = e.key; }
        }}
        onKeyUp={(e) => { if (e.key === ' ') e.preventDefault(); if (e.key === key.current) stop(); }}
        // Assistive tools press without a pointer or a key. The dialog around this button has already asked them once.
        onClick={(e) => { if (e.detail === 0 && !timer.current && !disabled) done(); }}
      >
        <span aria-hidden="true">Hold to {label.toLowerCase()}</span>
        <span aria-hidden="true" data-hold="" className="hold-tide"><svg viewBox="0 0 12 80" preserveAspectRatio="none"><path d="M0 0H4Q12 10 4 20T4 40T4 60T4 80H0Z" /></svg></span>
        <span aria-hidden="true" data-hold="" className="hold-fill">Hold to {label.toLowerCase()}</span>
      </button>
    </span>
  );
};

/** One line under the selected tab. Its front edge leaves first and the back edge catches up. It must be the last child of a .tabs row. */
export const TabLine: React.FC<{ on: string }> = ({ on }) => {
  const line = useRef<HTMLSpanElement>(null);
  const from = useRef(0);
  useLayoutEffect(() => {
    const el = line.current;
    const row = el?.parentElement;
    if (!el || !row) return;
    const place = () => {
      const tab = row.querySelector<HTMLElement>('.tab.on');
      if (!tab) return;
      if (tab.offsetLeft !== from.current) el.dataset.to = tab.offsetLeft > from.current ? 'right' : 'left';
      from.current = tab.offsetLeft;
      el.style.left = `${tab.offsetLeft}px`;
      el.style.right = `${row.clientWidth - tab.offsetLeft - tab.offsetWidth}px`;
    };
    place();
    const ready = requestAnimationFrame(() => el.setAttribute('data-ready', ''));
    const watch = new ResizeObserver(place);
    watch.observe(row);
    return () => { cancelAnimationFrame(ready); watch.disconnect(); };
  }, [on]);
  return <span ref={line} className="tab-line" aria-hidden="true" />;
};

const plates = new Map<string, DOMRect>();
/** The dark plate behind the chosen filter. It stretches over from the last one: front edge first, then the back edge. */
export const PillPlate: React.FC<{ group: string }> = ({ group }) => {
  const plate = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = plate.current!;
    const now = el.getBoundingClientRect();
    const was = plates.get(group);
    if (was && Math.abs(was.top - now.top) < 4 && was.left !== now.left && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const right = now.left > was.left;
      const front = { duration: 210, easing: 'cubic-bezier(.3, .7, .3, 1)' };
      const back = { duration: 400, easing: 'cubic-bezier(.5, 0, .15, 1)' };
      el.animate([{ left: `${was.left - now.left - 1}px` }, { left: '-1px' }], right ? back : front);
      el.animate([{ right: `${now.right - was.right - 1}px` }, { right: '-1px' }], right ? front : back);
    }
    return () => {
      const last = el.getBoundingClientRect();
      plates.set(group, last);
      setTimeout(() => plates.get(group) === last && plates.delete(group), 60);
    };
  }, [group]);
  return <span ref={plate} className="pill-plate" />;
};

/** A number that rolls into place when it changes, and stays still on the first paint. */
export const Roll: React.FC<{ value: string | number }> = ({ value }) => {
  const [first] = useState(value);
  const [moved, setMoved] = useState(false);
  if (!moved && value !== first) setMoved(true);
  return <span key={value} className={moved ? 'roll' : 'inline-block'}>{value}</span>;
};

/** "Save settings" turns into "Saved" letter by letter. Raise `count` after each successful save. */
export const SaveLabel: React.FC<{ idle: string; count: number }> = ({ idle, count }) => {
  const [done, setDone] = useState(0);
  const text = count > done ? 'Saved' : idle;
  useEffect(() => {
    if (!count) return;
    cue('saved');
    const t = setTimeout(() => setDone(count), 1600);
    return () => clearTimeout(t);
  }, [count]);
  return (
    <span className="grid">
      <span className="sr-only">{idle}</span>
      <span aria-hidden="true" className="invisible col-start-1 row-start-1">{idle}</span>
      <span aria-hidden="true" className="col-start-1 row-start-1 flex justify-center whitespace-pre">
        <AnimatePresence mode="popLayout" initial={false}>
          {[...text].map((c, i) => <m.span key={`${c}${i}`} layout="position" initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.4 }} transition={{ type: 'spring', stiffness: 520, damping: 34 }} className="inline-block">{c}</m.span>)}
        </AnimatePresence>
      </span>
    </span>
  );
};

/** The new theme opens as a circle from the switch. Browsers without view transitions change at once. */
const reveal = (from: Element, change: () => void) => {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return change();
  const r = from.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.documentElement.classList.add('theming');
  const t = document.startViewTransition(() => flushSync(change));
  t.ready.then(() => document.documentElement.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 520, easing: 'cubic-bezier(.4, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' })).catch(() => { /* a second press skipped it */ });
  void t.finished.finally(() => document.documentElement.classList.remove('theming'));
};

/** A physical day and night switch with a ridged knob. */
export const ThemeSwitch: React.FC = () => {
  const { theme, toggleTheme } = useApp();
  const knob = useRef<HTMLSpanElement>(null);
  const before = useRef(theme);
  // The knob stretches on its way over, squashes against the end, and settles.
  useLayoutEffect(() => {
    if (before.current === theme) return;
    before.current = theme;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const at = (x: number, width: number) => ({ transform: `translateX(${x}px)`, width: `${width}px` });
    const go = [at(22, 24), { ...at(5, 40), offset: 0.38 }, { ...at(0, 19), offset: 0.62 }, { ...at(0, 27), offset: 0.8 }, at(0, 24)];
    const back = [at(0, 24), { ...at(3, 40), offset: 0.38 }, { ...at(27, 19), offset: 0.62 }, { ...at(19, 27), offset: 0.8 }, at(22, 24)];
    knob.current?.animate(theme === 'dark' ? go : back, { duration: 560, easing: 'ease-out' });
  }, [theme]);
  const label = `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`;
  return (
    <button type="button" className="switch" data-on={theme === 'dark' || undefined} title={label} aria-label={label} onClick={(e) => { cue('flip'); reveal(e.currentTarget, toggleTheme); }}>
      <Icon name="sun" /><Icon name="moon" />
      <span ref={knob} className="switch-knob" />
    </button>
  );
};

export const SoundButton: React.FC = () => {
  const [off, setOff] = useState(isMuted);
  useEffect(() => {
    const sync = () => setOff(isMuted());
    window.addEventListener('zymo-sound', sync);
    return () => window.removeEventListener('zymo-sound', sync);
  }, []);
  const label = off ? 'Turn sounds on' : 'Turn sounds off';
  return (
    <button type="button" className="round" title={label} aria-label={label} onClick={() => { setMuted(!off); setOff(!off); if (off) cue('flip'); }}><Icon name={off ? 'volume-mute' : 'volume-up'} /></button>
  );
};

/** Six cells drawn over one real input, so typing, pasting and autofill keep working. */
export const CodeCells: React.FC<{ code: string; length: number; state: '' | 'wrong' | 'ok'; tries: number; children: React.ReactNode }> = ({ code, length, state, tries, children }) => (
  <div className="code" data-state={state}>
    {children}
    <div key={tries} className="code-cells" aria-hidden="true">
      {Array.from({ length }, (_, i) => <span key={i} className={i === Math.min(code.length, length - 1) ? 'now' : ''} style={{ '--i': i } as React.CSSProperties}>{code[i] && <b>{code[i]}</b>}</span>)}
    </div>
  </div>
);
