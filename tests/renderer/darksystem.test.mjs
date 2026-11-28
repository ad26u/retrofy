// @vitest-environment jsdom
import { body, until, fakeAero } from './helpers.mjs';

test('with nothing saved, dark mode follows the Mac setting', async () => {
  localStorage.clear();
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  window.matchMedia = q => ({ matches: q.includes('dark'), media: q, addEventListener() {}, removeEventListener() {} });
  window.aero = fakeAero();
  await import('../../src/renderer/app.mjs');
  expect(await until(() => document.getElementById('library').classList.contains('on'))).toBe(true);
  expect(document.body.classList.contains('dark')).toBe(true);
}, 15000);
