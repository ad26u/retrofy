// @vitest-environment jsdom
import fs from 'node:fs';
import { body, until, wait, fakeAero } from './helpers.mjs';

test('buttons sink when pressed and spring back with a small overshoot', () => {
  const css = fs.readFileSync('src/renderer/styles/aero.css', 'utf8');
  const active = css.match(/\.btn:active,\.cb:active,\.cb\.press[^{]*\{[^}]*\}/)?.[0] || '';
  const s = Number(active.match(/scale\(([\d.]+)\)/)?.[1]);
  expect(s).toBeGreaterThan(0.88); expect(s).toBeLessThan(0.97);
  expect(css).toMatch(/\.btn,\.cb\{transition:transform \.\d+s cubic-bezier\(\.34,1\.56,\.64,1\)/);
});

test('keyboard shortcuts press the on-screen button too, so you see it', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  localStorage.clear();
  window.aero = fakeAero();
  await import('../../src/renderer/app.mjs');
  expect(await until(() => document.getElementById('library').classList.contains('on'))).toBe(true);
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  expect(document.getElementById('p-next').classList.contains('press')).toBe(true);
  await wait(250);
  expect(document.getElementById('p-next').classList.contains('press')).toBe(false);
}, 15000);

test('each device takes the flying cover its own way, never a second insert', () => {
  const css = fs.readFileSync('src/renderer/styles/aero.css', 'utf8');
  expect(css).toMatch(/\.deck\.flying \.screen-art\{[^}]*opacity:0/);
  expect(css).toMatch(/\.deck\.orb\.flown \.cart\{display:none\}/);
  expect(css).toMatch(/\.deck\.handheld\.flying \.cart\{[^}]*transition:none[^}]*opacity:0/);
});
