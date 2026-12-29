import { AnimatePresence, useMotionValue, useSpring, useTransform, useVelocity } from 'motion/react';
import * as m from 'motion/react-m';
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useApp } from '../store/AppContext';
import { HandshakeO } from './Logo';
import { Icon } from './ui';

const WHEEL = 56;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Before this, nothing puts the message away by itself: it may not have been read yet. */
const readingTime = (text: string) => Math.max(2600, text.length * 60);
/** How long a step can be taken back. The ring drains over exactly this time. */
export const UNDO_TIME = 7000;
const ACTIONS = ['pointerdown', 'pointermove', 'wheel', 'keydown', 'hashchange'] as const;

/** One message. The handshake O pops up on the right and rolls left like a wheel, laying the words behind it. It rolls back over them and closes once the person moves on, or when the time to undo is over. */
const Message: React.FC<{ text: string; bad: boolean; undo?: () => void; held: boolean; onGone: () => void }> = ({ text, bad, undo, held, onGone }) => {
  const box = useRef<HTMLDivElement>(null);
  const wheel = useRef<HTMLSpanElement>(null);
  const spin = useRef<HTMLSpanElement>(null);
  const hand = useRef<SVGSVGElement>(null);
  const ring = useRef<HTMLSpanElement>(null);
  const arc = useRef<HTMLSpanElement>(null);
  const gone = useRef(onGone);
  const leaving = useRef(false);
  const count = useRef<SVGCircleElement>(null);
  const seconds = useRef<HTMLSpanElement>(null);
  const drain = useRef<Animation | null>(null);
  const over = useRef(false);
  const canUndo = !!undo;
  useLayoutEffect(() => { gone.current = onGone; });

  /** The two ends of the roll: a coin on the right, and the whole message. */
  const path = useCallback(() => {
    const { offsetWidth: w, offsetHeight: h } = box.current!;
    const far = w - WHEEL;
    const lid = (h - WHEEL) / 2;
    return {
      coin: { clipPath: `inset(${lid}px 0px ${lid}px ${far}px round 28px)` },
      whole: { clipPath: 'inset(0px 0px 0px 0px round 28px)' },
      far: { transform: `translateX(${far}px)` },
      turns: Math.max(1, Math.round(far / (Math.PI * WHEEL))) * 360, // whole turns, so the O always lands upright
    };
  }, []);

  const leave = useCallback(() => {
    if (leaving.current || !box.current) return;
    leaving.current = true;
    drain.current?.pause();
    if (calm()) {
      box.current.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: 'forwards' }).onfinish = () => gone.current();
      return;
    }
    const p = path();
    const roll = { duration: 400, easing: 'cubic-bezier(.6, 0, .3, 1)', fill: 'forwards' } as const;
    ring.current!.animate([{ opacity: 0.55 }, { opacity: 0 }], { duration: 160, fill: 'forwards' });
    arc.current!.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, fill: 'forwards' });
    box.current.animate([p.whole, p.coin], roll);
    spin.current!.animate([{ transform: 'none' }, { transform: `rotate(${p.turns}deg)` }], roll);
    wheel.current!.animate([{ transform: 'none' }, p.far], roll).onfinish = () => {
      const el = box.current;
      if (!el) return;
      el.style.transformOrigin = `calc(100% - ${WHEEL / 2}px) 50%`;
      el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)', offset: 0.35 }, { transform: 'scale(0)' }], { duration: 240, easing: 'ease-in', fill: 'forwards' }).onfinish = () => gone.current();
    };
  }, [path]);

  /** The time to undo stands still while the message is pointed at, reached with Tab, or covered by a newer one. */
  const hold = useCallback(() => {
    if (leaving.current || !drain.current || drain.current.playState === 'finished') return;
    if (over.current || held) drain.current.pause();
    else drain.current.play();
  }, [held]);
  useEffect(hold, [hold]);

  // A plain message has no clock. It waits for the person, and goes when they carry on: a press, a scroll, a new page, or the mouse on its way somewhere.
  useEffect(() => {
    if (canUndo) return;
    let way = 0;
    const act = (e: Event) => {
      if (e instanceof KeyboardEvent && ['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key)) return;
      if (e.target instanceof Element && e.target.closest('.toasts')) return;
      if (e.type === 'pointermove') {
        const { movementX: x, movementY: y } = e as PointerEvent;
        way += Math.hypot(x, y);
        if (way < 140) return;
      }
      leave();
    };
    const t = setTimeout(() => ACTIONS.forEach((n) => window.addEventListener(n, act, true)), readingTime(text) + (calm() ? 0 : 700));
    return () => { clearTimeout(t); ACTIONS.forEach((n) => window.removeEventListener(n, act, true)); };
  }, [canUndo, text, leave]);

  useEffect(() => {
    const el = count.current;
    if (!canUndo || !el) return;
    const a = el.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: 1 }], { delay: calm() ? 0 : 640, duration: UNDO_TIME, fill: 'both' });
    drain.current = a;
    a.onfinish = leave;
    const tell = () => {
      const past = Math.max(0, Number(a.currentTime ?? 0) - Number(a.effect?.getTiming().delay ?? 0));
      const left = String(Math.max(1, Math.ceil((UNDO_TIME - past) / 1000)));
      if (seconds.current && seconds.current.textContent !== left) seconds.current.textContent = left;
    };
    tell();
    const id = setInterval(tell, 200);
    return () => { clearInterval(id); a.onfinish = null; a.cancel(); };
  }, [canUndo, leave]);

  const takeBack = () => { if (leaving.current) return; undo?.(); leave(); };

  useLayoutEffect(() => {
    const el = box.current!;
    const runs: Animation[] = [];
    const run = (target: Element | null, frames: Keyframe[], options: KeyframeAnimationOptions) => { if (target) runs.push(target.animate(frames, { fill: 'backwards', ...options })); };
    if (calm()) run(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 150 });
    else {
      const p = path();
      const pop = 220;
      const roll = { delay: 170, duration: 560, easing: 'cubic-bezier(.45, 0, .12, 1)' };
      const landed = roll.delay + roll.duration - 90;
      run(el, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.1)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: pop, easing: 'ease-out' });
      el.style.transformOrigin = `calc(100% - ${WHEEL / 2}px) 50%`;
      run(el, [p.coin, p.whole], roll);
      run(wheel.current, [p.far, { transform: 'none' }], roll);
      run(spin.current, [{ transform: `rotate(${p.turns}deg)` }, { transform: 'none' }], roll);
      run(arc.current, [{ opacity: 1 }, { opacity: 0 }], { delay: landed, duration: 200 });
      run(ring.current, [{ opacity: 0 }, { opacity: canUndo ? 0.22 : 0.55 }], { delay: landed, duration: 260 });
      const apart = { transform: 'translateX(6px)', opacity: 0.5 };
      if (bad) {
        hand.current!.style.transform = 'translateX(6px)';
        // No deal: the hand reaches out twice and pulls back.
        run(hand.current, [apart, { transform: 'none', opacity: 1, offset: 0.25 }, { transform: 'translateX(8px)', opacity: 1, offset: 0.5 }, { transform: 'translateX(2px)', opacity: 1, offset: 0.7 }, { transform: 'translateX(6px)', opacity: 1 }], { delay: landed, duration: 620, easing: 'ease-in-out' });
        run(el, [0, -6, 6, -4, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })), { delay: landed + 40, duration: 380, fill: 'none' });
      } else {
        run(hand.current, [apart, { transform: 'none', opacity: 1 }], { delay: landed, duration: 260, easing: 'cubic-bezier(.22, 1, .36, 1)' });
        run(spin.current, [0, -13, 10, -8, 5, 0].map((r) => ({ transform: `rotate(${r}deg)` })), { delay: landed + 190, duration: 620, easing: 'ease-in-out', fill: 'none' });
      }
    }
    return () => runs.forEach((a) => a.cancel());
  }, [text, bad, path, canUndo]);

  return (
    <div className="toast-lift">
      <div ref={box} className={`toast ${bad ? 'bad' : ''}`} onClick={undo ? undefined : leave} onPointerEnter={() => { over.current = true; hold(); }} onPointerLeave={() => { over.current = false; hold(); }} onFocus={() => { over.current = true; hold(); }} onBlur={() => { over.current = false; hold(); }}>
        <span className="min-w-0 flex-1">{text}</span>
        {undo && <button type="button" className="toast-undo" data-undo="" title="Undo (Ctrl+Z)" onClick={takeBack}>Undo <span ref={seconds} aria-hidden="true" /></button>}
        <button type="button" className="toast-close" aria-label="Close message" onClick={leave}><Icon name="x-lg" className="text-xs" /></button>
        <span ref={wheel} className="toast-wheel" aria-hidden="true">
          <span>
            <span ref={ring} className="toast-ring" style={undo && { opacity: 0.22 }} />
            {undo && <svg className="toast-count" viewBox="0 0 48 48"><circle ref={count} cx="24" cy="24" r="22.75" pathLength="1" /></svg>}
            <span ref={spin} className="absolute inset-0"><span ref={arc} className="toast-arc" style={{ opacity: 0 }} /><HandshakeO hand={hand} /></span>
          </span>
        </span>
      </div>
    </div>
  );
};

