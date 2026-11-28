// @vitest-environment jsdom
import { body, trk, until, fakeAero } from './helpers.mjs';

test('if Spotify refuses Next, the real song comes back quickly', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  localStorage.clear();
  const a = fakeAero();
  a.library.tracks = async () => ({ tracks: [trk('a'), trk('b')], nextOffset: null });
  a.player.state = async () => ({ track: trk('a'), contextUri: null, isPlaying: true, progressMs: 0, durationMs: 200000, shuffle: false });
  a.player.next = async () => ({ error: 'SPOTIFY', message: 'no' });
  window.aero = a;
  await import('../../src/renderer/app.mjs');
  const label = () => document.getElementById('now-label').textContent;
  expect(await until(() => label().includes('Song a'))).toBe(true);
  document.getElementById('p-next').click();
  expect(await until(() => label().includes('Song a'), 1500)).toBe(true);
}, 15000);
