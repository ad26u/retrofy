import { $, aeroMessage, isErr } from './ui.mjs';
import { resolveBackground, createBackgroundLayer } from './background.mjs';
import { state, selectedTrack } from './library.mjs';

const aero = window.aero;
const layer = createBackgroundLayer($('bg-host'));
const cache = new Map();

export const now = { track: null, contextUri: null, source: null };

async function customFor(source) {
  if (!source || source.kind === 'search') return null;
  if (!cache.has(source.id)) {
    const r = await aero.bg.get(source.id);
    cache.set(source.id, isErr(r) ? null : r);
  }
  return cache.get(source.id);
}

export async function refreshLibraryBackground() {
  const source = state.source;
  const sel = selectedTrack();
  const custom = await customFor(source);
  if (source !== state.source) return;
  layer.show(resolveBackground({ source, selectedTrack: sel, nowPlaying: now.track, custom }), { fallbackCover: sel?.imageUrl || now.track?.imageUrl });
}

export function wireBackgroundButton() {
  async function pick() {
    const id = state.source.id;
    const r = await aero.bg.pick(id);
    if (isErr(r)) { aeroMessage({ title: "Can't use that file", body: 'Pick a jpg, png, webp, gif, mp4 or webm file.' }); return; }
    if (r) { cache.set(id, r); refreshLibraryBackground(); }
  }
  $('bg-btn').onclick = async () => {
    const source = state.source;
    if (!source || source.kind === 'search') return;
    if (await customFor(source)) {
      aeroMessage({
        title: `Background for ${source.name}`, body: 'Change it or go back to the album cover.',
        actionLabel: 'Change', onAction: pick,
        secondaryLabel: 'Remove', onSecondary: async () => { await aero.bg.remove(source.id); cache.set(source.id, null); refreshLibraryBackground(); },
      });
    } else pick();
  };
}

// While flipping through songs, wait until the selection rests before building a new background.
const SETTLE_MS = 180;
let settleT = null;
export function refreshLibraryBackgroundSoon() {
  clearTimeout(settleT);
  settleT = setTimeout(() => { settleT = null; refreshLibraryBackground(); }, SETTLE_MS);
}
