// @vitest-environment jsdom
import { body, trk, until, fakeAero } from './helpers.mjs';
import { addToShelf, removeFromShelf, onShelf, SHELF_MAX } from '../../src/renderer/shelf.mjs';

const item = id => ({ source: { kind: 'liked', id: 'liked', uri: null }, track: trk(id) });

test('shelf keeps newest first, no duplicates, at most 12', () => {
  let s = [];
  s = addToShelf(s, item('a'));
  s = addToShelf(s, item('b'));
  s = addToShelf(s, item('a'));
  expect(s.map(x => x.track.id)).toEqual(['a', 'b']);
  for (let i = 0; i < 20; i++) s = addToShelf(s, item('x' + i));
  expect(s).toHaveLength(SHELF_MAX);
  expect(SHELF_MAX).toBe(12);
  expect(onShelf(s, trk('x19'))).toBe(true);
  s = removeFromShelf(s, trk('x19'));
  expect(onShelf(s, trk('x19'))).toBe(false);
});

test('star adds the selected song to the shelf, shelf plays it, × removes it, and it is saved', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  localStorage.clear();
  const calls = [];
  const a = fakeAero();
  a.library.tracks = async () => ({ tracks: [trk('a'), trk('b')], nextOffset: null });
  a.player.play = async (...args) => { calls.push(args); return true; };
  window.aero = a;
  await import('../../src/renderer/app.mjs');
  expect(await until(() => document.getElementById('library').classList.contains('on'))).toBe(true);
  const star = document.getElementById('star-btn');
  expect(star.getAttribute('aria-pressed')).toBe('false');
  star.click();
  expect(star.getAttribute('aria-pressed')).toBe('true');
  const items = document.querySelectorAll('#shelf .shelf-item');
  expect(items).toHaveLength(1);
  expect(JSON.parse(localStorage.getItem('aero.shelf'))[0].track.id).toBe('a');
  items[0].click();
  expect(await until(() => calls.length === 1)).toBe(true);
  expect(calls[0][1].id).toBe('a');
  document.querySelector('#shelf .shelf-item .rm').click();
  expect(document.querySelectorAll('#shelf .shelf-item')).toHaveLength(0);
  expect(star.getAttribute('aria-pressed')).toBe('false');
}, 20000);
