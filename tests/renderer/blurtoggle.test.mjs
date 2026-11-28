// @vitest-environment jsdom
import { body, until, fakeAero } from './helpers.mjs';

test('blur toggle turns the background blur off and on, and remembers it', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  localStorage.clear();
  window.aero = fakeAero();
  await import('../../src/renderer/app.mjs');
  expect(await until(() => document.getElementById('library').classList.contains('on'))).toBe(true);
  const btn = document.getElementById('blur-btn');
  expect(document.body.classList.contains('no-blur')).toBe(false);
  expect(btn.textContent).toMatch(/Blur: On/);
  btn.click();
  expect(document.body.classList.contains('no-blur')).toBe(true);
  expect(btn.textContent).toMatch(/Blur: Off/);
  expect(localStorage.getItem('aero.blur')).toBe('off');
  btn.click();
  expect(document.body.classList.contains('no-blur')).toBe(false);
  expect(localStorage.getItem('aero.blur')).toBe('on');
}, 15000);
