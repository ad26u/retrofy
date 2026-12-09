// @vitest-environment jsdom
import fs from 'node:fs';
import { body, until, fakeAero } from './helpers.mjs';

test('focus mode: the shelf fades away, the player comes to the middle with its controls centred under it, the words on its right', () => {
  const css = fs.readFileSync('src/renderer/styles/app.css', 'utf8');
  const eras = fs.readFileSync('src/renderer/styles/eras.css', 'utf8');
  expect(css).toMatch(/body\.focus #library \.scene,[^{]*\{opacity:0/);
  expect(eras).toMatch(/body\.focus\[data-theme\] #library \.dock \.deck\{[^}]*left:50%;top:42%;transform:translate\(-50%,-50%\)/);
  expect(eras).toMatch(/body\.focus\[data-theme\] #library \.dock \.ctls\{position:fixed;left:50%;[^}]*transform:translateX\(-50%\)/);
  expect(eras).toMatch(/:has\(#lyrics:not\(\[hidden\]\)\) \.dock \.deck,[^{]*\.dock \.ctls\{left:27%\}/);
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

test('clicking the player opens focus mode; in focus a click on the player never leaves it by mistake; the leave button does', async () => {
  document.body.classList.remove('focus');
  const deck = document.getElementById('deck');
  expect(deck.getAttribute('role')).toBe('button');
  deck.click();
  expect(document.body.classList.contains('focus')).toBe(true);
  deck.click();
  expect(document.body.classList.contains('focus')).toBe(true);
  const leave = document.getElementById('focus-exit');
  expect(leave.textContent).toMatch(/Esc/);
  leave.click();
  expect(document.body.classList.contains('focus')).toBe(false);
});
