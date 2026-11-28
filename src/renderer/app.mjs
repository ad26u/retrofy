window.addEventListener('error', e => console.error('[err]', e.message, e.filename, e.lineno));
window.addEventListener('unhandledrejection', e => console.error('[reject]', e.reason && (e.reason.stack || e.reason.message || e.reason)));
import { $, showScreen, bubbles, isErr, aeroMessage } from './ui.mjs';
import { createSplash } from './splash.mjs';
import { startLibrary, setHooks, stackApi, selectedTrack, state as libState } from './library.mjs';
import { refreshLibraryBackground, refreshLibraryBackgroundSoon, wireBackgroundButton } from './bgController.mjs';
import { activate, playDirect } from './playFlow.mjs';
import { createShelf } from './shelf.mjs';
import { createListenLog } from './history.mjs';
import { createStats } from './stats.mjs';
import { initPlayer, startedPlaying, stopPolling, updatePlayButton } from './player.mjs';
import { deck } from './deckController.mjs';
import { nextStyle, STYLE_NAMES, wireDrop, devicesFor } from './deck.mjs';
import { nextTheme, THEMES, THEME_NAMES } from './theme.mjs';
import { sfx, playSound } from './sounds.mjs';
import { startAmbient } from './ambient.mjs';

const aero = window.aero;
bubbles($('bubbles'));
startAmbient();

function readBlur() { try { return localStorage.getItem('aero.blur') !== 'off'; } catch { return true; } }
function applyBlur(on) {
  document.body.classList.toggle('no-blur', !on);
  $('blur-btn').textContent = on ? 'Blur: On' : 'Blur: Off';
  try { localStorage.setItem('aero.blur', on ? 'on' : 'off'); } catch {}
}
applyBlur(readBlur());

function readDark() {
  try { const v = localStorage.getItem('aero.dark'); if (v === 'on' || v === 'off') return v === 'on'; } catch {}
  try { return !!window.matchMedia?.('(prefers-color-scheme: dark)').matches; } catch { return false; }
}
function applyDark(on, { save = true } = {}) {
  document.body.classList.toggle('dark', on);
  $('dark-btn').setAttribute('aria-pressed', String(on));
  $('dark-btn').textContent = on ? '☾ Dark' : '☀ Light';
  if (save) try { localStorage.setItem('aero.dark', on ? 'on' : 'off'); } catch {}
}
applyDark(readDark(), { save: false });
$('dark-btn').onclick = () => {
  const next = !document.body.classList.contains('dark');
  if (document.startViewTransition) document.startViewTransition(() => applyDark(next)); // soft cross-fade
  else applyDark(next);
  playSound('button');
};
$('blur-btn').onclick = () => applyBlur(document.body.classList.contains('no-blur'));

const savedDeck = () => { try { return localStorage.getItem('aero.deck'); } catch { return null; } };
function applyDeckStyle(name) {
  deck.setStyle(name);
  $('deck-btn').textContent = `Player: ${STYLE_NAMES[deck.style]}`;
  try { localStorage.setItem('aero.deck', deck.style); } catch {}
}
function applyThemeDevice(theme) {
  const devices = devicesFor(theme);
  if (devices.length === 1) {
    deck.setStyle(devices[0]);
    $('deck-btn').hidden = true;
  } else {
    $('deck-btn').hidden = false;
    const s = savedDeck();
    applyDeckStyle(devices.includes(s) ? s : devices[0]);
  }
}
$('deck-btn').onclick = () => applyDeckStyle(nextStyle(deck.style));

function applyTheme(name) {
  const t = THEMES.includes(name) ? name : THEMES[0];
  document.body.dataset.theme = t;
  $('theme-btn').textContent = `Theme: ${THEME_NAMES[t]}`;
  applyThemeDevice(t);
  stackApi()?.relayout();
  try { localStorage.setItem('aero.theme', t); } catch {}
}
applyTheme((() => { try { return localStorage.getItem('aero.theme'); } catch { return null; } })());
$('theme-btn').onclick = () => { applyTheme(nextTheme(document.body.dataset.theme)); playSound('button'); };

