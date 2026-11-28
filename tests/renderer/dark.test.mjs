// @vitest-environment jsdom
import fs from 'node:fs';
import { body, until, fakeAero } from './helpers.mjs';

const boot = async (pref = false) => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  window.matchMedia = q => ({ matches: q.includes('dark') && pref, media: q, addEventListener() {}, removeEventListener() {} });
  window.aero = fakeAero();
  await import('../../src/renderer/app.mjs');
  expect(await until(() => document.getElementById('library').classList.contains('on'))).toBe(true);
};

test('dark button turns dark mode on and off, remembers it, and D does the same', async () => {
  localStorage.clear();
  await boot(false);
  const btn = document.getElementById('dark-btn');
  expect(document.body.classList.contains('dark')).toBe(false);
  btn.click();
  expect(document.body.classList.contains('dark')).toBe(true);
  expect(btn.getAttribute('aria-pressed')).toBe('true');
  expect(localStorage.getItem('aero.dark')).toBe('on');
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'd', bubbles: true }));
  expect(document.body.classList.contains('dark')).toBe(false);
  expect(localStorage.getItem('aero.dark')).toBe('off');
}, 15000);

test('every theme has its own dark look', () => {
  const css = fs.readFileSync('src/renderer/styles/aero.css', 'utf8');
  for (const t of ['aero', 'psp', 'xp', 'ipod', 'y2k']) {
    expect(css).toMatch(new RegExp(`body\\.dark\\[data-theme="${t}"\\] \\.glass\\{`));
    expect(css).toMatch(new RegExp(`body\\.dark\\[data-theme="${t}"\\] #lyrics`));
  }
  expect(css).toMatch(/body\.dark \.bg-layer\{[^}]*filter:brightness/);
});
