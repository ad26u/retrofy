// @vitest-environment jsdom
import fs from 'node:fs';
import { body, trk, until, fakeAero } from './helpers.mjs';
import { devicesFor } from '../../src/renderer/deck.mjs';
import { computeStackLayout } from '../../src/renderer/stack.mjs';

test('iPod has its own white player device', () => {
  expect(devicesFor('ipod')).toEqual(['player']);
});

test('flow layout: covers side by side, selected faces you, others turned, same height', () => {
  const l = computeStackLayout(10, 4, 'flow');
  expect(l[4].rotateY).toBe(0);
  expect(l[3].rotateY).toBeGreaterThan(30);
  expect(l[5].rotateY).toBeLessThan(-30);
  expect(l[3].left).toBeLessThan(l[4].left);
  expect(l[5].left).toBeGreaterThan(l[4].left);
  expect(l[6].left - l[5].left).toBeLessThan(l[5].left - l[4].left);
  expect(new Set(l.map(x => x.top)).size).toBe(1);
  expect(computeStackLayout(10, 4)[4].left).toBe(0);
});

test('iPod CSS: square whole covers with reflection, wheel device', () => {
  const css = fs.readFileSync('src/renderer/styles/aero.css', 'utf8');
  const c = css.match(/\[data-theme="ipod"\] \.cover\{[^}]*\}/)[0];
  const m = c.match(/background-size:(\d+)px (\d+)px/);
  expect(m[1]).toBe(m[2]);
  expect(c).toMatch(/box-reflect/);
  expect(css).toMatch(/\.deck\.player \.wheel\{/);
});

test('switching to iPod lays the covers out side by side and mounts the player', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  localStorage.clear();
  window.aero = fakeAero();
  window.aero.library.tracks = async () => ({ tracks: [trk('a'), trk('b'), trk('c')], nextOffset: null });
  await import('../../src/renderer/app.mjs');
  expect(await until(() => document.getElementById('library').classList.contains('on'))).toBe(true);
  for (let i = 0; i < 3; i++) document.getElementById('theme-btn').click();
  expect(document.body.dataset.theme).toBe('ipod');
  expect(document.getElementById('deck').classList.contains('player')).toBe(true);
  const covers = document.querySelectorAll('#stack .cover');
  const tx = c => /translate3d\(([-\d.]+)px/.exec(c.style.transform)?.[1];
  expect(await until(() => tx(covers[1]) !== tx(covers[0]))).toBe(true);
  expect(covers[1].style.transform).toMatch(/rotateY/);
}, 15000);