function applySound(on) {
  sfx.enabled = on;
  $('sound-btn').textContent = on ? 'Sound: On' : 'Sound: Off';
  try { localStorage.setItem('aero.sound', on ? 'on' : 'off'); } catch {}
}
applySound((() => { try { return localStorage.getItem('aero.sound') !== 'off'; } catch { return true; } })());
function applyLyrics(on) {
  $('lyrics').hidden = !on;
  $('lyrics-btn').textContent = on ? 'Lyrics: On' : 'Lyrics: Off';
  try { localStorage.setItem('aero.lyrics', on ? 'on' : 'off'); } catch {}
}
applyLyrics((() => { try { return localStorage.getItem('aero.lyrics') !== 'off'; } catch { return true; } })());
$('lyrics-btn').onclick = () => applyLyrics($('lyrics').hidden);
$('sound-btn').onclick = () => { const on = !sfx.enabled; applySound(on); if (on) playSound('button'); };
$('theme-btn').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('theme-btn').click(); } };
let authLost = () => {};
let onPlaying = () => {};
onPlaying = (s, t) => startedPlaying(s, t);
setHooks({
  onSelection: () => { refreshLibraryBackgroundSoon(); updatePlayButton(); shelf?.refresh(); },
  onUserSelect: () => playSound('select'),
  onActivate: i => activate(i, { onPlaying: (s, t) => onPlaying(s, t), onAuthLost: () => authLost() }),
});
wireDrop($('deck'), deck, i => {
  stackApi().select(i);
  activate(i, { onPlaying: (s, t) => onPlaying(s, t), onAuthLost: () => authLost(), fromDrop: true });
});
wireBackgroundButton();

let shelf = null;

function setFocus(on) {
  document.body.classList.toggle('focus', on);
  $('focus-btn').setAttribute('aria-pressed', String(on));
  try {
    if (on && !document.fullscreenElement) document.documentElement.requestFullscreen?.()?.catch?.(() => {});
    if (!on && document.fullscreenElement) document.exitFullscreen?.()?.catch?.(() => {});
  } catch {}
}
$('focus-btn').onclick = () => setFocus(!document.body.classList.contains('focus'));
$('deck').addEventListener('click', () => setFocus(!document.body.classList.contains('focus')));
$('deck').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setFocus(!document.body.classList.contains('focus')); } });
const listenLog = createListenLog({
  load: () => { try { return JSON.parse(localStorage.getItem('aero.history')); } catch { return null; } },
  save: d => { try { localStorage.setItem('aero.history', JSON.stringify(d)); } catch {} },
});
window.addEventListener('beforeunload', () => listenLog.flush());
const stats = createStats({
  getData: () => listenLog.data(),
  getSpotifyTop: range => window.aero.stats?.spotifyTop(range),
  grantPermission: () => window.aero.auth.login(),
  onPlay: (src, t) => playDirect(src, t, { onPlaying: (s, tr) => onPlaying(s, tr), onAuthLost: () => authLost() }),
});
$('stats-btn').onclick = () => { stats.toggle(); playSound('button'); };
$('mini-btn').onclick = () => { playSound('button'); window.aero.win?.mini(); };

// Keyboard shortcuts visibly press their on-screen button.
function press(id) {
  const b = $(id);
  b.classList.add('press');
  clearTimeout(b._pressT);
  b._pressT = setTimeout(() => b.classList.remove('press'), 140);
  b.click();
}
const typing = el => el && (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && stats.isOpen) { stats.close(); return; }
  if (e.key === 'Escape' && document.body.classList.contains('focus')) { setFocus(false); return; }
  if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target) || !$('library').classList.contains('on')) return;
  if (!$('overlay').hidden) return;
  if (stats.isOpen && e.key !== 's' && e.key !== 'S') return;
  const onButton = e.target && e.target.getAttribute && e.target.getAttribute('role') === 'button';
  const st = stackApi();
  switch (e.key) {
    case 'f': case 'F': setFocus(!document.body.classList.contains('focus')); break;
    case ' ': if (onButton) return; e.preventDefault(); press('play-btn'); break;
    case 'ArrowRight': e.preventDefault(); press('p-next'); break;
    case 'ArrowLeft': e.preventDefault(); press('p-prev'); break;
    case 'ArrowDown': case 'ArrowUp': {
      if (!st) return;
      e.preventDefault();
      const before = st.selected;
      st.select(before + (e.key === 'ArrowDown' ? 1 : -1));
      if (st.selected !== before) playSound('select');
      break;
    }
    case 'Enter': if (onButton || !st) return; e.preventDefault(); activate(st.selected, { onPlaying: (s, t) => onPlaying(s, t), onAuthLost: () => authLost() }); break;
    case 't': case 'T': $('theme-btn').click(); break;
    case 'd': case 'D': $('dark-btn').click(); break;
    case 's': case 'S': stats.toggle(); break;
    case 'm': case 'M': $('mini-btn').click(); break;
    case '?': showShortcuts(); break;
    default: return;
  }
});

