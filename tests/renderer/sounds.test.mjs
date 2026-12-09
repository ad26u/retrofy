// @vitest-environment jsdom
import { body, trk, until, fakeAero, rec, clickFront, isFront } from './helpers.mjs';
import { soundFor } from '../../src/renderer/sounds.mjs';

test('each era has its own sounds, and flipping is a soft flick everywhere', () => {
  expect(soundFor('vinyls', 'select')).toBe('flick');
  expect(soundFor('vinyls', 'load')).toBe('sleeve-slide');
  expect(soundFor('vinyls', 'insert')).toBe('needle-drop');
  expect(soundFor('aero', 'insert')).toBe('splash');
  expect(soundFor('tokyo', 'load')).toBe('tray-motor');
  expect(soundFor('y2k', 'insert')).toBe('snap');
  expect(soundFor('ipod', 'select')).toBe('flick');
  expect(soundFor('nope', 'select')).toBe('flick');
});

test('selecting and playing make sounds; Sound: Off silences them and is remembered', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  localStorage.clear();
  const a = fakeAero();
  a.library.tracks = async () => ({ tracks: [trk('a'), trk('b'), trk('c')], nextOffset: null });
  window.aero = a;
  const { sfx } = await import('../../src/renderer/sounds.mjs');
  await import('../../src/renderer/app.mjs');
  expect(await until(() => document.getElementById('library').classList.contains('on'))).toBe(true);
  const btn = document.getElementById('sound-btn');
  expect(btn.textContent).toBe('Sound: On');
  sfx.log.length = 0;
  rec(1).querySelector('.face').click();
  expect(await until(() => sfx.log.includes('flick'))).toBe(true);
  expect(await until(() => isFront(1))).toBe(true);
  clickFront(1);
  expect(await until(() => sfx.log.includes('needle-drop'))).toBe(true);
  expect(sfx.log).toContain('sleeve-slide');
  btn.click();
  expect(btn.textContent).toBe('Sound: Off');
  expect(localStorage.getItem('aero.sound')).toBe('off');
  sfx.log.length = 0;
  rec(2).querySelector('.face').click();
  await new Promise(r => setTimeout(r, 300));
  expect(sfx.log).toEqual([]);
}, 20000);
