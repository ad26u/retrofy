// @vitest-environment jsdom
import { body, trk, until, fakeAero } from './helpers.mjs';

const key = (k, target = document) => target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));

test('keyboard shortcuts drive the player and the list, and are ignored while typing', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  localStorage.clear();
  const calls = { next: 0, previous: 0, play: [] };
  const a = fakeAero();
  a.library.tracks = async () => ({ tracks: [trk('a'), trk('b'), trk('c')], nextOffset: null });
  a.player.next = async () => { calls.next++; return true; };
  a.player.previous = async () => { calls.previous++; return true; };
  a.player.play = async (...args) => { calls.play.push(args); return true; };
  window.aero = a;
  await import('../../src/renderer/app.mjs');
  expect(await until(() => document.getElementById('library').classList.contains('on'))).toBe(true);

  key('ArrowDown');
  expect(document.getElementById('sel-title').textContent).toBe('Song b');
  key('ArrowUp');
  expect(document.getElementById('sel-title').textContent).toBe('Song a');
  key('ArrowRight');
  expect(document.getElementById('sel-title').textContent).toBe('Song b');
  key('ArrowLeft');
  expect(document.getElementById('sel-title').textContent).toBe('Song a');
  key('n');
  key('p');
  expect(await until(() => calls.next === 1 && calls.previous === 1)).toBe(true);
  key('Enter');
  expect(await until(() => calls.play.length === 1)).toBe(true);
  expect(calls.play[0][1].id).toBe('a');

  const theme = document.body.dataset.theme;
  key('t');
  expect(document.body.dataset.theme).not.toBe(theme);

  key('?');
  expect(document.getElementById('overlay').hidden).toBe(false);
  expect(document.getElementById('overlay').textContent).toMatch(/Space/);
  document.querySelector('#overlay .btn').click();

  const search = document.getElementById('search-input');
  search.focus();
  key('ArrowDown', search);
  key('t', search);
  expect(document.getElementById('sel-title').textContent).toBe('Song a');
}, 20000);

test('a ⌨ button in the bar opens the shortcuts list', () => {
  document.getElementById('overlay').hidden = true;
  document.getElementById('keys-btn').click();
  expect(document.getElementById('overlay').hidden).toBe(false);
  expect(document.getElementById('overlay').textContent).toMatch(/Keyboard shortcuts/);
});