$('keys-btn').onclick = () => showShortcuts();

function showShortcuts() {
  aeroMessage({
    title: 'Keyboard shortcuts',
    body: 'Space: play or pause · ← →: previous or next song · ↑ ↓: flip through songs · Enter: play the selected song · T: change theme · D: dark mode · S: what you listened to · M: mini player · F: focus mode · Esc: leave focus mode',
    actionLabel: 'Got it',
  });
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('focus')) setFocus(false); });

const bar = document.querySelector('#library .taskbar');
const showBar = () => document.body.classList.add('bar-peek');
const hideBar = () => { if (!bar.contains(document.activeElement) && !bar.matches(':hover')) document.body.classList.remove('bar-peek'); };
$('bar-zone').addEventListener('mouseenter', showBar);
bar.addEventListener('mouseenter', showBar);
bar.addEventListener('mouseleave', () => { if (!bar.contains(document.activeElement)) document.body.classList.remove('bar-peek'); });
bar.addEventListener('focusout', () => setTimeout(hideBar, 0));
function peekBar() { showBar(); setTimeout(hideBar, 2000); }

async function connectFlow() {
  showScreen('connect');
  const status = await aero.auth.status();
  $('connect-clientid').hidden = status !== 'needs-client-id';
  $('connect-login').hidden = status !== 'needs-login';
  return new Promise(resolve => {
    $('clientid-save').onclick = async () => {
      const v = $('clientid-input').value.trim();
      if (!/^[0-9a-f]{32}$/i.test(v)) { $('clientid-err').textContent = 'A Client ID is 32 letters and numbers.'; return; }
      $('clientid-err').textContent = '';
      await aero.auth.setClientId(v);
      $('connect-clientid').hidden = true; $('connect-login').hidden = false;
    };
    $('clientid-input').oninput = () => { $('clientid-err').textContent = ''; };
    $('login-btn').onclick = async () => {
      $('login-err').textContent = '';
      $('login-btn').textContent = 'Waiting for browser…';
      const r = await aero.auth.login();
      $('login-btn').textContent = 'Connect Spotify';
      if (isErr(r)) { $('login-err').textContent = "Couldn't sign in. Try again."; return; }
      resolve();
    };
  });
}

let booting = false;
let signedOut = false;

authLost = () => {
  if (signedOut) return;
  signedOut = true;
  stopPolling();
  $('overlay').hidden = true;
  boot(startLibrary);
};

export async function boot(startLibrary) {
  if (booting) return;
  booting = true;
  try {
    const splash = createSplash();
    showScreen('splash');
    splash.step(0);
    await splash.wait(600);
    splash.step(1);
    const status = await aero.auth.status();
    if (status !== 'ready') { await connectFlow(); showScreen('splash'); }
    signedOut = false;
    splash.step(2);
    await startLibrary({ onAuthLost: () => authLost() });
    shelf = createShelf({
      getSelected: () => selectedTrack(),
      getSource: () => libState.source,
      onPlay: (src, t) => playDirect(src, t, { onPlaying: (s, tr) => onPlaying(s, tr), onAuthLost: () => authLost() }),
    });
    initPlayer({ onAuthLost: () => authLost(), onListen: (t, playing, at) => listenLog.tick(t, playing, at), playSelected: () => activate(stackApi().selected, { onPlaying: (s, t) => onPlaying(s, t), onAuthLost: () => authLost() }) });
    splash.step(3);
    await splash.wait(400);
    showScreen('library');
    peekBar();
  } catch (e) {
    if (e && e.code === 'AUTH_LOST') { booting = false; signedOut = false; authLost(); return; }
    aeroMessage({
      title: "Couldn't reach Spotify",
      body: e && e.code === 'RATE_LIMITED' ? e.message : 'Check your internet connection, then try again.',
      actionLabel: 'Try again', onAction: () => boot(startLibrary),
    });
  } finally {
    booting = false;
  }
}

boot(startLibrary);
