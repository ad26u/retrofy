// @vitest-environment jsdom
import { body, trk, until, fakeAero, rec, clickFront, isFront } from './helpers.mjs';

const ev = (type, target, x, y) => target.dispatchEvent(Object.assign(new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX: x, clientY: y }), { pointerId: 1 }));

async function boot(calls) {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  localStorage.clear();
  const a = fakeAero();
  a.library.tracks = async () => ({ tracks: [trk('a'), trk('b'), trk('c')], nextOffset: null });
  a.player.play = async (...args) => { calls.push(args); return true; };
  window.aero = a;
  await import('../../src/renderer/app.mjs');
  expect(await until(() => document.getElementById('library').classList.contains('on'))).toBe(true);
}

test('a plain click on the one in front sends it to the player', async () => {
  const calls = [];
  await boot(calls);
  clickFront(0);
  expect(document.getElementById('deck').classList.contains('has-disc')).toBe(true);
  expect(await until(() => calls.length === 1)).toBe(true);
  expect(calls[0][1].id).toBe('a');
}, 20000);
