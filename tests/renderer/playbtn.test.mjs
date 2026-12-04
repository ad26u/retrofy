// @vitest-environment jsdom
import { body, trk, until, fakeAero } from './helpers.mjs';

test('the play button controls the song that is playing, whatever is in front on the shelf', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  localStorage.clear();
  const calls = { play: 0, toggle: 0 };
  const a = fakeAero();
  a.library.tracks = async () => ({ tracks: [trk('a'), trk('b'), trk('c')], nextOffset: null });
  a.player.state = async () => ({ track: trk('a'), contextUri: null, isPlaying: true, progressMs: 1000, durationMs: 200000 });
  a.player.play = async () => { calls.play++; return true; };
  a.player.toggle = async () => { calls.toggle++; return true; };
  window.aero = a;
  await import('../../src/renderer/app.mjs');
  expect(await until(() => document.getElementById('np-title').textContent === 'Song a')).toBe(true);
  document.querySelector('#recs .rec[data-i="2"] .face').click();       // look at another song
  expect(document.getElementById('sel-title').textContent).toBe('Song c');
  expect(document.getElementById('play-btn').title).toBe('Pause');      // still about Song a
  document.getElementById('play-btn').click();
  expect(await until(() => calls.toggle === 1)).toBe(true);
  expect(calls.play).toBe(0);
  expect(document.getElementById('np-title').textContent).toBe('Song a');
}, 15000);
