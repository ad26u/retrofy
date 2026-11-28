// @vitest-environment jsdom
import { body, trk, until, wait, fakeAero } from './helpers.mjs';
import { createBackgroundLayer } from '../../src/renderer/background.mjs';

class FakeImage { set src(v) { this._s = v; } get src() { return this._s; } decode() { return Promise.resolve(); } }

test('flipping fast through songs builds the background once, when you stop — not once per song', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  globalThis.Image = FakeImage;
  localStorage.clear();
  const a = fakeAero();
  a.library.tracks = async () => ({ tracks: Array.from({ length: 30 }, (_, i) => trk('t' + i)), nextOffset: null });
  window.aero = a;
  await import('../../src/renderer/app.mjs');
  expect(await until(() => document.getElementById('library').classList.contains('on'))).toBe(true);
  await wait(400);
  const host = document.getElementById('bg-host');
  let built = 0;
  new MutationObserver(m => m.forEach(r => r.addedNodes.forEach(n => { if (n.classList?.contains('bg-layer')) built++; }))).observe(host, { childList: true });
  for (let i = 0; i < 15; i++) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })); await wait(30); }
  await wait(700);
  expect(built).toBeLessThanOrEqual(2);
  const full = [...host.querySelectorAll('.bg-layer.on .full')].pop();
  expect(full.style.backgroundImage).toContain('t15');
}, 15000);

test('never more than two background layers alive at once', async () => {
  globalThis.Image = FakeImage;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 0);
  document.body.innerHTML = '<div id="h"></div>';
  const bg = createBackgroundLayer(document.getElementById('h'));
  for (let i = 0; i < 8; i++) { bg.show({ type: 'cover', url: 'https://x/' + i + '.jpg' }); await wait(20); }
  expect(document.querySelectorAll('#h .bg-layer').length).toBeLessThanOrEqual(2);
});
