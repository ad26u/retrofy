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

test('dropping it anywhere else puts it back on the shelf', async () => {
  const calls = [];
  await boot(calls);
  const deck = document.getElementById('deck');
  deck.getBoundingClientRect = () => ({ left: 500, right: 700, top: 500, bottom: 700, width: 200, height: 200 });
  const scene = document.getElementById('scene');
  ev('pointerdown', rec(0).querySelector('.face'), 100, 100);
  ev('pointermove', scene, 140, 140);
  ev('pointerup', scene, 140, 140);
  await new Promise(r => setTimeout(r, 900));
  expect(calls).toHaveLength(0);
  expect(document.querySelector('#library .ghost')).toBeNull();
}, 20000);

