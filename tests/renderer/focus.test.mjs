// @vitest-environment jsdom
import fs from 'node:fs';
import { body, until, fakeAero } from './helpers.mjs';

test('focus CSS hides the library and centres the device', () => {
  const css = fs.readFileSync('src/renderer/styles/aero.css', 'utf8');
  expect(css).toMatch(/body\.focus #stack,body\.focus #shelf,body\.focus \.hint/);
  expect(css).toMatch(/body\.focus \.deck\{[^}]*left:50%/);
  expect(css).toMatch(/body\.focus \.panel\{/);
});

test('Focus button, F and Escape toggle focus mode; F is ignored while typing', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  window.aero = fakeAero();
  await import('../../src/renderer/app.mjs');
  expect(await until(() => document.getElementById('library').classList.contains('on'))).toBe(true);
  const btn = document.getElementById('focus-btn');
  btn.click();
  expect(document.body.classList.contains('focus')).toBe(true);
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  expect(document.body.classList.contains('focus')).toBe(false);
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'f' }));
  expect(document.body.classList.contains('focus')).toBe(true);
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'f' }));
  expect(document.body.classList.contains('focus')).toBe(false);
  const search = document.getElementById('search-input');
  search.focus();
  search.dispatchEvent(new KeyboardEvent('keydown', { key: 'f', bubbles: true }));
  expect(document.body.classList.contains('focus')).toBe(false);
}, 15000);

test('clicking the player toggles focus mode', async () => {
  document.body.classList.remove('focus');
  const deck = document.getElementById('deck');
  expect(deck.getAttribute('role')).toBe('button');
  deck.click();
  expect(document.body.classList.contains('focus')).toBe(true);
  deck.click();
  expect(document.body.classList.contains('focus')).toBe(false);
});
