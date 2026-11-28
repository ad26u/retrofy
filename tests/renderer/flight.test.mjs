// @vitest-environment jsdom
import { flyCover, deckTargetRect } from '../../src/renderer/flight.mjs';
import { wait, until } from './helpers.mjs';

const from = { left: 100, top: 300, width: 200, height: 200 };
const to = { left: 900, top: 100, width: 100, height: 100 };
const pos = el => { const m = /translate3d\(([-\d.]+)px, ([-\d.]+)px, 0(?:px)?\) scale\(([-\d.]+)\)/.exec(el.style.transform); return m && m.slice(1).map(Number); };

beforeEach(() => {
  document.body.innerHTML = '';
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  window.matchMedia = q => ({ matches: false, media: q });
});

test('a copy of the cover lifts off where the case is, then lands on the device and goes away', async () => {
  const done = flyCover(from, to, 'https://x/a.jpg');
  const g = document.querySelector('.flight');
  expect(g).not.toBeNull();
  expect(g.style.backgroundImage).toContain('https://x/a.jpg');
  expect(g.style.width).toBe('200px');
  expect(pos(g)).toEqual([100, 300, 1]);
  await wait(120);
  const [mx, my] = pos(g);
  expect(mx).toBeGreaterThan(100); expect(mx).toBeLessThan(900);
  expect(my).toBeLessThan(300);
  expect(await until(() => { const p = pos(g); return p && Math.abs(p[0] - 850) < 2 && Math.abs(p[1] - 50) < 2 && Math.abs(p[2] - 0.5) < 0.02; }, 2000)).toBe(true);
  await done;
  expect(document.querySelector('.flight')).toBeNull();
});

test('reduce-motion users get no flight', async () => {
  window.matchMedia = q => ({ matches: q.includes('reduce'), media: q });
  await flyCover(from, to, 'https://x/a.jpg');
  expect(document.querySelector('.flight')).toBeNull();
});

test('no source or target means nothing to fly', async () => {
  await flyCover(null, to, 'x');
  await flyCover(from, null, 'x');
  expect(document.querySelector('.flight')).toBeNull();
});

test('target is the device part that shows the art (screen first, then the disc well)', () => {
  document.body.innerHTML = '<div id="d"><div class="body"><div class="slot"></div><div class="screen-art"></div></div></div>';
  const d = document.getElementById('d');
  const r = (el, w) => { el.getBoundingClientRect = () => ({ left: 1, top: 2, width: w, height: w }); };
  r(d.querySelector('.body'), 300); r(d.querySelector('.slot'), 120); r(d.querySelector('.screen-art'), 0);
  expect(deckTargetRect(d).width).toBe(120);
  r(d.querySelector('.screen-art'), 80);
  expect(deckTargetRect(d).width).toBe(80);
});

test('onLand fires when the copy touches down (before it fades), so the device can take over', async () => {
  let landedAt = 0, doneAt = 0;
  const done = flyCover(from, to, 'u', { onLand: () => { landedAt = performance.now(); } }).then(() => { doneAt = performance.now(); });
  await done;
  expect(landedAt).toBeGreaterThan(0);
  expect(landedAt).toBeLessThan(doneAt);
});

test('the copy reshapes to the target (e.g. a round UMD disc)', async () => {
  flyCover(from, to, 'u', { radius: 6, toRadius: '50%' });
  const g = document.querySelector('.flight');
  expect(g.style.borderRadius).toBe('6px');
  await wait(60);
  expect(g.style.borderRadius).toBe('50%');
});

test('PSP aims at the UMD disc above the handheld, others at the screen', () => {
  document.body.innerHTML = '<div id="d"><div class="cart"><div class="slot"></div></div><div class="screen-art"></div></div>';
  const d = document.getElementById('d');
  d.querySelector('.cart .slot').getBoundingClientRect = () => ({ left: 0, top: 0, width: 60, height: 60 });
  d.querySelector('.screen-art').getBoundingClientRect = () => ({ left: 0, top: 0, width: 180, height: 108 });
  expect(deckTargetRect(d, 'handheld').width).toBe(60);
  expect(deckTargetRect(d, 'player').width).toBe(180);
});
