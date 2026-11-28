// @vitest-environment jsdom
import fs from 'node:fs';
import { body, until, fakeAero } from './helpers.mjs';
import { THEMES, THEME_NAMES, nextTheme } from '../../src/renderer/theme.mjs';

test('five themes cycle in order and unknown falls back to aero', () => {
  expect(THEMES).toEqual(['aero', 'psp', 'xp', 'ipod', 'y2k']);
  expect(THEME_NAMES).toMatchObject({ aero: 'Aero', psp: 'PSP', xp: 'XP', ipod: 'iPod', y2k: 'Y2K' });
  expect(nextTheme('aero')).toBe('psp');
  expect(nextTheme('y2k')).toBe('aero');
  expect(nextTheme('x')).toBe('aero');
});

test('every non-default theme styles the shared pieces', () => {
  const css = fs.readFileSync('src/renderer/styles/aero.css', 'utf8');
  for (const t of ['psp', 'xp', 'ipod', 'y2k']) {
    for (const sel of ['.sky', '.glass', '.btn', '.cb', '.glass-bar', '.aero-input']) {
      expect(css, `${t} ${sel}`).toContain(`[data-theme="${t}"] ${sel}`);
    }
  }
});

test('theme button switches the whole app, is announced, and is remembered', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  localStorage.clear();
  window.aero = fakeAero();
  await import('../../src/renderer/app.mjs');
  expect(await until(() => document.getElementById('library').classList.contains('on'))).toBe(true);
  const btn = document.getElementById('theme-btn');
  expect(document.body.dataset.theme).toBe('aero');
  expect(btn.textContent).toBe('Theme: Aero');
  expect(btn.getAttribute('role')).toBe('button');
  btn.click();
  expect(document.body.dataset.theme).toBe('psp');
  expect(btn.textContent).toBe('Theme: PSP');
  expect(localStorage.getItem('aero.theme')).toBe('psp');
}, 15000);
