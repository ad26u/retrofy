// @vitest-environment jsdom
import { createStack, computeStackLayout } from '../../src/renderer/stack.mjs';
import { trk, wait, until } from './helpers.mjs';

const ty = c => Number(/translate3d\([-\d.]+px, ([-\d.]+)px/.exec(c.style.transform)?.[1]);
let el, api;
beforeEach(() => {
  globalThis.requestAnimationFrame = cb => setTimeout(() => cb(performance.now()), 16);
  globalThis.cancelAnimationFrame = id => clearTimeout(id);
  document.body.innerHTML = '<div id="s"></div>';
  el = document.getElementById('s');
  api = createStack(el, { onSelect() {}, onActivate() {}, onNearEnd() {} });
  api.setItems(Array.from({ length: 12 }, (_, i) => trk('t' + i)));
});

test('covers move with transform only (no layout "top" animation)', async () => {
  api.select(5);
  await wait(60);
  for (const c of el.querySelectorAll('.cover')) expect(c.style.top === '' || c.style.top === '0px').toBe(true);
  expect(el.querySelectorAll('.cover')[5].style.transform).toMatch(/^translate3d\(/);
});

test('covers glide to their place with a spring (in between mid-way, exact at the end)', async () => {
  const target = computeStackLayout(12, 5)[5].top;
  const start = computeStackLayout(12, 0)[5].top;
  api.select(5);
  await wait(70);
  const mid = ty(el.querySelectorAll('.cover')[5]);
  expect(mid).not.toBeCloseTo(start, 0);
  expect(mid).not.toBeCloseTo(target, 0);
  expect(await until(() => Math.abs(ty(el.querySelectorAll('.cover')[5]) - target) < 0.1, 3000)).toBe(true);
});

test('first layout after setItems is placed instantly, not animated from zero', () => {
  const target = computeStackLayout(12, 0)[3].top;
  expect(ty(el.querySelectorAll('.cover')[3])).toBeCloseTo(target, 1);
});

const wheel = dy => el.dispatchEvent(Object.assign(new Event('wheel', { cancelable: true }), { deltaY: dy, deltaMode: 0 }));

test('trackpad: tiny scroll deltas add up instead of each one jumping a case', async () => {
  wheel(4); wheel(4); wheel(4);
  expect(api.selected).toBe(0);
  for (let i = 0; i < 12; i++) wheel(5);
  expect(api.selected).toBe(1);
});

test('mouse wheel notch still moves exactly one case', async () => {
  wheel(100);
  expect(api.selected).toBe(1);
  await wait(60);
  wheel(-100);
  expect(api.selected).toBe(0);
});

test('changing scroll direction drops the leftover so it feels direct', async () => {
  api.select(5);
  for (let i = 0; i < 10; i++) wheel(5);
  wheel(-30);
  wheel(-30);
  expect(api.selected).toBe(4);
});
