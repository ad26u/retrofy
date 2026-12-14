const api = require('../../../src/main/spotify/api');

function mockClient(handler) {
  const calls = [];
  return { calls, request: async (method, path, opts = {}) => { calls.push({ method, path, ...opts }); return handler(method, path, opts); } };
}
const trk = id => ({ type: 'track', id, uri: 'spotify:track:' + id, name: id, artists: [{ name: 'A' }], album: { images: [] }, duration_ms: 1 });

test('listTracks for search caps limit at 10 and returns nextOffset=offset+10 when 10 returned', async () => {
  const c = mockClient(() => ({ tracks: { items: Array.from({ length: 10 }, (_, i) => trk('t' + i)) } }));
  const r = await api.listTracks(c, { kind: 'search', id: 'search:hi' }, { offset: 20 });
  expect(c.calls[0].query).toMatchObject({ q: 'hi', type: 'track', limit: 10, offset: 20 });
  expect(r.tracks).toHaveLength(10);
  expect(r.nextOffset).toBe(30);
});
test('listTracks search returns nextOffset null when fewer than 10', async () => {
  const c = mockClient(() => ({ tracks: { items: [trk('a')] } }));
  expect((await api.listTracks(c, { kind: 'search', id: 'search:hi' }, { offset: 0 })).nextOffset).toBeNull();
});
test('getMyPlaylists marks followed playlist listable:false, kind spotify-playlist', async () => {
  const c = mockClient(() => ({ items: [
    { id: 'p1', uri: 'spotify:playlist:p1', name: 'Mine', owner: { id: 'me' }, collaborative: false, images: [] },
    { id: 'p2', uri: 'spotify:playlist:p2', name: 'Discover', owner: { id: 'spotify' }, collaborative: false, images: [{ url: 'x', width: 640 }] },
    { id: 'p3', uri: 'spotify:playlist:p3', name: 'Collab', owner: { id: 'friend' }, collaborative: true, images: null },
  ], next: null }));
  const s = await api.getMyPlaylists(c, 'me');
  expect(s.map(x => [x.kind, x.listable])).toEqual([['playlist', true], ['spotify-playlist', false], ['playlist', true]]);
  expect(s[1].imageUrl).toBe('x');
});
test('listTracks album injects album image and skips null items', async () => {
  const c = mockClient(() => ({ items: [{ ...trk('a'), album: undefined }, null], next: null, total: 1 }));
  const r = await api.listTracks(c, { kind: 'album', id: 'al', imageUrl: 'cover' }, { offset: 0 });
  expect(r.tracks).toEqual([expect.objectContaining({ id: 'a', imageUrl: 'cover' })]);
  expect(r.nextOffset).toBeNull();
});
test('listTracks playlist pages by 50', async () => {
  const c = mockClient(() => ({ items: [{ item: trk('a') }], next: 'more' }));
  const r = await api.listTracks(c, { kind: 'playlist', id: 'p' }, { offset: 50 });
  expect(c.calls[0]).toMatchObject({ path: '/playlists/p/items', query: { limit: 50, offset: 50 } });
  expect(r.nextOffset).toBe(100);
});
test('play sends device_id and body', async () => {
  const c = mockClient(() => null);
  await api.play(c, 'dev', { uris: ['u'] });
  expect(c.calls[0]).toMatchObject({ method: 'PUT', path: '/me/player/play', query: { device_id: 'dev' }, body: { uris: ['u'] } });
});
test('getQueue normalizes queue tracks', async () => {
  const c = mockClient(() => ({ currently_playing: trk('now'), queue: [trk('n1'), { type: 'episode' }] }));
  expect((await api.getQueue(c)).map(t => t.id)).toEqual(['now', 'n1']);
});

test('getTop asks Spotify for your top songs and artists over a time range', async () => {
  const c = mockClient((m, path) => path === '/me/top/tracks'
    ? { items: [trk('x'), trk('y')] }
    : { items: [{ id: 'ar1', name: 'Daft Punk', images: [{ url: 'big', width: 640 }, { url: 'small', width: 160 }] }] });
  const r = await api.getTop(c, 'long_term', 10);
  expect(c.calls.map(x => [x.path, x.query])).toEqual([
    ['/me/top/tracks', { time_range: 'long_term', limit: 10 }],
    ['/me/top/artists', { time_range: 'long_term', limit: 10 }],
  ]);
  expect(r.tracks.map(t => t.name)).toEqual(['x', 'y']);
  expect(r.artists[0].name).toBe('Daft Punk');
  expect(r.artists[0].imageUrl).toBeTruthy();
});
test('setVolume asks Spotify for the given percent', async () => {
  const c = mockClient(() => null);
  await api.setVolume(c, 37);
  expect(c.calls[0]).toMatchObject({ method: 'PUT', path: '/me/player/volume', query: { volume_percent: 37 } });
});
test('playlists and albums say how many songs they hold (for the label on their crate)', async () => {
  const c = mockClient(path => null);
  c.request = async (m, path) => path === '/me/playlists'
    ? { items: [{ id: 'a', uri: 'u', name: 'Old', owner: { id: 'me' }, images: [], tracks: { total: 12 } }, { id: 'b', uri: 'u', name: 'New', owner: { id: 'me' }, images: [], items: { total: 7 } }, { id: 'c', uri: 'u', name: 'None', owner: { id: 'me' }, images: [] }], next: null }
    : { items: [{ album: { id: 'al', uri: 'u', name: 'Al', images: [], total_tracks: 9 } }], next: null };
  expect((await api.getMyPlaylists(c, 'me')).map(p => p.count)).toEqual([12, 7, null]);
  expect((await api.getSavedAlbums(c))[0].count).toBe(9);
});
