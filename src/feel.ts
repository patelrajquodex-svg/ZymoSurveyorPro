import { play, set } from '@foleyjs/core';

// Sounds are synthesized in the browser by Foley (MIT). Only events that change a record make one; hovering and typing stay silent.
const KEY = 'zymo_sound';
const CUES = {
  approve: () => play('thock', { pitch: 3 }),
  reject: () => play('thock', { pitch: -5 }),
  complete: () => play('complete'),
  paid: () => play('success'),
  saved: () => play('latch', { volume: 0.7 }),
  unlocked: () => play('ready'),
  problem: () => play('denied', { volume: 0.6 }),
  flip: () => play('switch', { volume: 0.7 }),
  tab: () => play('tick', { volume: 0.35 }),
};
let muted = false;
try { muted = localStorage.getItem(KEY) === 'off'; } catch { /* sounds stay on for this visit */ }
set({ volume: 0.45, theme: 'soft', muted });

/** Sent when work goes through, so the logo can shake hands on it. It is silent, and also runs with sounds off. */
export const ON_DEAL = 'zymo-deal';
const DEALS: (keyof typeof CUES)[] = ['approve', 'complete', 'paid', 'unlocked'];

export const cue = (name: keyof typeof CUES) => {
  if (DEALS.includes(name)) window.dispatchEvent(new Event(ON_DEAL));
  if (muted) return;
  try { CUES[name](); } catch { /* a browser without audio still works */ }
};
export const isMuted = () => muted;
export const setMuted = (next: boolean) => {
  muted = next;
  set({ muted: next });
  try { localStorage.setItem(KEY, next ? 'off' : 'on'); } catch { /* applies to this visit only */ }
};

/** Every refresh button turns its own icon once, so the press is always answered. */
export const spinOnRefresh = (e: MouseEvent) => {
  const icon = (e.target as Element).closest?.('button')?.querySelector('.bi-arrow-repeat, .bi-arrow-clockwise');
  if (icon && !matchMedia('(prefers-reduced-motion: reduce)').matches) icon.animate([{ rotate: '0deg' }, { rotate: '360deg' }], { duration: 700, easing: 'cubic-bezier(.22, 1, .36, 1)' });
};
