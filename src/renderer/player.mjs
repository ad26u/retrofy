import { nextInList, nextInQueue } from './upNext.mjs';
import { wall } from './wallArt.mjs';
import { $, isErr, aeroMessage } from './ui.mjs';
import { formatTime, reconcileSample, displayProgress } from './progress.mjs';
import { now, refreshLibraryBackground } from './bgController.mjs';
import { deck } from './deckController.mjs';
import { playSound } from './sounds.mjs';
import { currentLine } from './lyrics.mjs';
import { renderLyricsList, markLyrics, singMs } from './lyricsView.mjs';
import { state, stackApi, selectedTrack } from './library.mjs';
import { eraOf } from './eras.mjs';

const aero = window.aero;
const POLL_MS = 1500;
let sample = null;
let pollTimer = null;
let rafId = null;
let lastTrackId = null;
let onAuthLost = () => {};
let onPlaySelected = () => {};
let onListen = () => {};
let onVolume = () => {};
let queueSource = null;
let inFlight = false;
let seq = 0;
let shuffle = true;
let pendingSkip = null;
let deckUri = null;
const SKIP_GRACE_MS = 3500;
const RESTART_AFTER_MS = 3000;

const PLAY = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg>';
const PAUSE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>';

// The buttons always control what is playing; looking at another song on the shelf does not take them over.
const hasPlayback = () => !!(sample && now.track);
export function updatePlayButton() {
  const playing = hasPlayback() && sample.isPlaying;
  $('play-btn').innerHTML = playing ? PAUSE : PLAY;
  $('play-btn').title = playing ? 'Pause' : hasPlayback() ? 'Resume' : 'Play the one in front';
  $('play-btn').setAttribute('aria-label', $('play-btn').title);
}

function render(st) {
  if (!st || !st.track) {
    $('now-label').textContent = 'Nothing playing';
    const era = eraOf(document.body.dataset.theme);
    $('np-title').textContent = era.empty; $('np-artist').textContent = era.hint;
    deckUri = null; stackApi()?.markPlaying?.(null); deck.setTrack(null); wall().set(null); deck.setPlaying(false); $('lyrics').classList.remove('run'); deck.setLcd('Retrofy');
    $('p-pos').textContent = '0:00'; $('p-dur').textContent = '0:00';
    setFill(0);
    sample = null;
    updatePlayButton();
    return;
  }
  $('now-label').textContent = `Now playing · ${st.track.name} — ${st.track.artists}`;
  $('np-title').textContent = st.track.name; $('np-artist').textContent = st.track.artists;
  if (st.track.uri !== deckUri) { deckUri = st.track.uri; deck.setTrack(st.track); stackApi()?.markPlaying?.(deckUri); wall().set(st.track.imageUrl); }
  deck.setPlaying(!!st.isPlaying); $('lyrics').classList.toggle('run', !!st.isPlaying);
  deck.setLcd(`${st.isPlaying ? '▶' : '❚❚'} ${st.track.name} — ${st.track.artists}`);
  $('p-dur').textContent = formatTime(st.durationMs);
  updatePlayButton();
}

let lyr = { kind: 'loading', lines: [] };
let lyrKey = null;
let lastIdx = null;

function showLyrics(next) {
  lyr = next; deck.setLyrics(lyr);
  lastIdx = null;
  renderLyricsList($('lyrics'), lyr);
  $('lyr-note').textContent = lyr.kind === 'plain' ? 'Not synced' : '';
}

async function loadLyrics(track) {
  const key = track ? track.uri : null;
  if (key === lyrKey) return;
  lyrKey = key;
  $('lyr-song').textContent = track ? `${track.name} — ${track.artists}` : '';
  showLyrics({ kind: track ? 'loading' : 'none', lines: [] });
  if (!track || !aero.lyrics) return;
  const r = await aero.lyrics.get(track);
  if (lyrKey !== key) return;
  showLyrics(isErr(r) || !r ? { kind: 'none', lines: [] } : r);
}

