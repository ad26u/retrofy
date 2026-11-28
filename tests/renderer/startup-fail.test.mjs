// @vitest-environment jsdom
import { body, until, fakeAero } from './helpers.mjs';

test('library load failure at startup shows a Try again message', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  let fail = true;
  const a = fakeAero();
  a.library.sources = async () => (fail ? { error: 'SPOTIFY', message: 'offline' } : [{ kind: 'liked', id: 'liked', uri: null, name: 'Liked Songs', imageUrl: null, listable: true }]);
  window.aero = a;
  await import('../../src/renderer/app.mjs');
  expect(await until(() => !document.getElementById('overlay').hidden)).toBe(true);
  expect(document.getElementById('overlay').textContent).toMatch(/Try again/);
  fail = false;
  document.querySelector('#overlay .btn').click();
  expect(await until(() => document.getElementById('library').classList.contains('on'))).toBe(true);
}, 15000);
