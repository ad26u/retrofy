// @vitest-environment jsdom
import fs from 'node:fs';
import { body, until, fakeAero } from './helpers.mjs';
import { devicesFor } from '../../src/renderer/deck.mjs';

test('Y2K has only the Discman', () => {
  expect(devicesFor('y2k')).toEqual(['discman']);
});

test('Y2K uses the plain CD cases and chrome lyrics, no cartridges or green terminal', () => {
  const css = fs.readFileSync('src/renderer/styles/aero.css', 'utf8');
  expect(css).not.toMatch(/\[data-theme="y2k"\] \.cover\{/);
  const y = css.match(/\[data-theme="y2k"\] #lyrics\{[^}]*\}/)[0];
  expect(y).not.toMatch(/#39ff6a/);
  expect(y).toMatch(/linear-gradient\(180deg,#fbfcfe/);
});

test('switching to Y2K mounts the Discman and hides the player button', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  localStorage.clear();
  localStorage.setItem('aero.theme', 'y2k');
  window.aero = fakeAero();
  await import('../../src/renderer/app.mjs');
  expect(await until(() => document.getElementById('library').classList.contains('on'))).toBe(true);
  const deck = document.getElementById('deck');
  expect(deck.classList.contains('discman')).toBe(true);
  expect(document.getElementById('deck-btn').hidden).toBe(true);
}, 15000);