function renderLyrics(posMs) {
  const box = $('lyrics');
  if (!box || box.hidden || !lyr.lines?.length) return;
  const i = Math.max(0, currentLine(lyr.lines, posMs));
  if (i === lastIdx) return;
  lastIdx = i;
  markLyrics(box, i, { ms: singMs(lyr.lines, i), into: posMs - lyr.lines[i].t });
}

window.addEventListener('resize', () => { if (lastIdx !== null) markLyrics($('lyrics'), lastIdx); });

function setFill(frac, ms) {
  $('p-prog-fill').style.clipPath = `inset(0 ${((1 - frac) * 100).toFixed(3)}% 0 0)`;
  deck.setProgress(frac, ms);
  $('p-prog').style.setProperty('--p', Math.max(0, Math.min(1, frac)).toFixed(4));
}

let lastPosText = '';
function tick() {
  const pos = sample ? displayProgress(sample, Date.now()) : 0;
  renderLyrics(pos);
  if (sample) {
    setFill(sample.durationMs ? pos / sample.durationMs : 0, pos);
    const txt = formatTime(pos);
    if (txt !== lastPosText) { lastPosText = txt; $('p-pos').textContent = txt; }
  }
  rafId = requestAnimationFrame(tick);
}

async function refreshQueueStack() {
  if (!queueSource || state.source !== queueSource) return;
  const q = await aero.player.queue();
  if (isErr(q) || !q.length || state.source !== queueSource) return;
  state.tracks = q;
  state.nextOffset = null;
  stackApi().setItems(q);
}

// The room shows the song that comes next on its pile. Only asked for while the room is open.
export async function refreshNext() {
  const uri = now.track?.uri, here = !now.contextUri || !state.source?.uri || now.contextUri === state.source.uri, known = here ? nextInList(state.tracks, uri, shuffle) : null, me = ++nextSeq;
  if (known || !uri) { deck.setNext(known); return; }
  if (!document.body.classList.contains('focus')) { deck.setNext(null); return; }
  for (let k = 0; k < 4; k++) {
    const q = await (aero.player.upNext || aero.player.queue)();
    if (me !== nextSeq || now.track?.uri !== uri) return;
    const n = isErr(q) ? { track: null, late: false } : nextInQueue(q, uri);
    if (!n.late) { deck.setNext(n.track); return; }
    await new Promise(r => setTimeout(r, 900)); if (me !== nextSeq) return;   // Spotify still thinks the last song plays
  }
}
let nextSeq = 0;

const HIDDEN_POLL_MS = 10000; // window hidden: keep counting listening time, but check Spotify less
let lastPollAt = 0;
async function poll() {
  if (inFlight || !pollTimer) return;
  if (document.hidden && Date.now() - lastPollAt < HIDDEN_POLL_MS) return;
  lastPollAt = Date.now();
  inFlight = true;
  const mySeq = ++seq;
  let st;
  try { st = await aero.player.state(); } finally { inFlight = false; }
  if (mySeq !== seq) return;
  if (isErr(st)) { if (st.error === 'AUTH_LOST') { stopPolling(); onAuthLost(); } return; }
  if (st) shuffle = !!st.shuffle;
  if (st) onVolume(st.volume);
  onListen(st?.track || null, !!st?.isPlaying, Date.now());
  if (pendingSkip) {
    const late = Date.now() < pendingSkip.until;
    if (late && st?.track?.id !== pendingSkip.id) return; // Spotify has not caught up yet
    pendingSkip = null;
  }
  const t = Date.now();
  sample = st && st.track ? reconcileSample(sample, { trackId: st.track.id, progressMs: st.progressMs, durationMs: st.durationMs, isPlaying: st.isPlaying, sampledAt: t }, t) : null;
  render(st);
  const id = st?.track?.id || null;
  if (id !== lastTrackId) {
    lastTrackId = id;
    now.track = st?.track || null;
    now.contextUri = st?.contextUri || null;
    loadLyrics(now.track);
    followInStack(st?.track);
    if (!selectedTrack()) refreshLibraryBackground();
    refreshQueueStack();
    refreshNext();
    updatePlayButton();
  }
}

