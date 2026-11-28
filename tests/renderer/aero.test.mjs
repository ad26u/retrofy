// @vitest-environment jsdom
import fs from 'node:fs';
import { body, trk, until, fakeAero } from './helpers.mjs';
import { computeStackLayout } from '../../src/renderer/stack.mjs';

test('float layout: selected bubble is biggest in the middle, others smaller and zig-zag', () => {
  const l = computeStackLayout(10, 4, 'float');
  expect(l[4].scale).toBeGreaterThan(l[3].scale);
  expect(l[3].scale).toBeGreaterThan(l[2].scale);
  expect(l[3].top).toBeLessThan(l[4].top);
  expect(l[5].top).toBeGreaterThan(l[4].top);
  expect(l[3].left).not.toBe(l[2].left);
  expect(l[4].rotateX).toBe(0);
  expect(l[9].visible).toBe(false);
});

test('Aero CSS: round glass bubbles holding the whole square cover, glass orb device with water', () => {
  const css = fs.readFileSync('src/renderer/styles/aero.css', 'utf8');
  const c = css.match(/\[data-theme="aero"\] \.cover\{[^}]*\}/)[0];
  expect(c).toMatch(/border-radius:50%/);
  const m = c.match(/background-size:(\d+)px (\d+)px/);
  expect(m[1]).toBe(m[2]);
  const w = Number(c.match(/width:(\d+)px/)[1]);
  expect(Number(m[1]) * Math.SQRT2).toBeLessThanOrEqual(w + 1);
  expect(css).toMatch(/\.deck\.orb \.water\{/);
  expect(css).toMatch(/\.deck\.orb\.open \.cart\{/);
});

test('Aero mounts the orb and floats the songs as bubbles', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  localStorage.clear();
  window.aero = fakeAero();
  window.aero.library.tracks = async () => ({ tracks: [trk('a'), trk('b'), trk('c')], nextOffset: null });
  await import('../../src/renderer/app.mjs');
  expect(await until(() => document.getElementById('library').classList.contains('on'))).toBe(true);
  const deck = document.getElementById('deck');
  expect(deck.classList.contains('orb')).toBe(true);
  expect(deck.querySelector('.water')).not.toBeNull();
  expect(document.getElementById('deck-btn').hidden).toBe(true);
  const covers = document.querySelectorAll('#stack .cover');
  const tx = c => /translate3d\(([-\d.]+)px/.exec(c.style.transform)?.[1];
  expect(await until(() => tx(covers[1]) !== tx(covers[0]))).toBe(true);
}, 15000);
