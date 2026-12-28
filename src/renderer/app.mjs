window.addEventListener('error', e => console.error('[err]', e.message, e.filename, e.lineno));
window.addEventListener('unhandledrejection', e => console.error('[reject]', e.reason && (e.reason.stack || e.reason.message || e.reason)));
import { dressKeys } from './players3d/keys.mjs';
import { $, showScreen, bubbles, isErr, aeroMessage } from './ui.mjs';
import { createSplash } from './splash.mjs';
import { startLibrary, setHooks, stackApi, selectedTrack, chooseSource, state as libState } from './library.mjs';
import { createCrateShelf } from './crateShelf.mjs';
import { createCrateRow } from './players3d/crateRow.mjs';
import { createKnob } from './players3d/knob.mjs';
import { canRun3D } from './players3d/stage.mjs';
import { createVolume } from './volume.mjs';
import { refreshLibraryBackground, refreshLibraryBackgroundSoon, wireBackgroundButton } from './bgController.mjs';
import { activate, playDirect, playSet } from './playFlow.mjs';
import { createShelf } from './shelf.mjs';
import { createListenLog } from './history.mjs';
import { createStats } from './stats.mjs';
import { initPlayer, startedPlaying, stopPolling, updatePlayButton, refreshNext } from './player.mjs';
import { deck } from './deckController.mjs';
import { devicesFor } from './deck.mjs';
import { eraOf, ERA } from './eras.mjs';
import { startMotes } from './motes.mjs';
import { createHomeRain } from './players3d/homeRain.mjs';
import { attachLife } from './deviceLife.mjs';
import { createDig } from './digView.mjs';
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
  dress();
  $('dark-btn').setAttribute('aria-pressed', String(on));
  $('dark-btn').textContent = on ? '☾ Dark' : '☀ Light';
  if (save) try { localStorage.setItem('aero.dark', on ? 'on' : 'off'); } catch {}
}
applyDark(readDark(), { save: false });
$('dark-btn').onclick = () => {
  const next = !document.body.classList.contains('dark');
  if (document.startViewTransition) softly(() => applyDark(next)); // soft cross-fade
  else applyDark(next);
  playSound('button');
};
$('blur-btn').onclick = () => applyBlur(document.body.classList.contains('no-blur'));

// A view transition that is skipped (window hidden, another one started) is fine: don't report it as an error.
function softly(change) {
  try {
    const vt = document.startViewTransition(change);
    vt.ready?.catch(() => {}); vt.finished?.catch(() => {}); vt.updateCallbackDone?.catch(() => {});
    return vt.finished?.catch(() => {}) || Promise.resolve();
  } catch { change(); return Promise.resolve(); }
}
let dig = null;
// The crates under the shelf (one per playlist or album) and the volume knob next to the player.
// Without 3D the crates aren't drawn and the list at the top picks the playlist instead.
const can3d = canRun3D();
const crates = createCrateShelf({
  host: $('crates'),
  makeRow: (h, o) => (can3d ? createCrateRow(h, o) : null),
  loadTracks: async s => { const r = await window.aero.library.tracks(s, 0); return r && !isErr(r) ? r.tracks : []; },
  onPick: (s, trip) => { chooseSource(s.id, { from: trip }); playSound('select'); },
});
document.body.classList.toggle('has-crates', crates.live);
$('crates').hidden = !crates.live;
const volume = createVolume({ send: p => (window.aero.player.volume ? window.aero.player.volume(p) : Promise.resolve({ error: 'NO_VOLUME' })) });
const knob = can3d ? createKnob($('vol'), { onTurn: v => volume.turn(v) }) : null;
$('vol').hidden = !knob;
volume.onChange(({ level, fixed }) => {
  knob?.setLevel(level ?? .5); deck.setVolume(level ?? .5);
  const v = $('vol');
  v.setAttribute('aria-valuenow', String(Math.round((level ?? .5) * 100)));
  v.setAttribute('aria-valuetext', volume.words());
  v.setAttribute('aria-disabled', String(fixed));
  v.classList.toggle('fixed', fixed);
  v.title = fixed ? "Spotify can't change the volume on this device" : 'Volume · drag, scroll or use the arrow keys';
  $('vol-k').textContent = volume.words();
});
// in focus: the mouse wheel over the player, or turning its dial, knob or click wheel
deck.onVolume = d => { volume.nudge(d); deck.say(volume.words()); };

// The buttons' pictures are taken once the page has settled, so switching eras never waits for them.
function dress() {
  if (!canRun3D()) return;
  clearTimeout(dress.t);
  dress.t = setTimeout(() => dressKeys(document.body.dataset.theme, document.body.classList.contains('dark')), 30);
}

