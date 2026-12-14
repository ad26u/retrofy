// @vitest-environment jsdom
import { body, until, fakeAero } from './helpers.mjs';
import { THEMES, THEME_NAMES, nextTheme } from '../../src/renderer/theme.mjs';
import { devicesFor } from '../../src/renderer/deck.mjs';

test('five eras cycle in order, PSP is gone, unknown falls back to Vinyls', () => {
  expect(THEMES).toEqual(['vinyls', 'y2k', 'aero', 'tokyo', 'ipod']);
  expect(THEME_NAMES.tokyo).toBe('Tokyo');
  expect(nextTheme('xp')).toBe('vinyls');   // XP is gone; an old saved choice falls back
  expect(THEME_NAMES).toEqual({ vinyls: 'Vinyls', y2k: 'Y2K', aero: 'Aero', tokyo: 'Tokyo', ipod: 'iPod' });
  expect(nextTheme('vinyls')).toBe('y2k');
  expect(nextTheme('ipod')).toBe('vinyls');
  expect(nextTheme('psp')).toBe('vinyls');
});

test('each era has its own device', () => {
  expect(['vinyls', 'y2k', 'aero', 'tokyo', 'ipod'].map(t => devicesFor(t)[0])).toEqual(['turntable', 'tapedeck', 'cdplayer', 'minidisc', 'dock']);
  expect(devicesFor('psp')).toEqual(['turntable']);
});

test('theme button switches the whole app, is announced, and is remembered', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  localStorage.clear();
  window.aero = fakeAero();
  await import('../../src/renderer/app.mjs');
  expect(await until(() => document.getElementById('library').classList.contains('on'))).toBe(true);
  const btn = document.getElementById('theme-btn');
  expect(document.body.dataset.theme).toBe('vinyls');
  expect(btn.textContent).toBe('Theme: Vinyls');
  expect(btn.getAttribute('role')).toBe('button');
  // the button opens a list of every era to pick from (no clicking through them one by one)
  btn.click();
  const menu = document.getElementById('theme-menu');
  expect(menu.hidden).toBe(false);
  expect(btn.getAttribute('aria-expanded')).toBe('true');
  const items = [...menu.querySelectorAll('[role="menuitemradio"]')];
  expect(items.map(i => i.dataset.theme)).toEqual(['vinyls', 'y2k', 'aero', 'tokyo', 'ipod']);
  expect(items[0].getAttribute('aria-checked')).toBe('true');
  expect(document.body.dataset.theme).toBe('vinyls');           // opening the list changes nothing yet
  items[3].click();
  expect(document.body.dataset.theme).toBe('tokyo');
  expect(menu.hidden).toBe(true);
  btn.click(); expect(menu.hidden).toBe(false);
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  expect(menu.hidden).toBe(true);
  btn.click(); document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));   // a click elsewhere closes it
  expect(menu.hidden).toBe(true);
  btn.click();
  menu.querySelector('[data-theme="y2k"]').click();
  expect(document.body.dataset.theme).toBe('y2k');
  expect(btn.textContent).toBe('Theme: Y2K');
  expect(localStorage.getItem('aero.theme')).toBe('y2k');
  expect(document.getElementById('deck').classList.contains('dev-tapedeck')).toBe(true);
  expect(document.getElementById('deck').querySelector('.slot')).toBeTruthy();
}, 15000);
