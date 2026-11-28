// @vitest-environment jsdom
import fs from 'node:fs';
import { body, until, fakeAero } from './helpers.mjs';
import { devicesFor } from '../../src/renderer/deck.mjs';

test('each theme has its own devices', () => {
  expect(devicesFor('aero')).toEqual(['orb']);
  expect(devicesFor('psp')).toEqual(['handheld']);
  expect(devicesFor('unknown')).toEqual(['orb']);
});

test('PSP theme styles cases as slim game cases and has a handheld device', () => {
  const css = fs.readFileSync('src/renderer/styles/aero.css', 'utf8');
  expect(css).toMatch(/\[data-theme="psp"\] \.cover\{[^}]*height:/);
  expect(css).toMatch(/\.deck\.handheld \.body\{/);
  expect(css).toMatch(/\.deck\.handheld \.cart\{/);
  expect(css).toMatch(/\.deck\.handheld\.open \.cart\{/);
});

test('switching to PSP puts the handheld in, and back to Aero brings the orb back', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  localStorage.clear();
  window.aero = fakeAero();
  await import('../../src/renderer/app.mjs');
  expect(await until(() => document.getElementById('library').classList.contains('on'))).toBe(true);
  const deck = document.getElementById('deck');
  expect(deck.classList.contains('orb')).toBe(true);
  document.getElementById('theme-btn').click();
  expect(document.body.dataset.theme).toBe('psp');
  expect(deck.classList.contains('handheld')).toBe(true);
  expect(document.getElementById('deck-btn').hidden).toBe(true);
  expect(deck.querySelector('.screen-art')).not.toBeNull();
  for (let i = 0; i < 4; i++) document.getElementById('theme-btn').click();
  expect(document.body.dataset.theme).toBe('aero');
  expect(deck.classList.contains('orb')).toBe(true);
  expect(document.getElementById('deck-btn').hidden).toBe(true);
}, 15000);

test('every case shows the whole cover as a square (no crop, no stretch)', () => {
  const css = fs.readFileSync('src/renderer/styles/aero.css', 'utf8');
  const sq = rule => {
    const m = rule.match(/background-size:(\d+)px (\d+)px/);
    expect(m, rule.slice(0, 60)).not.toBeNull();
    expect(m[1]).toBe(m[2]);
    return Number(m[1]);
  };
  const base = css.match(/\n\.cover\{[^}]*\}/)[0];
  sq(base);
  const psp = css.match(/\[data-theme="psp"\] \.cover\{[^}]*\}/)[0];
  expect(sq(psp)).toBeGreaterThanOrEqual(190);
  expect(Number(psp.match(/width:(\d+)px/)[1])).toBeGreaterThanOrEqual(200);
});
