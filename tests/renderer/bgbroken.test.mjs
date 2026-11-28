// @vitest-environment jsdom
import { createBackgroundLayer } from '../../src/renderer/background.mjs';
import { _resetPreload } from '../../src/renderer/preload.mjs';
import { wait, until } from './helpers.mjs';

class FakeImage {
  set src(v) { this._s = v; } get src() { return this._s; }
  decode() { return this._s.includes('bad') ? Promise.reject(new Error('broken')) : Promise.resolve(); }
}
let appended;
beforeEach(() => {
  _resetPreload();
  globalThis.Image = FakeImage;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 0);
  document.body.innerHTML = '<div id="h"></div>';
  appended = [];
  new MutationObserver(m => m.forEach(r => r.addedNodes.forEach(n => appended.push(n)))).observe(document.getElementById('h'), { childList: true });
});

test('a broken custom image never flashes: it goes straight to the album cover', async () => {
  const bg = createBackgroundLayer(document.getElementById('h'));
  bg.show({ type: 'image', url: 'file:///bad.png' }, { fallbackCover: 'https://x/cover.jpg' });
  expect(await until(() => document.querySelector('#h .bg-layer.on .full'), 2000)).toBe(true);
  expect(appended.some(n => n.querySelector?.('img'))).toBe(false);
  expect(document.querySelector('#h .bg-layer.on .full').style.backgroundImage).toContain('cover.jpg');
});

test('the same broken file is not tried again on the next refresh', async () => {
  const bg = createBackgroundLayer(document.getElementById('h'));
  bg.show({ type: 'image', url: 'file:///bad.png' }, { fallbackCover: 'https://x/c1.jpg' });
  await wait(50);
  let probes = 0;
  globalThis.Image = class extends FakeImage { set src(v) { if (v.includes('bad')) probes++; super.src = v; } get src() { return super.src; } };
  bg.show({ type: 'cover', url: 'https://x/other.jpg' });
  await wait(30);
  bg.show({ type: 'image', url: 'file:///bad.png' }, { fallbackCover: 'https://x/c2.jpg' });
  await wait(50);
  expect(probes).toBe(0);
  expect(await until(() => document.querySelector('#h .bg-layer.on .full')?.style.backgroundImage.includes('c2.jpg'), 1000)).toBe(true);
});

test('a broken custom video never flashes either', async () => {
  const real = document.createElement.bind(document);
  const videos = [];
  document.createElement = tag => { const el = real(tag); if (tag === 'video') videos.push(el); return el; };
  try {
    const bg = createBackgroundLayer(document.getElementById('h'));
    bg.show({ type: 'video', url: 'file:///bad.mp4' }, { fallbackCover: 'https://x/cover.jpg' });
    await wait(10);
    videos.forEach(v => v.dispatchEvent(new Event('error')));
    expect(await until(() => document.querySelector('#h .bg-layer.on .full'), 2000)).toBe(true);
    expect(appended.some(n => n.querySelector?.('video'))).toBe(false);
  } finally { document.createElement = real; }
});

test('a good custom image still shows', async () => {
  const bg = createBackgroundLayer(document.getElementById('h'));
  bg.show({ type: 'image', url: 'file:///good.png' }, { fallbackCover: 'https://x/cover.jpg' });
  expect(await until(() => document.querySelector('#h .bg-layer.on img'), 2000)).toBe(true);
});