function followInStack(track) {
  if (!track || !stackApi()) return;
  const i = state.tracks.findIndex(t => t.uri && t.uri === track.uri);
  if (i >= 0 && i !== stackApi().selected) stackApi().select(i);
}

export function stopPolling() {
  clearInterval(pollTimer); pollTimer = null;
  if (rafId) cancelAnimationFrame(rafId); rafId = null;
}

function startPolling() {
  if (!pollTimer) pollTimer = setInterval(poll, POLL_MS);
  if (!rafId) rafId = requestAnimationFrame(tick);
}

async function act(fn) {
  playSound('button');
  seq++;
  const r = await fn();
  if (isErr(r)) {
    pendingSkip = null;
    if (r.error === 'AUTH_LOST') { stopPolling(); onAuthLost(); return; }
    if (r.error === 'NO_DEVICE') aeroMessage({ title: "Spotify isn't open", body: 'Open Spotify on this computer, then try again.', actionLabel: 'Try again', onAction: () => act(fn), secondaryLabel: 'Cancel' });
    else if (r.error === 'RATE_LIMITED') aeroMessage({ title: 'Spotify is busy', body: r.message });
  }
  setTimeout(poll, 300);
}

// Show the skip before Spotify confirms it. Only when the next song is known for sure.
function optimisticSkip(dir) {
  if (!sample || !now.track) return;
  const t0 = Date.now();
  if (dir < 0 && displayProgress(sample, t0) > RESTART_AFTER_MS) {
    sample = { ...sample, progressMs: 0, sampledAt: t0, corr: 0 };
    return;
  }
  if (shuffle) return;
  const i = state.tracks.findIndex(t => t.uri && t.uri === now.track.uri);
  const t = i >= 0 ? state.tracks[i + dir] : null;
  if (!t || t.isSourceCover || !t.uri) return;
  now.track = t;
  lastTrackId = t.id;
  sample = { trackId: t.id, progressMs: 0, durationMs: t.durationMs || 0, isPlaying: true, sampledAt: t0 };
  pendingSkip = { id: t.id, until: t0 + SKIP_GRACE_MS };
  render({ track: t, isPlaying: true, durationMs: t.durationMs || 0 });
  loadLyrics(t);
  followInStack(t); refreshNext();
}

let inited = false;
export function initPlayer({ onAuthLost: authLost, playSelected, onListen: listen = () => {}, onVolume: vol = () => {} }) {
  onListen = listen;
  onVolume = vol;
  onAuthLost = authLost;
  onPlaySelected = playSelected;
  startPolling();
  if (inited) { poll(); return; }
  inited = true;
  $('play-btn').onclick = () => {
    if (!hasPlayback()) { onPlaySelected(); return; }
    if (sample) {
      sample = { ...sample, progressMs: displayProgress(sample, Date.now()), isPlaying: !sample.isPlaying, sampledAt: Date.now(), corr: 0 };
      deck.setPlaying(sample.isPlaying); $('lyrics').classList.toggle('run', sample.isPlaying);
      updatePlayButton();
    }
    act(() => aero.player.toggle());
  };
  $('p-next').onclick = () => { optimisticSkip(1); act(() => aero.player.next()); };
  $('p-prev').onclick = () => { optimisticSkip(-1); act(() => aero.player.previous()); };
  $('p-prog').onclick = e => {
    if (!sample) return;
    const r = $('p-prog').getBoundingClientRect();
    const ms = ((e.clientX - r.left) / r.width) * sample.durationMs;
    sample = { ...sample, progressMs: ms, sampledAt: Date.now(), corr: 0 };
    act(() => aero.player.seek(ms));
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
  poll();
}

export function startedPlaying(source, track) {
  queueSource = source.listable ? null : source;
  lastTrackId = null;
  now.track = track;
  sample = track ? { trackId: track.id, progressMs: 0, durationMs: track.durationMs || 0, isPlaying: true, sampledAt: Date.now() } : sample;
  render({ track, isPlaying: true, durationMs: track?.durationMs || 0 });
  setTimeout(poll, 400);
}
