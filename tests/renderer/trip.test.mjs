// @vitest-environment jsdom
import { createCrateShelf } from '../../src/renderer/crateShelf.mjs';
import { singMs, markLyrics, renderLyricsList } from '../../src/renderer/lyricsView.mjs';
import { body, trk, wait, until, fakeAero } from './helpers.mjs';

const src = id => ({ kind: 'playlist', id, uri: 'spotify:playlist:' + id, name: 'List ' + id, imageUrl: null, listable: true, count: 3 });

test('picking a crate hands over the way there: the old songs\' home, and lifting out the new ones', async () => {
  const log = []; let pick, trip;
  const row = { set() {}, setActive: id => log.push(['active', id]), setTracks() {}, showPageOf() {}, visible: () => [], setTheme() {}, refresh() {},
    begin: (a, b) => log.push(['begin', a, b]), spot: id => ({ at: id }), refill: async id => log.push(['refill', id]), take: async id => ({ from: id }), end: id => log.push(['end', id]) };
  const c = createCrateShelf({ host: {}, makeRow: (h, o) => { pick = o.onPick; return row; }, loadTracks: async () => [], onPick: (s, t) => { trip = t; } });
  c.setSources([src('a'), src('b')], 'a');
  pick({ id: 'b' });
  expect(log).toEqual([['begin', 'a', 'b'], ['active', 'b']]);   // both crates are ours before the row marks the new one
  expect(trip.home()).toEqual({ at: 'a' });
  expect(await trip.take()).toEqual({ from: 'b' });
  await trip.refill(); trip.end();
  expect(log.slice(2)).toEqual([['refill', 'a'], ['end', 'b']]);
});

test('the songs go up only once they are out of the crate; a crate picked meanwhile wins', async () => {
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(() => cb(performance.now()), 16);
  const lists = { a: [trk('a1')], b: [trk('b1'), trk('b2')], c: [trk('c1')] };
  window.aero = fakeAero({ library: { sources: async () => ['a', 'b', 'c'].map(src), tracks: async s => ({ tracks: lists[s.id], nextOffset: null }), search: async () => ({ tracks: [], nextOffset: null }) } });
  const lib = await import('../../src/renderer/library.mjs');
  await lib.startLibrary({ onAuthLost() {} });
  const log = []; let out;
  const trip = (id, take) => ({ home: () => null, refill() {}, take: () => { log.push('take ' + id); return take; }, end: () => log.push('end ' + id) });
  lib.chooseSource('b', { from: trip('b', new Promise(r => { out = r; })) });
  await until(() => log.includes('take b'));
  expect(lib.state.tracks.map(t => t.id)).toEqual(['b1', 'b2']);
  lib.chooseSource('c', { from: trip('c', Promise.resolve(null)) });
  await until(() => log.includes('end c'));
  out(null); await wait(30);
  expect(lib.state.tracks.map(t => t.id)).toEqual(['c1']);
  expect(lib.stackApi().count).toBe(1);
  globalThis.requestAnimationFrame = () => 0; await wait(40);   // nothing left running after the test
}, 15000);

test('a line fills in over the time it is sung, but never crawls through a long break', () => {
  const L = [{ t: 0, text: 'Short' }, { t: 1200, text: 'Next' }, { t: 60000, text: 'After the solo' }];
  expect(singMs(L, 0)).toBe(1200);
  expect(singMs(L, 1)).toBeLessThan(3000);
  expect(singMs(L, 2)).toBeLessThan(4000);
  document.body.innerHTML = '<div id="lyrics"><div class="lyr-view"><div id="lyr-list"></div><div id="lyr-msg"></div></div></div>';
  const root = document.getElementById('lyrics');
  renderLyricsList(root, { kind: 'synced', lines: [{ t: 0, text: 'مرحبا' }, { t: 1, text: 'Hi' }] });
  markLyrics(root, 0, { ms: 2000, into: 500 });
  const ln = root.querySelector('.ln.cur');
  expect(ln.dir).toBe('auto');                                       // Arabic lines run right to left
  expect(ln.style.getPropertyValue('--ms')).toBe('2000ms');
  expect(ln.style.getPropertyValue('--into')).toBe('-500ms');        // joined half a second in
});
