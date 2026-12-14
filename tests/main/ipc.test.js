const { buildHandlers } = require('../../src/main/handlers');
const { NoDeviceError } = require('../../src/main/spotify/device');
const { AuthLostError, SpotifyError } = require('../../src/main/spotify/client');

function deps(over = {}) {
  let cleared = false;
  const d = {
    settings: { getClientId: () => 'cid', setClientId: () => {} },
    tokenStore: { load: () => ({ accessToken: 'a' }), save: () => {}, clear: () => { cleared = true; } },
    api: {}, client: { request: async () => null },
    ensureDevice: async () => 'dev',
    bgStore: { get: () => null, set: () => ({}), remove: () => {} },
    login: async () => ({}), pickFile: async () => null,
    ...over,
  };
  return { d, wasCleared: () => cleared };
}

test('auth.status reflects client id and tokens', async () => {
  expect(await buildHandlers(deps({ settings: { getClientId: () => null } }).d)['auth.status']()).toBe('needs-client-id');
  expect(await buildHandlers(deps({ tokenStore: { load: () => null } }).d)['auth.status']()).toBe('needs-login');
  expect(await buildHandlers(deps().d)['auth.status']()).toBe('ready');
});

test('player.play returns NO_DEVICE when ensureDevice throws NoDeviceError', async () => {
  const h = buildHandlers(deps({ ensureDevice: async () => { throw new NoDeviceError(); } }).d);
  expect(await h['player.play']({ kind: 'search', id: 'search:x' }, { uri: 'u' }, [])).toMatchObject({ error: 'NO_DEVICE' });
});

test('player.play sends play request to the computer device', async () => {
  const calls = [];
  const h = buildHandlers(deps({ api: { play: async (c, dev, body) => calls.push([dev, body]) } }).d);
  await h['player.play']({ kind: 'search', id: 'search:x' }, { uri: 'u' }, []);
  expect(calls).toEqual([['dev', { uris: ['u'] }]]);
});

test('AuthLostError clears tokens and returns AUTH_LOST', async () => {
  const x = deps({ api: { getPlayer: async () => { throw new AuthLostError(); } } });
  expect(await buildHandlers(x.d)['player.state']()).toMatchObject({ error: 'AUTH_LOST' });
  expect(x.wasCleared()).toBe(true);
});

test('player.queue falls back to recently played + current when queue is refused', async () => {
  const h = buildHandlers(deps({ api: {
    getQueue: async () => { throw new SpotifyError(403, 'no'); },
    getRecentlyPlayed: async () => [{ id: 'old' }],
    getPlayer: async () => ({ item: { type: 'track', id: 'now', uri: 'u', name: 'n', artists: [], album: { images: [] }, duration_ms: 1 }, is_playing: true, progress_ms: 0, context: null }),
  } }).d);
  expect((await h['player.queue']()).map(t => t.id)).toEqual(['now', 'old']);
});

test('player.state maps the player object and returns null when idle', async () => {
  const item = { type: 'track', id: 't', uri: 'u', name: 'n', artists: [{ name: 'A' }], album: { images: [] }, duration_ms: 9 };
  const h = buildHandlers(deps({ api: { getPlayer: async () => ({ item, is_playing: true, progress_ms: 5, context: { uri: 'spotify:playlist:p' } }) } }).d);
  expect(await h['player.state']()).toMatchObject({ track: { id: 't' }, contextUri: 'spotify:playlist:p', isPlaying: true, progressMs: 5, durationMs: 9 });
  const idle = buildHandlers(deps({ api: { getPlayer: async () => null } }).d);
  expect(await idle['player.state']()).toBeNull();
});

test('toggle with no active device wakes Spotify here and resumes on it', async () => {
  const calls = [];
  const h = buildHandlers(deps({ api: {
    getPlayer: async () => null,
    resume: async () => { throw new SpotifyError(404, 'No active device found'); },
    transfer: async (c, dev, play) => calls.push([dev, play]),
  } }).d);
  expect(await h['player.toggle']()).toBe(true);
  expect(calls).toEqual([['dev', true]]);
});

