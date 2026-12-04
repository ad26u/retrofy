// @vitest-environment jsdom
import { body, trk, until, fakeAero, isFront } from './helpers.mjs';

test('when the playing song changes (skip), the shelf flips to it', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  let playing = trk('a');
  const a = fakeAero();
  a.library.tracks = async () => ({ tracks: [trk('a'), trk('b'), trk('c')], nextOffset: null });
  a.player.state = async () => ({ track: playing, contextUri: null, isPlaying: true, progressMs: 0, durationMs: 200000 });
  window.aero = a;
  await import('../../src/renderer/app.mjs');
  expect(await until(() => document.getElementById('library').classList.contains('on'))).toBe(true);
  expect(document.getElementById('sel-title').textContent).toBe('Song a');
  playing = trk('c');
  expect(await until(() => document.getElementById('sel-title').textContent === 'Song c', 5000)).toBe(true);
  expect(await until(() => isFront(2))).toBe(true);
}, 15000);
