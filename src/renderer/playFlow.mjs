import { $, aeroMessage, isErr } from './ui.mjs';
import { playDisc } from './disc.mjs';
import { state, stackApi } from './library.mjs';
import { now } from './bgController.mjs';
import { computeStackLayout } from './stack.mjs';
import { deck } from './deckController.mjs';
import { playSound } from './sounds.mjs';
import { flyCover, deckTargetRect } from './flight.mjs';

const aero = window.aero;
const MIN_FLOW_MS = 1100;
let busy = false;
const STACK_DISC = ['xp', 'y2k']; // these slide a CD out of the case instead of flying the cover

async function run({ source, picked, tracks, stackDisc, flyFrom = null, onPlaying, onAuthLost, retry }) {
  if (busy) return;
  busy = true;
  const track = picked?.isSourceCover ? null : picked;
  const art = picked?.imageUrl || null;
  deck.setArt(art); deck.hasDisc(true); deck.open();
  if (flyFrom) {
    // The flight IS the insert: the device holds its own entrance until the cover lands.
    const el = $('deck');
    el.classList.add('flying', 'flown');
    const radius = document.body.dataset.theme === 'aero' ? flyFrom.width / 2 : 6;
    const toRadius = deck.style === 'handheld' ? '50%' : deck.style === 'orb' ? 6 : 3;
    flyCover(flyFrom, deckTargetRect(el, deck.style), art, { radius, toRadius, onLand: () => el.classList.remove('flying') })
      .finally(() => el.classList.remove('flying'));
  }
  playSound('load');
  let disc = { slid: Promise.resolve(), stop: () => Promise.resolve() };
  if (stackDisc) {
    const top = computeStackLayout(state.tracks.length, stackApi().selected)[stackApi().selected].top + 10;
    $('disc').querySelector('.face').style.backgroundImage = art ? `url("${art}")` : 'conic-gradient(from 0deg,#e8e8f0,#a8f0ff,#ffd6f5,#fff6b0,#b6ffcf,#e8e8f0)';
    disc = playDisc($('disc'), { top });
  }
  const started = Date.now();
  const r = await aero.player.play(source, track, tracks);
  await disc.slid;
  await new Promise(res => setTimeout(res, Math.max(0, MIN_FLOW_MS - (Date.now() - started))));
  try {
    deck.close();
    if (isErr(r)) {
      await disc.stop();
      if (r.error === 'AUTH_LOST') { onAuthLost(); return; }
      if (r.error === 'NO_DEVICE') {
        aeroMessage({ title: "Spotify isn't open", body: 'Open Spotify on this computer, then try again.', actionLabel: 'Try again', onAction: retry, secondaryLabel: 'Cancel' });
        return;
      }
      aeroMessage({ title: r.error === 'RATE_LIMITED' ? 'Spotify is busy' : "Couldn't play that", body: r.message || 'Spotify refused the request. Try again.' });
      return;
    }
    playSound('insert');
    now.contextUri = source.uri;
    now.source = source;
    onPlaying(source, track || (picked ? { ...picked, name: source.name } : null));
    disc.stop();
  } finally {
    busy = false;
  }
}

export function activate(index, opts) {
  const { onPlaying, onAuthLost, fromDrop = false } = opts;
  if (!state.tracks.length) return;
  return run({
    source: state.source,
    picked: state.tracks[index],
    tracks: state.tracks.filter(t => !t.isSourceCover),
    stackDisc: !fromDrop && STACK_DISC.includes(document.body.dataset.theme),
    flyFrom: !fromDrop && !STACK_DISC.includes(document.body.dataset.theme) ? stackApi()?.selectedRect() : null,
    onPlaying, onAuthLost,
    retry: () => activate(index, opts),
  });
}

export function playDirect(source, track, opts) {
  const { onPlaying, onAuthLost } = opts;
  return run({ source, picked: track, tracks: [track], stackDisc: false, onPlaying, onAuthLost, retry: () => playDirect(source, track, opts) });
}
