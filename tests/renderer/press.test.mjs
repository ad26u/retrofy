// @vitest-environment jsdom
import fs from 'node:fs';
import { body, until, wait, fakeAero } from './helpers.mjs';

test('buttons sink when pressed and spring back with a small overshoot', () => {
  const css = fs.readFileSync('src/renderer/styles/app.css', 'utf8');
  const active = css.match(/\.btn:active,\.btn\.press\{[^}]*\}/)?.[0] || '';
  const s = Number(active.match(/scale\(([\d.]+)\)/)?.[1]);
  expect(s).toBeGreaterThan(0.88); expect(s).toBeLessThan(0.97);
  expect(css).toMatch(/\.btn\{[^}]*transition:transform \.\d+s cubic-bezier\(\.34,1\.56,\.64,1\)/);
  expect(css).toMatch(/#library \.ctl:active,#library \.ctl\.press\{transform:scale\(\.94\)/);
});

test('keyboard shortcuts press the on-screen button too, so you see it', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  localStorage.clear();
  window.aero = fakeAero();
  await import('../../src/renderer/app.mjs');
  expect(await until(() => document.getElementById('library').classList.contains('on'))).toBe(true);
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'n', bubbles: true }));
  expect(document.getElementById('p-next').classList.contains('press')).toBe(true);
  await wait(250);
  expect(document.getElementById('p-next').classList.contains('press')).toBe(false);
}, 15000);

test('the device hides its own copy while the media is flying in, so it is inserted once', () => {
  const css = fs.readFileSync('src/renderer/styles/app.css', 'utf8');
  expect(css).toMatch(/#library \.deck\.flying \.slot\{opacity:0!important\}/);
  expect(css).toMatch(/#library \.deck\.has-disc \.slot\{opacity:1\}/);
});