test('next with no active device returns NO_DEVICE', async () => {
  const h = buildHandlers(deps({ api: { next: async () => { throw new SpotifyError(404, 'No active device found'); } } }).d);
  expect(await h['player.next']()).toMatchObject({ error: 'NO_DEVICE' });
});

test('lyrics.get returns what the lyrics fetcher found for the track', async () => {
  const h = buildHandlers(deps({ fetchLyrics: async t => ({ kind: 'synced', lines: [{ t: 0, text: 'x ' + t.name }] }) }).d);
  expect(await h['lyrics.get']({ name: 'Song', artists: 'A', durationMs: 1 })).toEqual({ kind: 'synced', lines: [{ t: 0, text: 'x Song' }] });
});

test('player.state reports shuffle so the app knows if it can guess the next song', async () => {
  const item = { type: 'track', id: 't', uri: 'u', name: 'n', artists: [{ name: 'A' }], album: { images: [] }, duration_ms: 9 };
  const on = buildHandlers(deps({ api: { getPlayer: async () => ({ item, is_playing: true, progress_ms: 5, shuffle_state: true }) } }).d);
  expect(await on['player.state']()).toMatchObject({ shuffle: true });
  const off = buildHandlers(deps({ api: { getPlayer: async () => ({ item, is_playing: true, progress_ms: 5 }) } }).d);
  expect(await off['player.state']()).toMatchObject({ shuffle: false });
});

test('win.mini and win.main switch between the big window and the mini player', async () => {
  const calls = [];
  const h = buildHandlers(deps({ windows: { showMini: () => calls.push('mini'), showMain: () => calls.push('main') } }).d);
  await h['win.mini']();
  await h['win.main']();
  expect(calls).toEqual(['mini', 'main']);
});

test('stats.spotifyTop maps week/month/all to Spotify ranges', async () => {
  const seen = [];
  const h = buildHandlers(deps({ api: { getTop: async (_c, range) => { seen.push(range); return { tracks: [], artists: [] }; } } }).d);
  await h['stats.spotifyTop']('week'); await h['stats.spotifyTop']('month'); await h['stats.spotifyTop']('all');
  expect(seen).toEqual(['short_term', 'medium_term', 'long_term']);
});

test('stats.spotifyTop says when Retrofy still needs your permission (old login without it)', async () => {
  const { SpotifyError } = require('../../src/main/spotify/client');
  const h = buildHandlers(deps({ api: { getTop: async () => { throw new SpotifyError(403, 'Insufficient client scope'); } } }).d);
  expect(await h['stats.spotifyTop']('week')).toMatchObject({ error: 'NEEDS_PERMISSION' });
});

test('player.state reports the volume, and null when the device can not change it', async () => {
  const item = { type: 'track', id: 't', uri: 'u', name: 'n', artists: [], album: { images: [] }, duration_ms: 9 };
  const on = buildHandlers(deps({ api: { getPlayer: async () => ({ item, is_playing: true, progress_ms: 0, device: { volume_percent: 62, supports_volume: true } }) } }).d);
  expect(await on['player.state']()).toMatchObject({ volume: 62 });
  const fixed = buildHandlers(deps({ api: { getPlayer: async () => ({ item, is_playing: true, progress_ms: 0, device: { volume_percent: 100, supports_volume: false } }) } }).d);
  expect(await fixed['player.state']()).toMatchObject({ volume: null });
});

test('player.volume sets a whole percent between 0 and 100', async () => {
  const calls = [];
  const h = buildHandlers(deps({ api: { setVolume: async (c, v) => calls.push(v) } }).d);
  expect(await h['player.volume'](61.6)).toBe(true);
  await h['player.volume'](140); await h['player.volume'](-3);
  expect(calls).toEqual([62, 100, 0]);
});

test('player.volume says so when Spotify will not let this device change volume', async () => {
  const h = buildHandlers(deps({ api: { setVolume: async () => { throw new SpotifyError(403, 'VOLUME_CONTROL_DISALLOW'); } } }).d);
  expect(await h['player.volume'](50)).toMatchObject({ error: 'NO_VOLUME' });
});
