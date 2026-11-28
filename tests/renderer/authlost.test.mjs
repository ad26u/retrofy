// @vitest-environment jsdom
import { body, wait, until, fakeAero } from './helpers.mjs';

test('auth lost goes to the connect screen once and stops polling', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  let polls = 0; let lost = false;
  const a = fakeAero();
  a.auth.status = async () => (lost ? 'needs-login' : 'ready');
  a.player.state = async () => { polls++; if (polls >= 2) { lost = true; return { error: 'AUTH_LOST', message: 'x' }; } return null; };
  window.aero = a;
  await import('../../src/renderer/app.mjs');
  expect(await until(() => document.getElementById('connect').classList.contains('on'), 8000)).toBe(true);
  const after = polls;
  await wait(3500);
  expect(polls).toBe(after);
  expect(document.getElementById('overlay').hidden).toBe(true);
  expect(document.getElementById('connect-login').hidden).toBe(false);
}, 20000);
