// @vitest-environment jsdom
import fs from 'node:fs';
import { rec, clickFront, isFront } from './helpers.mjs';

const html = fs.readFileSync('src/renderer/index.html', 'utf8');
const body = html.split(/<body[^>]*>/)[1].split('<script')[0];
const trk = (id, img = 'https://i.scdn.co/' + id) => ({ id, uri: 'spotify:track:' + id, name: 'Song ' + id, artists: 'Artist', imageUrl: img, durationMs: 200000 });
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (fn, ms = 6000) => { const end = Date.now() + ms; while (Date.now() < end) { if (fn()) return true; await wait(50); } return false; };

test('boots to the library, plays a song, reaches the player screen', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  const calls = [];
  window.aero = {
    auth: { status: async () => 'ready', setClientId: async () => true, login: async () => true },
    library: {
      sources: async () => [{ kind: 'liked', id: 'liked', uri: null, name: 'Liked Songs', imageUrl: null, listable: true },
        { kind: 'spotify-playlist', id: 'dw', uri: 'spotify:playlist:dw', name: 'Discover Weekly', imageUrl: 'x', listable: false }],
      tracks: async () => ({ tracks: [trk('a'), trk('b', null), trk('c')], nextOffset: null }),
      search: async () => ({ tracks: [], nextOffset: null }),
    },
    player: {
      play: async (...a) => { calls.push(a); return true; },
      state: async () => ({ track: trk('b', null), contextUri: null, isPlaying: true, progressMs: 1000, durationMs: 200000 }),
      queue: async () => [], toggle: async () => true, next: async () => true, previous: async () => true, seek: async () => true,
    },
    bg: { get: async () => null, pick: async () => null, remove: async () => true },
  };
  await import('../../src/renderer/app.mjs');
  expect(await until(() => document.getElementById('library').classList.contains('on'))).toBe(true);
  expect(document.getElementById('bubbles').hidden).toBe(true);
  expect(await until(() => document.querySelectorAll('#recs .rec').length === 3)).toBe(true);
  expect(rec(1).getAttribute('style')).toMatch(/--art: ?none/); // no cover: the sleeve takes its spine colour
  expect(document.querySelectorAll('#source-select option')).toHaveLength(2);

  rec(1).querySelector('.face').click();
  expect(document.getElementById('sel-title').textContent).toBe('Song b');
  expect(await until(() => isFront(1))).toBe(true);
  clickFront(1);
  expect(document.getElementById('deck').classList.contains('open')).toBe(true);
  expect(await until(() => calls.length === 1)).toBe(true);
  expect(calls[0][0].id).toBe('liked');
  expect(calls[0][1].id).toBe('b');
  expect(document.getElementById('player')).toBeNull();
  expect(document.getElementById('library').classList.contains('on')).toBe(true);
  expect(await until(() => document.getElementById('deck').classList.contains('playing'))).toBe(true);
  expect(document.getElementById('now-label').textContent).toMatch(/Song b/);
}, 15000);
