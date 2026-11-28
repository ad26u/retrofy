// @vitest-environment jsdom
import { body, until, fakeAero } from './helpers.mjs';

test('the big window has a Mini button and M key that switch to the mini player', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  localStorage.clear();
  const a = fakeAero();
  let n = 0;
  a.win = { mini: async () => { n++; return true; }, main: async () => true };
  window.aero = a;
  await import('../../src/renderer/app.mjs');
  await until(() => document.getElementById('library').classList.contains('on'));
  document.getElementById('mini-btn').click();
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'm', bubbles: true }));
  expect(n).toBe(2);
}, 15000);
