// @vitest-environment jsdom
import fs from 'node:fs';
import { body, until, fakeAero } from './helpers.mjs';

test('focus mode blurs the shelf back and brings the player and the words forward', () => {
  const css = fs.readFileSync('src/renderer/styles/app.css', 'utf8');
  expect(css).toMatch(/body\.focus #library \.scene\{filter:blur/);
  expect(css).toMatch(/body\.focus #library \.top,body\.focus #library \.now,body\.focus #library \.dig/);
  expect(css).toMatch(/body\.focus #lyrics\{/);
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
