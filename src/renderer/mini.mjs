// Mini player: a small always-on-top window that follows Spotify and the big window's look.
import { displayProgress, reconcileSample } from './progress.mjs';

const $ = id => document.getElementById(id);
const PLAY = '&#9654;', PAUSE = '&#10074;&#10074;';
const POLL_MS = 1500;

function readLook() {
  let theme = 'vinyls', dark = false;
  try { theme = localStorage.getItem('aero.theme') || 'vinyls'; } catch {}
  try {
    const v = localStorage.getItem('aero.dark');
    dark = v === 'on' || (v !== 'off' && !!window.matchMedia?.('(prefers-color-scheme: dark)').matches);
  } catch {}
  document.body.dataset.theme = theme;
  document.body.classList.toggle('dark', dark);
}
readLook();
window.addEventListener('storage', e => { if (e.key === 'aero.theme' || e.key === 'aero.dark') readLook(); });

let sample = null;
let playing = false;
let lastArt = null;
let seq = 0;

function setPlaying(p) {
  playing = p;
  $('m-play').innerHTML = p ? PAUSE : PLAY;
  $('m-play').title = p ? 'Pause' : 'Play';
}

function render(st) {
  const t = st?.track;
  $('m-title').textContent = t ? t.name : 'Nothing playing';
  $('m-artist').textContent = t ? t.artists : '';
  const art = t?.imageUrl || null;
  if (art !== lastArt) { lastArt = art; $('m-art').style.backgroundImage = art ? `url("${art}")` : ''; }
  setPlaying(!!st?.isPlaying);
}

async function poll() {
  const my = ++seq;
  let st;
  try { st = await window.aero.player.state(); } catch { return; }
  if (my !== seq) return; // a button was pressed meanwhile; wait for the next check
  if (st && st.error) return;
  const now = Date.now();
  sample = st?.track ? reconcileSample(sample, { trackId: st.track.id, progressMs: st.progressMs, durationMs: st.durationMs, isPlaying: st.isPlaying, sampledAt: now }, now) : null;
  render(st);
}

function tick() {
  const frac = sample?.durationMs ? displayProgress(sample, Date.now()) / sample.durationMs : 0;
  $('m-fill').style.setProperty('--fill', Math.max(0, Math.min(1, frac)).toFixed(4));
  requestAnimationFrame(tick);
}

async function act(fn) {
  seq++;
  try { await fn(); } catch {}
  setTimeout(poll, 350);
}

$('m-play').onclick = () => {
  setPlaying(!playing); // flip at once
  if (sample) sample = { ...sample, progressMs: displayProgress(sample, Date.now()), sampledAt: Date.now(), isPlaying: playing, corr: 0 };
  act(() => window.aero.player.toggle());
};
$('m-next').onclick = () => act(() => window.aero.player.next());
$('m-prev').onclick = () => act(() => window.aero.player.previous());
const expand = () => window.aero.win.main();
$('m-expand').onclick = expand;
$('mini').addEventListener('dblclick', e => { if (!e.target.closest('.cb')) expand(); });
for (const id of ['m-play', 'm-next', 'm-prev', 'm-expand']) $(id).onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $(id).click(); } };

poll();
setInterval(() => { if (!document.hidden) poll(); }, POLL_MS);
requestAnimationFrame(tick);
