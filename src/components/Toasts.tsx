import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import React, { useCallback, useLayoutEffect, useRef } from 'react';
import { useApp } from '../store/AppContext';
import { HandshakeO } from './Logo';
import { Icon } from './ui';

const WHEEL = 56;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Long enough to read, and never shorter than before. */
const readingTime = (text: string) => Math.max(3500, 1800 + text.length * 60);

/** One message. The handshake O pops up on the right and rolls left like a wheel, laying the words behind it. Later it rolls back over them and closes. */
const Message: React.FC<{ text: string; bad: boolean; onGone: () => void }> = ({ text, bad, onGone }) => {
  const box = useRef<HTMLDivElement>(null);
  const wheel = useRef<HTMLSpanElement>(null);
  const spin = useRef<HTMLSpanElement>(null);
  const hand = useRef<SVGSVGElement>(null);
  const ring = useRef<HTMLSpanElement>(null);
  const arc = useRef<HTMLSpanElement>(null);
  const gone = useRef(onGone);
  const leaving = useRef(false);
  const clock = useRef({ left: 0, from: 0, id: 0 });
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
    clearTimeout(clock.current.id);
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

  const go = useCallback(() => {
    const c = clock.current;
    clearTimeout(c.id);
    c.from = performance.now();
    c.id = window.setTimeout(leave, c.left);
  }, [leave]);
  /** Pointing at a message, or reaching it with Tab, keeps it open. */
  const wait = () => {
    const c = clock.current;
    clearTimeout(c.id);
    c.left = Math.max(1200, c.left - (performance.now() - c.from));
  };

  useLayoutEffect(() => {
    const c = clock.current;
    c.left = readingTime(text);
    const el = box.current!;
    const runs: Animation[] = [];
    const run = (target: Element | null, frames: Keyframe[], options: KeyframeAnimationOptions) => { if (target) runs.push(target.animate(frames, { fill: 'backwards', ...options })); };
    if (calm()) run(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 150 });
    else {
      const p = path();
      const pop = 220;
      const roll = { delay: 170, duration: 560, easing: 'cubic-bezier(.45, 0, .12, 1)' };
      const landed = roll.delay + roll.duration - 90;
      c.left += landed;
      run(el, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.1)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: pop, easing: 'ease-out' });
      el.style.transformOrigin = `calc(100% - ${WHEEL / 2}px) 50%`;
      run(el, [p.coin, p.whole], roll);
      run(wheel.current, [p.far, { transform: 'none' }], roll);
      run(spin.current, [{ transform: `rotate(${p.turns}deg)` }, { transform: 'none' }], roll);
      run(arc.current, [{ opacity: 1 }, { opacity: 0 }], { delay: landed, duration: 200 });
      run(ring.current, [{ opacity: 0 }, { opacity: 0.55 }], { delay: landed, duration: 260 });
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
    go();
    return () => { clearTimeout(c.id); runs.forEach((a) => a.cancel()); };
  }, [text, bad, path, go]);

  return (
    <div className="toast-lift">
      <div ref={box} className={`toast ${bad ? 'bad' : ''}`} onPointerEnter={wait} onPointerLeave={go} onFocus={wait} onBlur={go}>
        <span className="min-w-0 flex-1">{text}</span>
        <button type="button" className="toast-close" aria-label="Close message" onClick={leave}><Icon name="x-lg" className="text-xs" /></button>
        <span ref={wheel} className="toast-wheel" aria-hidden="true">
          <span>
            <span ref={ring} className="toast-ring" />
            <span ref={spin} className="absolute inset-0"><span ref={arc} className="toast-arc" style={{ opacity: 0 }} /><HandshakeO hand={hand} /></span>
          </span>
        </span>
      </div>
    </div>
  );
};

export const Toasts: React.FC = () => {
  const { toasts, closeToast } = useApp();
  return (
    <div className="pointer-events-none fixed right-4 top-1 z-[60] flex w-[min(25rem,calc(100vw-2rem))] flex-col items-end gap-2" role="status">
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <m.div key={t.id} layout="position" className="pointer-events-auto max-w-full" exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={{ type: 'spring', stiffness: 460, damping: 36 }}>
            <Message text={/\. /.test(t.text) ? t.text : t.text.replace(/\.$/, '')} bad={t.kind === 'error'} onGone={() => closeToast(t.id)} />
          </m.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
