import './shared/styles.css';
import { SYMBOLS } from './shared/art';
import { setApp, type App, type Route, type Screen } from './shared/app';
import { setSound, unlockAudio } from './shared/audio';
import { el } from './shared/dom';
import { loadSave, save, state } from './shared/save';
import { initSpeech, setVoice } from './shared/speech';
import { playTenCrossing } from './shared/tenCross';
import { dayKey } from './logic/stats';
import { BoardScreen } from './scenes/board';
import { BuildScreen } from './scenes/build';
import { GrownUpsScreen } from './scenes/grownups';
import { GarageScreen, HomeScreen, LevelsScreen } from './scenes/menus';

const host = document.getElementById('app')!;
// The shared art, once for the whole page.
const defs = document.createElement('div');
defs.innerHTML = `<svg aria-hidden="true" width="0" height="0" style="position:absolute"><defs>${SYMBOLS}</defs></svg>`;
document.body.prepend(defs.firstElementChild!);

loadSave();
setSound(state().settings.sound);
setVoice(state().settings.sound);
initSpeech();

let screen: Screen | null = null;
let route: Route = { name: 'home' };

function build(r: Route): Screen {
  switch (r.name) {
    case 'home': return new HomeScreen();
    case 'levels': return new LevelsScreen(r.game);
    case 'garage': return new GarageScreen();
    case 'play': return new BoardScreen(r.game, r.level);
    case 'giant': return new BoardScreen(r.game, 0, true);
    case 'car': return new BuildScreen(r.level);
    case 'grownups': return new GrownUpsScreen();
  }
}

const touch = (() => { try { return window.matchMedia('(pointer: coarse)').matches; } catch { return true; } })();

const appApi: App = {
  root: host,
  W: host.clientWidth,
  H: host.clientHeight,
  touch,
  go(r: Route) {
    const fromGame = route.name === 'play' || route.name === 'car' || route.name === 'giant';
    const toMenu = r.name === 'home' || r.name === 'levels' || r.name === 'garage';
    if (fromGame && toMenu) { state().lookTick++; save(); }
    screen?.destroy();
    screen?.el.remove();
    route = r;
    screen = build(r);
    host.append(screen.el);
    screen.layout(appApi.W, appApi.H);
    try { speechSynthesis.cancel(); } catch { /* ignore */ }
  },
};
setApp(appApi);

function measure(): void {
  const W = host.clientWidth, H = host.clientHeight;
  if (!W || !H || (W === appApi.W && H === appApi.H && screen)) return;
  appApi.W = W; appApi.H = H;
  screen?.layout(W, H);
}
new ResizeObserver(measure).observe(host);
window.addEventListener('resize', measure);

// iPhone and iPad allow sound only after a tap: start audio from the first one.
const unlock = () => unlockAudio();
['pointerdown', 'touchend', 'click'].forEach((ev) => window.addEventListener(ev, unlock, { capture: true, passive: true }));

// Stop page scrolling, pinch zoom and long-press menus during play.
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('touchmove', (e) => {
  if (e.touches.length > 1) { e.preventDefault(); return; }
  const t = e.target as HTMLElement | null;
  if (!t?.closest('[style*="overflow-y:auto"], [style*="overflow-y: auto"]')) e.preventDefault();
}, { passive: false });

// Time played counts only while the game is on screen and he touched it in the last 60 seconds.
let lastTouch = 0;
window.addEventListener('pointerdown', () => { lastTouch = Date.now(); }, { capture: true, passive: true });
setInterval(() => {
  if (document.visibilityState !== 'visible' || Date.now() - lastTouch > 60000) return;
  if (route.name === 'grownups') return;
  const k = dayKey(Date.now()), sv = state();
  sv.play[k] = (sv.play[k] ?? 0) + 5;
  save();
}, 5000);

// A test screen for the ten-crossing animation: add ?tc=59 (or ?tc=60-59, ?tc=99) to the address.
const tc = new URLSearchParams(location.search).get('tc');
if (tc) {
  const [a, b] = tc.split('-').map(Number);
  const from = a, to = b || a + 1;
  const page = el('div', { class: 'ng', style: 'background:#E3F4FD;display:grid;place-items:center' }, el('button', { type: 'button', style: 'font-size:28px;padding:20px 30px;border:0;border-radius:20px;background:#fff' }, `${from} → ${to}`));
  host.append(page);
  const run = () => playTenCrossing(page, from, to, { W: host.clientWidth, H: host.clientHeight }, () => {});
  page.querySelector('button')!.addEventListener('click', run);
  run();
} else {
  appApi.go({ name: 'home' });
}

// Installable and offline: the service worker keeps the game for next time.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => { navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(() => {}); });
}
