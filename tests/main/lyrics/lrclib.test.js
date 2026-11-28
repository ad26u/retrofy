const { parseLrc, fetchLyrics } = require('../../../src/main/lyrics/lrclib');

test('parseLrc reads timestamps, keeps gaps, skips tags, handles several stamps per line', () => {
  const lrc = '[ar:Someone]\n[00:01.00]First line\n[00:05.50]\n[00:07.25][00:20.00]Repeated line\n[01:02.5]Late line';
  expect(parseLrc(lrc)).toEqual([
    { t: 1000, text: 'First line' },
    { t: 5500, text: '' },
    { t: 7250, text: 'Repeated line' },
    { t: 20000, text: 'Repeated line' },
    { t: 62500, text: 'Late line' },
  ]);
});

function fake(routes) {
  const calls = [];
  const fetchImpl = async (url, opts) => {
    calls.push({ url, opts });
    const u = new URL(url);
    const body = routes[u.pathname];
    if (body === undefined) return { ok: false, status: 404, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => body };
  };
  return { calls, fetchImpl };
}
const track = { name: 'Song', artists: 'Artist, Other', durationMs: 200400 };

test('synced lyrics from the exact match, with a User-Agent and duration in seconds', async () => {
  const f = fake({ '/api/get': { syncedLyrics: '[00:01.00]Hello line', instrumental: false } });
  const r = await fetchLyrics(track, f.fetchImpl);
  expect(r).toEqual({ kind: 'synced', lines: [{ t: 1000, text: 'Hello line' }] });
  const u = new URL(f.calls[0].url);
  expect(u.searchParams.get('track_name')).toBe('Song');
  expect(u.searchParams.get('artist_name')).toBe('Artist');
  expect(u.searchParams.get('duration')).toBe('200');
  expect(f.calls[0].opts.headers['User-Agent']).toMatch(/^Retrofy /);
});

test('falls back to search, prefers synced', async () => {
  const f = fake({ '/api/search': [{ plainLyrics: 'a\nb' }, { syncedLyrics: '[00:02.00]From search' }] });
  expect(await fetchLyrics(track, f.fetchImpl)).toEqual({ kind: 'synced', lines: [{ t: 2000, text: 'From search' }] });
});

test('instrumental, plain-only and nothing found', async () => {
  expect((await fetchLyrics(track, fake({ '/api/get': { instrumental: true } }).fetchImpl)).kind).toBe('instrumental');
  const plain = await fetchLyrics(track, fake({ '/api/get': { plainLyrics: 'One\n\nTwo\nThree' } }).fetchImpl);
  expect(plain.kind).toBe('plain');
  expect(plain.lines.map(l => l.text)).toEqual(['One', 'Two', 'Three']);
  expect(plain.lines[0].t).toBe(0);
  expect(plain.lines[1].t).toBeGreaterThan(0);
  expect(await fetchLyrics(track, fake({ '/api/search': [] }).fetchImpl)).toEqual({ kind: 'none', lines: [] });
  const boom = async () => { throw new Error('offline'); };
  expect(await fetchLyrics(track, boom)).toEqual({ kind: 'none', lines: [] });
});
