import { aeroMessage, isErr } from './ui.mjs';
import { state, stackApi } from './library.mjs';
import { now } from './bgController.mjs';
import { deck } from './deckController.mjs';
import { playSound } from './sounds.mjs';

const aero = window.aero;
const MIN_FLOW_MS = 1100;
let busy = false;

async function run({ source, picked, tracks, flyIndex = null, onPlaying, onAuthLost, retry }) {
  if (busy) return;
  busy = true;
  const track = picked?.isSourceCover ? null : picked;
  const el = document.getElementById('deck');
  deck.setTrack(picked || null);
  deck.open();
  let flight = Promise.resolve();
  if (deck.realtime) {
    // A real 3D player puts the song in itself (and takes the old one out first): wait for it, but never forever.
    flight = Promise.race([deck.landed, new Promise(res => setTimeout(res, 4500))]);
  } else if (flyIndex != null && stackApi()?.flyToDevice) {
    // The flight IS the insert: the device holds its own entrance until the media lands.
    el.classList.add('flying', 'flown');
    flight = stackApi().flyToDevice(flyIndex).finally(() => el.classList.remove('flying'));
  }
  playSound('load');
  const started = Date.now();
  const r = await aero.player.play(source, track, tracks);
  await flight;
  if (flyIndex != null && !deck.realtime) deck.thud();
  await new Promise(res => setTimeout(res, Math.max(0, MIN_FLOW_MS - (Date.now() - started))));
  try {
    deck.close();
    if (isErr(r)) {
      if (r.error === 'AUTH_LOST') { onAuthLost(); return; }
      if (r.error === 'NO_DEVICE') {
        aeroMessage({ title: "Spotify isn't open", body: 'Open Spotify on this computer, then try again.', actionLabel: 'Try again', onAction: retry, secondaryLabel: 'Cancel' });
        return;
      }
      aeroMessage({ title: r.error === 'RATE_LIMITED' ? 'Spotify is busy' : "Couldn't play that", body: r.message || 'Spotify refused the request. Try again.' });
      return;
    }
    playSound('insert');
    deck.setPlaying(true);
    now.contextUri = source.uri;
    now.source = source;
    onPlaying(source, track || (picked ? { ...picked, name: source.name } : null));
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
    flyIndex: fromDrop ? null : index,
    onPlaying, onAuthLost,
    retry: () => activate(index, opts),
  });
}

export function playDirect(source, track, opts) {
  const { onPlaying, onAuthLost } = opts;
  return run({ source, picked: track, tracks: [track], onPlaying, onAuthLost, retry: () => playDirect(source, track, opts) });
}

// A dug-up set: the first pick flies to the player, the rest follow in order.
export function playSet(indexes, opts) {
  const { onPlaying, onAuthLost } = opts;
  const tracks = indexes.map(i => state.tracks[i]).filter(t => t && !t.isSourceCover);
  if (!tracks.length) return;
  const source = { kind: 'set', id: 'set', uri: null, name: 'Your dig', imageUrl: tracks[0].imageUrl, listable: false };
  return run({ source, picked: tracks[0], tracks, flyIndex: indexes[0], onPlaying, onAuthLost, retry: () => playSet(indexes, opts) });
}
