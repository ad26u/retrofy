// @vitest-environment jsdom
import { body, trk, until, fakeAero } from './helpers.mjs';

test('moving the mouse over the shelf never flips it; only wheel, arrows or a click do', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  localStorage.clear();
  const a = fakeAero();
  a.library.tracks = async () => ({ tracks: 'abcdefghij'.split('').map(c => trk(c)), nextOffset: null });
  window.aero = a;
  await import('../../src/renderer/app.mjs');
  expect(await until(() => document.getElementById('library').classList.contains('on'))).toBe(true);
  document.querySelector('#rig2 .lip').getBoundingClientRect = () => ({ left: 0, right: 1280, top: 300, bottom: 480, width: 1280, height: 180 });
  const lib = document.getElementById('library');
  for (const x of [50, 300, 700, 1100, 1250]) lib.dispatchEvent(new MouseEvent('pointermove', { bubbles: true, clientX: x, clientY: 250 }));
  await new Promise(r => setTimeout(r, 200));
  expect(document.getElementById('sel-title').textContent).toBe('Song a');
  document.querySelector('#recs .rec[data-i="3"] .face').click();
  expect(document.getElementById('sel-title').textContent).toBe('Song d');
}, 15000);