function applyTheme(name) {
  const t = THEMES.includes(name) ? name : THEMES[0];
  document.body.dataset.theme = t;
  $('theme-btn').textContent = `Theme: ${THEME_NAMES[t]}`;
  const era = eraOf(t);
  $('brand-era').textContent = THEME_NAMES[t];
  $('source-k').textContent = era.shelf;
  $('now-k').textContent = era.on;
  if (Object.values(ERA).some(e => e.empty === $('np-title').textContent)) { $('np-title').textContent = era.empty; $('np-artist').textContent = era.hint; }
  deck.setStyle(devicesFor(t)[0]);
  crates.setTheme(t); knob?.setTheme(t);
  dress();
  dig?.refreshWords();
  stackApi()?.relayout();
  try { localStorage.setItem('aero.theme', t); } catch {}
}
applyTheme((() => { try { return localStorage.getItem('aero.theme'); } catch { return null; } })());
// The era button opens a list of every era to pick from directly; T still steps to the next one.
const ERA_LINE = { vinyls: 'Records · turntable', y2k: 'Tapes · tape deck', aero: 'CDs · portable player', tokyo: 'MiniDiscs · MD deck', ipod: 'Albums · speaker dock' };
const themeMenu = $('theme-menu');
themeMenu.innerHTML = THEMES.map(t => `<button type="button" role="menuitemradio" data-theme="${t}" aria-checked="false"><i class="sw sw-${t}"></i><b>${THEME_NAMES[t]}</b><small>${ERA_LINE[t] || ''}</small></button>`).join('');
function openThemes(on) {
  themeMenu.hidden = !on;
  $('theme-btn').setAttribute('aria-expanded', String(on));
  if (!on) return;
  const r = $('theme-btn').getBoundingClientRect();
  themeMenu.style.left = `${Math.round(r.left)}px`; themeMenu.style.top = `${Math.round(r.bottom + 8)}px`;
  themeMenu.querySelectorAll('[role="menuitemradio"]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.theme === document.body.dataset.theme)));
  (themeMenu.querySelector('[aria-checked="true"]') || themeMenu.firstElementChild)?.focus?.();
}
$('theme-btn').onclick = e => { e.stopPropagation(); openThemes(themeMenu.hidden); playSound('button'); };
themeMenu.addEventListener('click', e => {
  e.stopPropagation();
  const b = e.target.closest('[data-theme]');
  if (!b) return;
  openThemes(false);
  applyTheme(b.dataset.theme); playSound('button'); $('theme-btn').focus?.();
});
themeMenu.addEventListener('keydown', e => {
  const items = [...themeMenu.querySelectorAll('button')], i = items.indexOf(document.activeElement);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus(); }
});
document.addEventListener('click', () => { if (!themeMenu.hidden) openThemes(false); });

function applySound(on) {
  sfx.enabled = on;
  $('sound-btn').textContent = on ? 'Sound: On' : 'Sound: Off';
  try { localStorage.setItem('aero.sound', on ? 'on' : 'off'); } catch {}
}
applySound((() => { try { return localStorage.getItem('aero.sound') !== 'off'; } catch { return true; } })());
function applyLyrics(on) {
  $('lyrics').hidden = !on; deck.showWords(on);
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
  onPass: () => playSound('select'),
  onDrop: i => activate(i, { onPlaying: (s, t) => onPlaying(s, t), onAuthLost: () => authLost(), fromDrop: true }),
  onActivate: i => activate(i, { onPlaying: (s, t) => onPlaying(s, t), onAuthLost: () => authLost() }),
  onSources: (list, id) => crates.setSources(list, id),
  onTracks: (id, t) => crates.know(id, t),
  onDeal: n => { for (let k = 0; k < Math.min(n, 4); k++) setTimeout(() => playSound('select'), 600 + k * 60); },   // set down on the board, then a few soft ticks as they spread
  onSourceChange: s => { if (s.kind !== 'search') crates.setActive(s.id); },
});
attachLife($('deck'), $('library'));
startMotes($('motes'), { visible: () => $('library').classList.contains('on') });
// Tokyo's window behind the shelf rains for real, and holds still while the song does.
if (canRun3D()) { const rain = createHomeRain($('sky')), run = () => rain.setPlaying($('lyrics').classList.contains('run')); new MutationObserver(run).observe($('lyrics'), { attributes: true, attributeFilter: ['class'] }); run(); }
dig = createDig({
  shelf: () => stackApi(),
  tracks: () => libState.tracks,
  playSound,
  onPlaySet: set => playSet(set, { onPlaying: (s, t) => onPlaying(s, t), onAuthLost: () => authLost() }),
});
dig.refreshWords();
wireBackgroundButton();

let shelf = null;

