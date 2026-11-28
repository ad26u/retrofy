// @vitest-environment jsdom
import fs from 'node:fs';
import { body, until, fakeAero } from './helpers.mjs';
import { timeOfDay } from '../../src/renderer/ambient.mjs';

test('hours map to dawn, day, sunset, night', () => {
  expect(timeOfDay(5)).toBe('dawn');
  expect(timeOfDay(6)).toBe('dawn');
  expect(timeOfDay(7)).toBe('day');
  expect(timeOfDay(16)).toBe('day');
  expect(timeOfDay(17)).toBe('sunset');
  expect(timeOfDay(18)).toBe('sunset');
  expect(timeOfDay(19)).toBe('night');
  expect(timeOfDay(0)).toBe('night');
  expect(timeOfDay(4)).toBe('night');
});

test('CSS tints every time but day, night has twinkling stars, aero sky follows', () => {
  const css = fs.readFileSync('src/renderer/styles/aero.css', 'utf8');
  for (const t of ['dawn', 'sunset', 'night']) expect(css).toContain(`body[data-time="${t}"] #ambient`);
  expect(css).toMatch(/body\[data-time="night"\] #ambient:before\{[^}]*animation:twinkle/);
  expect(css).toMatch(/body\[data-time="night"\]\[data-theme="aero"\] \.sky\{/);
});

test('app sets the time of day on start', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  window.aero = fakeAero();
  await import('../../src/renderer/app.mjs');
  expect(await until(() => document.getElementById('library').classList.contains('on'))).toBe(true);
  expect(document.getElementById('ambient')).not.toBeNull();
  expect(document.body.dataset.time).toBe(timeOfDay(new Date().getHours()));
}, 15000);