interface Place { depth: number; y: number; open: boolean; front: { w: number; h: number } | undefined }
/** One message in the pile. It can be thrown off to either side, and leans with the speed of the throw. */
const Thrown: React.FC<{ id: string; place: Place; onSize: (id: string, w: number, h: number) => void; onGone: () => void; children: React.ReactNode }> = ({ id, place, onSize, onGone, children }) => {
  const x = useMotionValue(0);
  const tilt = useSpring(useTransform(useVelocity(x), [-1600, 0, 1600], [-9, 0, 9]), { stiffness: 320, damping: 20 });
  const fade = useTransform(x, [-260, -60, 0, 60, 260], [0.2, 1, 1, 1, 0.2]);
  const box = useRef<HTMLDivElement>(null);
  const under = !place.open && place.depth > 0;
  useLayoutEffect(() => { if (!under) onSize(id, box.current!.offsetWidth, box.current!.offsetHeight); }, [id, under, onSize]);
  const [side, setSide] = useState(1);
  return (
    <m.div
      ref={box}
      className="toast-slot"
      data-under={under || undefined}
      inert={under}
      style={{ x, rotate: tilt, opacity: fade, zIndex: 9 - place.depth, ...(under && place.front ? { width: place.front.w, height: place.front.h } : {}) }}
      initial={false}
      animate={{ y: place.y, scale: under ? 1 - place.depth * 0.06 : 1 }}
      exit={{ x: side * 380, opacity: 0, transition: { duration: 0.16, ease: 'easeOut' } }}
      transition={{ type: 'spring', stiffness: 460, damping: 36 }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.9}
      dragMomentum={false}
      onDragEnd={(_, d) => { if (Math.abs(d.offset.x) > 90 || Math.abs(d.velocity.x) > 500) { setSide(Math.sign(d.offset.x || d.velocity.x)); setTimeout(onGone); } }}
    >
      {children}
    </m.div>
  );
};

