import { createCrateShelf } from '../../src/renderer/crateShelf.mjs';

const src = (id, extra = {}) => ({ kind: 'playlist', id, uri: 'spotify:playlist:' + id, name: 'List ' + id, imageUrl: 'https://i.scdn.co/' + id, listable: true, count: 3, ...extra });
const trk = (id, img) => ({ id, uri: 'spotify:track:' + id, name: id, artists: 'A', imageUrl: img });
const tick = () => new Promise(r => setTimeout(r, 0));
function fakeRow() {
  const r = { sets: [], tracks: [], active: null, onPick: null, onPage: null, shown: [] };
  r.make = (host, { onPick, onPage }) => {
    r.onPick = onPick; r.onPage = onPage;
    return {
      set(lists, active) { r.sets.push(lists.map(l => l.id)); r.lists = lists; r.active = active; r.shown = lists.slice(0, 4); },
      setActive(id) { r.active = id; },
      setTracks(id, t) { r.tracks.push([id, t.map(x => x.imageUrl)]); },
      showPageOf() {}, visible() { return r.shown; }, setTheme() {}, refresh() {},
    };
  };
  return r;
}

test('every playlist and album gets a crate, labelled with its name and how many songs it holds', () => {
  const r = fakeRow();
  const c = createCrateShelf({ host: {}, makeRow: r.make, loadTracks: async () => [], onPick: () => {} });
  c.setSources([src('a'), src('b', { count: null }), src('al', { kind: 'album', count: 9 })], 'a');
  expect(r.sets.at(-1)).toEqual(['a', 'b', 'al']);
  expect(r.lists.map(l => [l.name, l.count])).toEqual([['List a', 3], ['List b', null], ['List al', 9]]);
  expect(r.active).toBe('a');
});

test('the crates in view fill with covers from their songs, one playlist at a time, and only once', async () => {
  const r = fakeRow(), asked = [];
  const c = createCrateShelf({ host: {}, makeRow: r.make, onPick: () => {},
    loadTracks: async s => { asked.push(s.id); return [trk('1', 'x1'), trk('2', 'x1'), trk('3', 'x3'), trk('4', null), trk('5', 'x5'), trk('6', 'x6'), trk('7', 'x7')]; } });
  c.setSources([src('a'), src('b')], 'a');
  for (let i = 0; i < 6; i++) await tick();
  expect(asked).toEqual(['a', 'b']);
  expect(r.tracks.find(([id]) => id === 'b')[1]).toEqual(['x1', 'x3', 'x5', 'x6']);   // four different covers
  c.setSources([src('a'), src('b')], 'b');
  for (let i = 0; i < 6; i++) await tick();
  expect(asked).toEqual(['a', 'b']);                                                     // already known
});

test('songs the shelf already holds fill that crate without asking Spotify again', async () => {
  const r = fakeRow(), asked = [];
  const c = createCrateShelf({ host: {}, makeRow: r.make, onPick: () => {}, loadTracks: async s => { asked.push(s.id); return []; } });
  c.know('a', [trk('1', 'k1'), trk('2', 'k2')]);
  c.setSources([src('a')], 'a');
  for (let i = 0; i < 4; i++) await tick();
  expect(asked).toEqual([]);
});

test('a followed playlist (its songs can\'t be listed) shows its own cover', async () => {
  const r = fakeRow(), asked = [];
  const c = createCrateShelf({ host: {}, makeRow: r.make, onPick: () => {}, loadTracks: async s => { asked.push(s.id); return []; } });
  c.setSources([src('f', { kind: 'spotify-playlist', listable: false })], null);
  for (let i = 0; i < 4; i++) await tick();
  expect(asked).toEqual([]);
  expect(r.lists[0].tracks.map(t => t.imageUrl)).toEqual(['https://i.scdn.co/f']);
});

test('putting a crate on the shelf hands its playlist to the shelf and marks that crate', () => {
  const r = fakeRow(), picked = [];
  const c = createCrateShelf({ host: {}, makeRow: r.make, loadTracks: async () => [], onPick: s => picked.push(s.id) });
  c.setSources([src('a'), src('b')], 'a');
  r.onPick(r.lists[1]);
  expect(picked).toEqual(['b']);
  expect(r.active).toBe('b');
});

test('without 3D the crates are not drawn and nothing breaks', () => {
  const c = createCrateShelf({ host: {}, makeRow: () => null, loadTracks: async () => [], onPick: () => {} });
  expect(c.live).toBe(false);
  expect(() => { c.setSources([src('a')], 'a'); c.setActive('a'); c.know('a', []); c.setTheme('y2k'); }).not.toThrow();
});
