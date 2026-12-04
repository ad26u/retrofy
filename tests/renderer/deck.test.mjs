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

test('picking up the record in front and dropping it on the turntable plays it', async () => {
  const calls = [];
  await boot(calls);
  const deck = document.getElementById('deck');
  deck.getBoundingClientRect = () => ({ left: 500, right: 700, top: 500, bottom: 700, width: 200, height: 200, x: 500, y: 500 });
  rec(2).querySelector('.face').click();
  expect(await until(() => isFront(2))).toBe(true);
  const scene = document.getElementById('scene');
  ev('pointerdown', rec(2).querySelector('.face'), 100, 100);
  ev('pointermove', scene, 140, 140);
  expect(document.querySelector('#library .ghost')).toBeTruthy();       // the record follows your hand
  expect(document.getElementById('library').classList.contains('dragging')).toBe(true);
  ev('pointermove', scene, 600, 600);
  expect(deck.classList.contains('hot')).toBe(true);                      // the player lights up under it
  ev('pointerup', scene, 600, 600);
  expect(await until(() => calls.length === 1)).toBe(true);
  expect(calls[0][1].id).toBe('c');
  expect(document.querySelector('#deck .slot .disc')).toBeTruthy();       // it sits on the platter
  expect(await until(() => deck.classList.contains('playing'))).toBe(true);
  expect(deck.classList.contains('open')).toBe(false);
}, 20000);
