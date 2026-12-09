// @vitest-environment jsdom
import { createWallArt } from '../../src/renderer/wallArt.mjs';

const now = () => Promise.resolve();   // covers "load" at once in tests

test('the playing song\'s cover hangs on the wall behind the shelf, and the next one fades in over it', async () => {
  const el = document.createElement('div');
  const w = createWallArt(el, { preload: now });
  await w.set('https://i.scdn.co/a.jpg');
  const on = () => [...el.querySelectorAll('.layer.on')];
  expect(on()).toHaveLength(1);
  expect(on()[0].style.getPropertyValue('--art')).toBe('url("https://i.scdn.co/a.jpg")');
  await w.set('https://i.scdn.co/a.jpg');                     // the same song again changes nothing
  expect(on()).toHaveLength(1);
  await w.set("https://i.scdn.co/b'(1).jpg");                 // the next song: its layer comes on, the old one goes
  expect(on()).toHaveLength(1);
  expect(on()[0].style.getPropertyValue('--art')).toContain('b%27%281%29.jpg');
  expect(el.querySelectorAll('.layer')).toHaveLength(2);       // never more than two layers
  await w.set(null);                                           // nothing playing: the wall is bare
  expect(on()).toHaveLength(0);
});

test('a cover that has not loaded yet does not replace one that has, if the song changed meanwhile', async () => {
  const el = document.createElement('div');
  let release;
  const slow = () => new Promise(r => { release = r; });
  const w = createWallArt(el, { preload: url => (url.includes('slow') ? slow() : now()) });
  const p = w.set('https://x/slow.jpg');
  await w.set('https://x/fast.jpg');
  release(); await p;
  expect(el.querySelector('.layer.on').style.getPropertyValue('--art')).toContain('fast.jpg');
});