// Going full screen resizes the window (and on big screens changes the page zoom), so the glide waits for that
// to settle on the way in, and leaves full screen only after it has finished on the way out. Only the player,
// its controls and the words move in the transition; everything else just fades, which keeps it smooth.
const settled = () => new Promise(res => {
  const done = () => requestAnimationFrame(() => requestAnimationFrame(res));
  document.addEventListener('fullscreenchange', done, { once: true });
  setTimeout(res, 450);
});
// the window has changed size: the way into the room starts once the picture runs smoothly again
const calm = () => new Promise(res => {
  const t0 = performance.now(); let last = t0, good = 0;
  const f = now => { good = now - t0 > 150 && now - last < 19 ? good + 1 : 0; last = now; if (good >= 8) res(); else requestAnimationFrame(f); };
  requestAnimationFrame(f); setTimeout(res, 600);
});
function glide(on) {
  const change = () => { document.body.classList.toggle('focus', on); document.body.classList.remove('idle'); };
  if (!document.startViewTransition) { change(); return Promise.resolve(); }
  const html = document.documentElement, side = deck.realtime && (on ? !!roomReady : deck.roomOpen);
  html.classList.toggle('vt-back', !on); html.classList.add(side ? 'vt-side' : 'vt-light');
  // the room lies beside the shelf, along the same wall: you turn your head and you are in it
  return softly(async () => {
    change(); if (!side || !on) return;
    for (let i = 0; i < 40 && !deck.roomOpen; i++) await new Promise(r => setTimeout(r, 12));
    deck.comeIn(1.15);
  }).then(() => html.classList.remove('vt-side', 'vt-light', 'vt-back'));
}
let roomReady = false;
function setFocus(on) {
  if (document.body.classList.contains('focus') === on) return;
  $('focus-btn').setAttribute('aria-pressed', String(on));
  const room = on ? deck.prepareRoom() : null;     // the room is made ready while the window goes full screen
  roomReady = false;
  const inside = Promise.race([room || Promise.resolve(false), new Promise(r => setTimeout(r, 2500))]);
  const walkIn = () => inside.then(ok => { roomReady = !!ok; return glide(true); }).then(refreshNext);
  const fs = document.documentElement.requestFullscreen && document.exitFullscreen;
  if (on) {
    if (fs && !document.fullscreenElement) {
      const ready = settled();
      try { document.documentElement.requestFullscreen().catch(() => {}); } catch {}
      ready.then(() => inside).then(() => { try { deck.lookIn(); } catch {} }).then(calm).then(walkIn);
    } else if (room) walkIn(); else { glide(true); refreshNext(); }
  } else {
    glide(false).then(() => { try { if (fs && document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch {} });
  }
}
$('focus-btn').onclick = () => setFocus(!document.body.classList.contains('focus'));
// In focus mode the 3D player's own buttons, keys, lids and doors work like the bar's buttons.
deck.onAction = action => {
  const playing = $('play-btn').title === 'Pause';
  if (action === 'next') $('p-next').click();
  else if (action === 'prev') $('p-prev').click();
  else if (action === 'toggle' || (action === 'play' && !playing) || (action === 'pause' && playing)) $('play-btn').click();
};
// The player opens focus mode; once in focus, clicks on it are for its own buttons and never leave by mistake.
$('deck').addEventListener('click', () => setFocus(true));
$('deck').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setFocus(true); } });
$('focus-exit').onclick = () => setFocus(false);
// The room is left alone when you are: the controls and the pointer show when the mouse moves, and go again.
let idleT = null;
document.addEventListener('pointermove', () => {
  if (!document.body.classList.contains('focus')) return;
  document.body.classList.remove('idle'); clearTimeout(idleT);
  idleT = setTimeout(() => { if (document.body.classList.contains('focus') && !document.querySelector('.ctls:hover')) document.body.classList.add('idle'); }, 2600);
});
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
  if (e.key === 'Escape' && !themeMenu.hidden) { openThemes(false); $('theme-btn').focus?.(); return; }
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
    case 'ArrowRight': case 'ArrowLeft': case 'ArrowDown': case 'ArrowUp': {
      if (!st || st.locked) return;
      e.preventDefault();
      st.select(st.selected + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1));
      break;
    }
    case 'n': case 'N': press('p-next'); break;
    case 'p': case 'P': press('p-prev'); break;
    case 'g': case 'G': dig.dig(); break;
    case 'Enter': if (onButton || !st) return; e.preventDefault(); activate(st.selected, { onPlaying: (s, t) => onPlaying(s, t), onAuthLost: () => authLost() }); break;
    case 't': case 'T': applyTheme(nextTheme(document.body.dataset.theme)); playSound('button'); break;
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
    body: 'Hover the shelf or use ← → to flip through songs · Enter or click the one in front to play it, or drag it onto the player · Space: play or pause · N / P: next or previous song · G: dig · T: change era · D: dark mode · S: what you listened to · M: mini player · F: the room · Esc: close',
    actionLabel: 'Got it',
  });
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('focus')) setFocus(false); });

// Buttons drawn as divs answer Enter and Space like real buttons.
document.addEventListener('keydown', e => {
  const b = e.target?.closest?.('#library .tool, #library .ctl');
  if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); b.click(); }
}, true);
function peekBar() {}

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
    initPlayer({ onAuthLost: () => authLost(), onListen: (t, playing, at) => listenLog.tick(t, playing, at), onVolume: v => volume.fromSpotify(v), playSelected: () => activate(stackApi().selected, { onPlaying: (s, t) => onPlaying(s, t), onAuthLost: () => authLost() }) });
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
