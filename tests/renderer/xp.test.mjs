// @vitest-environment jsdom
import fs from 'node:fs';
import { body, until, fakeAero } from './helpers.mjs';
import { devicesFor } from '../../src/renderer/deck.mjs';

test('XP has its own desktop PC device', () => {
  expect(devicesFor('xp')).toEqual(['pc']);
});

test('XP world CSS: slim cases with square cover, PC drive tray, media window with visualiser', () => {
  const css = fs.readFileSync('src/renderer/styles/aero.css', 'utf8');
  const xp = css.match(/\[data-theme="xp"\] \.cover\{[^}]*\}/)[0];
  const m = xp.match(/background-size:(\d+)px (\d+)px/);
  expect(m[1]).toBe(m[2]);
  expect(Number(m[1])).toBeGreaterThanOrEqual(190);
  expect(css).toMatch(/\.deck\.pc \.mwin\{/);
  expect(css).toMatch(/\.deck\.pc\.open \.tray\{/);
  expect(css).toMatch(/\.deck\.pc\.playing \.viz i\{/);
});

test('switching to XP mounts the PC with a 12-bar visualiser', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  localStorage.clear();
  localStorage.setItem('aero.theme', 'xp');
  window.aero = fakeAero();
  await import('../../src/renderer/app.mjs');
  expect(await until(() => document.getElementById('library').classList.contains('on'))).toBe(true);
  const deck = document.getElementById('deck');
  expect(deck.classList.contains('pc')).toBe(true);
  expect(deck.querySelectorAll('.viz i')).toHaveLength(12);
  expect(deck.querySelector('.mwin .screen-art')).not.toBeNull();
  expect(document.getElementById('deck-btn').hidden).toBe(true);
}, 15000);
