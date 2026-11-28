// @vitest-environment jsdom
import { preloadImage, _resetPreload } from '../../src/renderer/preload.mjs';
import { createBackgroundLayer } from '../../src/renderer/background.mjs';
import { wait } from './helpers.mjs';

const made = [];
class FakeImage {
  constructor() { made.push(this); }
  set src(v) { this._src = v; }
  get src() { return this._src; }
  decode() { return new Promise((res, rej) => { this._res = res; this._rej = rej; }); }
}
beforeEach(() => { made.length = 0; _resetPreload(); globalThis.Image = FakeImage; globalThis.requestAnimationFrame = cb => setTimeout(cb, 0); });

test('preloadImage waits for the image to be decoded', async () => {
  let done = false;
  preloadImage('https://x/a.jpg').then(() => { done = true; });
  await wait(20);
  expect(done).toBe(false);
  made[0]._res();
  await wait(0);
  expect(done).toBe(true);
});
test('the same url is only fetched once', () => {
  preloadImage('https://x/a.jpg'); preloadImage('https://x/a.jpg');
  expect(made).toHaveLength(1);
});
test('a broken or slow image never blocks forever', async () => {
  let done = false;
  preloadImage('https://x/slow.jpg', { timeout: 50 }).then(() => { done = true; });
  await wait(80);
  expect(done).toBe(true);
  let failed = false;
  preloadImage('https://x/bad.jpg').then(() => { failed = true; });
  made[1]._rej(new Error('x'));
  await wait(0);
  expect(failed).toBe(true);
});
test('a new cover background only fades in once its image is ready (no blank flash)', async () => {
  document.body.innerHTML = '<div id="h"></div>';
  createBackgroundLayer(document.getElementById('h')).show({ type: 'cover', url: 'https://x/c.jpg' });
  await wait(30);
  const layer = document.querySelector('#h .bg-layer');
  expect(layer?.classList.contains('on') ?? false).toBe(false);
  made.find(m => m.src === 'https://x/c.jpg')._res();
  await wait(30);
  expect(document.querySelector('#h .bg-layer').classList.contains('on')).toBe(true);
});
test('if covers change fast, only the last one shows', async () => {
  document.body.innerHTML = '<div id="h2"></div>';
  const bg = createBackgroundLayer(document.getElementById('h2'));
  bg.show({ type: 'cover', url: 'https://x/1.jpg' });
  bg.show({ type: 'cover', url: 'https://x/2.jpg' });
  made.find(m => m.src === 'https://x/2.jpg')._res();
  made.find(m => m.src === 'https://x/1.jpg')._res();
  await wait(30);
  const on = [...document.querySelectorAll('#h2 .bg-layer.on')];
  expect(on).toHaveLength(1);
  expect(on[0].querySelector('.full').style.backgroundImage).toContain('2.jpg');
});
