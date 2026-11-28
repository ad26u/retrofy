// @vitest-environment jsdom
import { body, until, wait, fakeAero, trk } from './helpers.mjs';

test('while hidden, the app still checks what plays, just less often', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  localStorage.clear();
  let n = 0;
  const a = fakeAero();
  a.player.state = async () => { n++; return { track: trk('a'), isPlaying: true, progressMs: 0, durationMs: 200000 }; };
  window.aero = a;
  await import('../../src/renderer/app.mjs');
  await until(() => document.getElementById('library').classList.contains('on'));
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
  await wait(1600);
  const before = n;
  await wait(11500);
  expect(n - before).toBeGreaterThanOrEqual(1);
  expect(n - before).toBeLessThanOrEqual(2);
}, 20000);
