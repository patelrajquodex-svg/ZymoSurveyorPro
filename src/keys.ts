import { useEffect, useRef } from 'react';
import { tinykeys } from 'tinykeys';

export interface Shortcut {
  /** tinykeys syntax, for example "a", "g b" or "$mod+k". */
  keys: string;
  label: string;
  /** Leave out when the action is not possible right now; the shortcut then does nothing and is not listed. */
  run?: () => void;
  /** Leave the action out of the Ctrl+K menu, where a mistyped search could trigger it. */
  keyOnly?: boolean;
}

const KEY = 'zymo_keys';
/** Time allowed between G and the next key. */
export const GO_WAIT = 1500;
const MAC = /Mac|iPhone|iPad/.test(navigator.platform);
const SHOW: Record<string, string> = { $mod: MAC ? '⌘' : 'Ctrl', ArrowLeft: '←', ArrowRight: '→', Enter: 'Enter', Escape: 'Esc', '[Shift]': '' };
/** "g b" becomes [["G"], ["B"]] and "$mod+k" becomes [["Ctrl", "K"]]. */
export const caps = (keys: string) => keys.split(' ').map((press) => press.split('+').map((k) => SHOW[k] ?? k.toUpperCase()).filter(Boolean));

let enabled = true;
try { enabled = localStorage.getItem(KEY) !== 'off'; } catch { /* shortcuts stay on for this visit */ }
export const keysOn = () => enabled;
export const setKeysOn = (on: boolean) => {
  enabled = on;
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* applies to this visit only */ }
};

// The key after G belongs to the page jump. "G then A" opens Admins, so it must never also approve a survey.
let goUntil = 0;
const afterGo = new WeakSet<Event>();
window.addEventListener('keydown', (e) => {
  if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
  if (Date.now() < goUntil) { afterGo.add(e); goUntil = 0; } else if (e.key.toLowerCase() === 'g' && !quiet(e)) goUntil = Date.now() + GO_WAIT + 100;
}, true);

const REPEATS = ['j', 'k', 'ArrowLeft', 'ArrowRight'];
function quiet(e: KeyboardEvent) {
  const t = e.target as HTMLElement;
  return !enabled || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || (e.repeat && !REPEATS.includes(e.key))
    || !!t.closest?.('input:not([type=checkbox]):not([type=radio]), textarea, select, [contenteditable]') || !!document.querySelector('[role=dialog]');
}

const active = new Set<{ current: Shortcut[] }>();
export const activeShortcuts = () => [...active].flatMap((list) => list.current).filter((s) => s.run);

/** Turns the shortcuts on while the component is on screen. */
export function useKeys(list: Shortcut[]) {
  const latest = useRef(list);
  useEffect(() => { latest.current = list; });
  const signature = list.map((s) => s.keys).join('|');
  useEffect(() => {
    active.add(latest);
    // tinykeys matches single presses only. Its own sequences stay half-matched after one of them fires, which loses the next G.
    const map: Record<string, (e: KeyboardEvent) => void> = {};
    for (const keys of signature.split('|').filter(Boolean)) {
      map[keys.split(' ').at(-1) ?? keys] = (e) => {
        const wanted = afterGo.has(e) ? `g ${e.key.toLowerCase()}` : keys.includes(' ') ? keys.split(' ').at(-1) : keys;
        const run = latest.current.find((s) => s.keys === wanted)?.run;
        if (run) { e.preventDefault(); run(); }
      };
    }
    const off = tinykeys(window, map, { ignore: quiet });
    return () => { off(); active.delete(latest); };
  }, [signature]);
}