/** Messages lie in a pile with the newest on top. Pointing at the pile, or tabbing into it, spreads it out. */
export const Toasts: React.FC = () => {
  const { toasts, closeToast } = useApp();
  const [open, setOpen] = useState(false);
  const [sizes, setSizes] = useState<Record<string, { w: number; h: number }>>({});
  const onSize = useCallback((id: string, w: number, h: number) => setSizes((s) => (s[id]?.w === w && s[id].h === h ? s : { ...s, [id]: { w, h } })), []);
  const pile = [...toasts].reverse();
  const spread = open && pile.length > 1;
  const height = (id: string) => (sizes[id]?.h ?? 56) + 8;
  const front = pile[0] && sizes[pile[0].id];
  // Ctrl+Z takes back the newest step that still can be, except while typing.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.key.toLowerCase() !== 'z' || (e.target as Element).closest?.('input, textarea, select')) return;
      const b = [...document.querySelectorAll<HTMLElement>('[data-undo]')].at(-1);
      if (b) { e.preventDefault(); b.click(); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  return (
    <div className="toasts" role="status" style={{ height: spread ? pile.reduce((t, p) => t + height(p.id), 0) : undefined }} onPointerEnter={() => setOpen(true)} onPointerLeave={() => setOpen(false)} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}>
      <AnimatePresence>
        {toasts.map((t) => {
          const depth = pile.indexOf(t);
          const y = spread ? pile.slice(0, depth).reduce((sum, p) => sum + height(p.id), 0) : depth * 11;
          return (
            <Thrown key={t.id} id={t.id} place={{ depth, y, open: spread, front }} onSize={onSize} onGone={() => closeToast(t.id)}>
              <Message text={/\. /.test(t.text) ? t.text : t.text.replace(/\.$/, '')} bad={t.kind === 'error'} undo={t.undo} held={depth > 0 && !spread} onGone={() => closeToast(t.id)} />
            </Thrown>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
