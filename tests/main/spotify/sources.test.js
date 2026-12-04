const { toTrack, LIKED_SOURCE, searchSource, buildPlayRequest, pickImage } = require('../../../src/main/spotify/sources');

test('toTrack skips null, local and episode items', () => {
  expect(toTrack(null)).toBeNull();
  expect(toTrack({ track: null })).toBeNull();
  expect(toTrack({ is_local: true, track: { type: 'track' } })).toBeNull();
  expect(toTrack({ track: { type: 'episode' } })).toBeNull();
});
test('toTrack uses null imageUrl when album has no images', () => {
  expect(toTrack({ track: { type: 'track', id: 't', uri: 'spotify:track:t', name: 'N', artists: [{ name: 'A' }, { name: 'B' }], album: { images: [] }, duration_ms: 1 } }))
    .toEqual({ id: 't', uri: 'spotify:track:t', name: 'N', artists: 'A, B', imageUrl: null, durationMs: 1 });
});
test('toTrack accepts the Feb 2026 "item" key and bare track objects', () => {
  const t = { type: 'track', id: 't', uri: 'u', name: 'N', artists: [], album: { images: [{ url: 'i', width: 640 }] }, duration_ms: 2 };
  expect(toTrack({ item: t }).imageUrl).toBe('i');
  expect(toTrack(t).id).toBe('t');
});
test('pickImage chooses the image closest to 640 wide', () => {
  expect(pickImage([{ url: 'a', width: 64 }, { url: 'b', width: 640 }, { url: 'c', width: 300 }])).toBe('b');
  expect(pickImage([])).toBeNull();
  expect(pickImage(undefined)).toBeNull();
});
test('playlist/album play = context_uri + offset', () => {
  expect(buildPlayRequest({ kind: 'playlist', uri: 'spotify:playlist:p' }, { uri: 'spotify:track:t' }, []))
    .toEqual({ context_uri: 'spotify:playlist:p', offset: { uri: 'spotify:track:t' } });
});
test('liked play = uris starting at chosen track, then the rest loaded', () => {
  const ts = ['a', 'b', 'c'].map(x => ({ uri: 'spotify:track:' + x }));
  expect(buildPlayRequest(LIKED_SOURCE, ts[1], ts)).toEqual({ uris: ['spotify:track:b', 'spotify:track:c'] });
});
test('search play = single uri', () => {
  expect(buildPlayRequest(searchSource('x'), { uri: 'spotify:track:t' }, [])).toEqual({ uris: ['spotify:track:t'] });
});
test('spotify-playlist play = context_uri only', () => {
  expect(buildPlayRequest({ kind: 'spotify-playlist', uri: 'spotify:playlist:d' }, null, [])).toEqual({ context_uri: 'spotify:playlist:d' });
});
test('liked source shape', () => {
  expect(LIKED_SOURCE).toMatchObject({ kind: 'liked', id: 'liked', uri: null, name: 'Liked Songs', listable: true });
  expect(searchSource('q')).toMatchObject({ kind: 'search', id: 'search:q', listable: true });
});
test('spotify-playlist with a chosen queue track plays from that track', () => {
  expect(buildPlayRequest({ kind: 'spotify-playlist', uri: 'spotify:playlist:d' }, { uri: 'spotify:track:t' }, []))
    .toEqual({ context_uri: 'spotify:playlist:d', offset: { uri: 'spotify:track:t' } });
});

test('a dug-up set plays its picks in order', () => {
  const { buildPlayRequest } = require('../../../src/main/spotify/sources');
  const picks = [{ uri: 'spotify:track:c' }, { uri: 'spotify:track:a' }, { uri: 'spotify:track:f' }];
  expect(buildPlayRequest({ kind: 'set', id: 'set', uri: null, name: 'Dig' }, picks[0], picks)).toEqual({ uris: ['spotify:track:c', 'spotify:track:a', 'spotify:track:f'] });
});
