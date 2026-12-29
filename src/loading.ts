/** The loading screen drawn in index.html: the whole window when the portal opens or someone signs in or out, the space under the menu when the page changes. */
const box = document.getElementById('loading');
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const SEEN = 'zymo_opened';
let returning = false;
try { returning = !!sessionStorage.getItem(SEEN); sessionStorage.setItem(SEEN, '1'); } catch { /* every opening counts as the first */ }

// The shortest time each kind stays, so it reads as one movement and never as a flicker.
const LEAST = { first: 1150, full: 520, page: 280 };
let least = returning ? LEAST.full : LEAST.first;
let since = 0; // the first loading screen has been up since the page began
let holds = 0;
let timer = 0;
let exit: Animation[] = [];

const away = () => {
  if (!box) return;
  box.hidden = true;
  box.classList.remove('open');
  exit = [];
};

const open = () => {
  if (!box || box.hidden || holds) return;
  box.classList.add('open');
  const lens = !calm() && 'registerProperty' in CSS;
  const last = lens
    ? box.animate([{ '--hole': '0px' }, { '--hole': `${Math.hypot(box.clientWidth, box.clientHeight) / 2 + 2}px` }] as unknown as Keyframe[], { duration: box.classList.contains('page') ? 400 : 640, easing: 'cubic-bezier(.65, 0, .25, 1)', fill: 'forwards' })
    : box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' });
  exit = [last];
  if (lens) for (const el of box.children) exit.push(el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.35)' }], { duration: 260, easing: 'ease-in', fill: 'forwards' }));
  last.onfinish = () => { away(); [last, ...box.getAnimations({ subtree: true })].forEach((a) => a.playState === 'finished' && a.cancel()); };
};

const settle = () => {
  clearTimeout(timer);
  if (!holds) timer = window.setTimeout(open, Math.max(0, least - (performance.now() - since)));
};

/** Keeps the loading screen up until the returned function is called. Use it around anything the page has to wait for. */
export const holdLoading = () => {
  holds += 1;
  let held = true;
  return () => {
    if (!held) return;
    held = false;
    holds -= 1;
    settle();
  };
};

let skip = false;
/** The next page change moves by itself, so it needs no loading screen. */
export const skipLoading = () => { skip = true; setTimeout(() => { skip = false; }, 600); };

/** Covers a page change. `whole` also covers the menu. */
export const showLoading = (whole: boolean) => {
  if (!box || skip) { skip = false; return; }
  clearTimeout(timer);
  exit.forEach((a) => { a.onfinish = null; a.cancel(); });
  box.hidden = false;
  box.classList.remove('open');
  box.classList.toggle('page', !whole);
  box.style.setProperty('--top', `${document.querySelector('header.masthead')?.getBoundingClientRect().bottom ?? 0}px`);
  least = whole ? LEAST.full : LEAST.page;
  since = performance.now();
  settle();
};

/** The app has drawn its first page: open as soon as its fonts are in, or after a second and a half without them. */
export const appReady = () => { void Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]).then(settle); };
