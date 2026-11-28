// @vitest-environment jsdom
import { body, trk, until, wait, fakeAero } from './helpers.mjs';

test('Next shows the next song right away, and a late Spotify answer does not flick it back', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  localStorage.clear();
  let playing = trk('a');
  let progress = 0;
  const a = fakeAero();
  a.library.tracks = async () => ({ tracks: [trk('a'), trk('b'), trk('c')], nextOffset: null });
  a.player.state = async () => ({ track: playing, contextUri: null, isPlaying: true, progressMs: progress, durationMs: 200000, shuffle: false });
  a.player.next = () => new Promise(r => setTimeout(() => { r(true); setTimeout(() => { playing = trk('b'); }, 900); }, 250));
  a.player.previous = () => new Promise(r => setTimeout(() => { r(true); setTimeout(() => { playing = trk('a'); }, 900); }, 250));
  window.aero = a;
  await import('../../src/renderer/app.mjs');
  const label = () => document.getElementById('now-label').textContent;
  expect(await until(() => label().includes('Song a'))).toBe(true);

  document.getElementById('p-next').click();
  await wait(40);
  expect(label()).toContain('Song b');
  expect(document.querySelectorAll('#stack .cover')[1].classList.contains('sel')).toBe(true);
  for (let t = 0; t < 2000; t += 50) { await wait(50); expect(label()).toContain('Song b'); }

  document.getElementById('p-prev').click();
  await wait(40);
  expect(label()).toContain('Song a');
  for (let t = 0; t < 2000; t += 50) { await wait(50); expect(label()).toContain('Song a'); }
}, 20000);
