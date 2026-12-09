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

test('with a real 3D player, the one in your hand stays hand-sized and goes into the seat, not over the player', async () => {
  const calls = [];
  await boot(calls);
  const { deck } = await import('../../src/renderer/deckController.mjs');
  const real = { realtime: deck.realtime, slotRect: deck.slotRect };
  deck.realtime = true;
  deck.slotRect = () => new DOMRect(560, 560, 60, 60);
  const el = document.getElementById('deck');
  el.getBoundingClientRect = () => ({ left: 400, right: 820, top: 400, bottom: 690, width: 420, height: 290 });
  const scene = document.getElementById('scene');
  ev('pointerdown', rec(0).querySelector('.face'), 100, 100);
  ev('pointermove', scene, 140, 140);
  const g = document.querySelector('#library .ghost');
  expect(parseFloat(g.style.width)).toBeLessThanOrEqual(150);
  ev('pointermove', scene, 590, 590);
  ev('pointerup', scene, 590, 590);
  expect(parseFloat(g.style.width)).toBe(60);              // it lands in the seat
  Object.assign(deck, real);
}, 20000);
