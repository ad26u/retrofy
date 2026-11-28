// @vitest-environment jsdom
import fs from 'node:fs';
import { body, until, wait, fakeAero } from './helpers.mjs';

test('top bar is hidden by default and slides in on hover, focus or peek', () => {
  const css = fs.readFileSync('src/renderer/styles/aero.css', 'utf8');
  expect(css).toMatch(/\.taskbar\{[^}]*transform:translateY\(-100%\)/);
  expect(css).toMatch(/\.taskbar:focus-within/);
  expect(css).toMatch(/body\.bar-peek \.taskbar/);
  expect(css).toMatch(/#bar-zone\{/);
});

test('hover zone shows the bar; leaving hides it unless typing in it', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  localStorage.clear();
  window.aero = fakeAero();
  await import('../../src/renderer/app.mjs');
  expect(await until(() => document.getElementById('library').classList.contains('on'))).toBe(true);
  await wait(2300);
  expect(document.body.classList.contains('bar-peek')).toBe(false);
  document.getElementById('bar-zone').dispatchEvent(new Event('mouseenter'));
  expect(document.body.classList.contains('bar-peek')).toBe(true);
  const bar = document.querySelector('#library .taskbar');
  bar.dispatchEvent(new Event('mouseleave'));
  expect(document.body.classList.contains('bar-peek')).toBe(false);
  document.getElementById('bar-zone').dispatchEvent(new Event('mouseenter'));
  document.getElementById('search-input').focus();
  bar.dispatchEvent(new Event('mouseleave'));
  expect(document.body.classList.contains('bar-peek')).toBe(true);
}, 20000);

test('bar buttons never wrap onto two lines', () => {
  const css = fs.readFileSync('src/renderer/styles/aero.css', 'utf8');
  expect(css).toMatch(/\.small-btn\{[^}]*white-space:nowrap/);
});
