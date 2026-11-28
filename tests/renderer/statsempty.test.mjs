// @vitest-environment jsdom
import { body, until, fakeAero } from './helpers.mjs';

test('with no history yet it explains how it fills up', async () => {
  localStorage.clear();
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  window.aero = fakeAero();
  await import('../../src/renderer/app.mjs');
  await until(() => document.getElementById('library').classList.contains('on'));
  document.getElementById('stats-btn').click();
  const s = document.getElementById('stats');
  expect(s.querySelector('.st-empty').hidden).toBe(false);
  expect(s.querySelector('.st-empty').textContent).toMatch(/30 seconds/);
}, 15000);
