// @vitest-environment jsdom
import { body, trk, until, fakeAero } from './helpers.mjs';
import { soundFor } from '../../src/renderer/sounds.mjs';

test('each theme has its own sound for each moment', () => {
  expect(soundFor('aero', 'select')).toBe('bubble-blip');
  expect(soundFor('aero', 'load')).toBe('bubble-rise');
  expect(soundFor('aero', 'insert')).toBe('splash');
  expect(soundFor('psp', 'load')).toBe('cart-slide');
  expect(soundFor('xp', 'load')).toBe('tray-motor');
  expect(soundFor('xp', 'insert')).toBe('tray-thunk');
  expect(soundFor('ipod', 'select')).toBe('wheel-tick');
  expect(soundFor('y2k', 'insert')).toBe('snap');
  expect(soundFor('psp', 'button')).toBe('click');
  expect(soundFor('nope', 'select')).toBe('bubble-blip');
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
  const covers = document.querySelectorAll('#stack .cover');
  covers[1].click();
  expect(sfx.log).toContain('bubble-blip');
  covers[1].click();
  expect(await until(() => sfx.log.includes('splash'))).toBe(true);
  expect(sfx.log).toContain('bubble-rise');
  btn.click();
  expect(btn.textContent).toBe('Sound: Off');
  expect(localStorage.getItem('aero.sound')).toBe('off');
  sfx.log.length = 0;
  covers[2].click();
  expect(sfx.log).toEqual([]);
}, 20000);
