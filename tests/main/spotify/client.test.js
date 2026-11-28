const { createClient, SpotifyError, AuthLostError } = require('../../../src/main/spotify/client');

function res(status, body, headers = {}) {
  return { ok: status >= 200 && status < 300, status, headers: { get: k => headers[k.toLowerCase()] ?? null },
    text: async () => (body === undefined ? '' : JSON.stringify(body)) };
}
function setup({ responses, expiresAt = 10_000_000, refreshFn }) {
  let tokens = { accessToken: 'a1', refreshToken: 'r', expiresAt };
  const calls = []; const sleeps = [];
  const fetchImpl = async (url, opts) => { calls.push({ url, opts }); return responses.shift(); };
  const client = createClient({
    getTokens: () => tokens, setTokens: t => { tokens = t; },
    refreshFn: refreshFn || (async () => ({ accessToken: 'a2', refreshToken: 'r', expiresAt: 99_000_000 })),
    fetchImpl, sleep: async ms => { sleeps.push(ms); }, now: () => 1_000_000,
  });
  return { client, calls, sleeps, getTokens: () => tokens };
}

test('refreshes proactively when expiresAt within 60s', async () => {
  const s = setup({ responses: [res(200, { ok: 1 })], expiresAt: 1_000_000 + 30_000 });
  await s.client.request('GET', '/me');
  expect(s.calls[0].opts.headers.Authorization).toBe('Bearer a2');
});

test('on 401 refreshes once and retries', async () => {
  const s = setup({ responses: [res(401, {}), res(200, { id: 'u' })] });
  expect(await s.client.request('GET', '/me')).toEqual({ id: 'u' });
  expect(s.calls[1].opts.headers.Authorization).toBe('Bearer a2');
});

test('second 401 throws AuthLostError', async () => {
  const s = setup({ responses: [res(401, {}), res(401, {})] });
  await expect(s.client.request('GET', '/me')).rejects.toBeInstanceOf(AuthLostError);
});

test('refresh failing with 400 throws AuthLostError', async () => {
  const s = setup({ responses: [res(401, {})], refreshFn: async () => { const e = new Error('x'); e.status = 400; throw e; } });
  await expect(s.client.request('GET', '/me')).rejects.toBeInstanceOf(AuthLostError);
});

test('on 429 sleeps Retry-After seconds then retries once', async () => {
  const s = setup({ responses: [res(429, {}, { 'retry-after': '3' }), res(200, { ok: 1 })] });
  expect(await s.client.request('GET', '/me')).toEqual({ ok: 1 });
  expect(s.sleeps).toEqual([3000]);
});

test('204 returns null and query/body are sent', async () => {
  const s = setup({ responses: [res(204)] });
  expect(await s.client.request('PUT', '/me/player/play', { query: { device_id: 'd' }, body: { uris: ['x'] } })).toBeNull();
  expect(s.calls[0].url).toBe('https://api.spotify.com/v1/me/player/play?device_id=d');
  expect(JSON.parse(s.calls[0].opts.body)).toEqual({ uris: ['x'] });
});

test('other errors throw SpotifyError with status', async () => {
  const s = setup({ responses: [res(404, { error: { message: 'nope' } })] });
  await expect(s.client.request('GET', '/x')).rejects.toMatchObject({ status: 404, message: 'nope' });
  const s2 = setup({ responses: [res(500, {})] });
  await expect(s2.client.request('GET', '/x')).rejects.toBeInstanceOf(SpotifyError);
});

test('Retry-After beyond the cap throws RateLimitedError without sleeping hours', async () => {
  const { RateLimitedError } = require('../../../src/main/spotify/client');
  const s = setup({ responses: [res(429, {}, { 'retry-after': '3600' })] });
  await expect(s.client.request('GET', '/me')).rejects.toBeInstanceOf(RateLimitedError);
  expect(s.sleeps.every(ms => ms <= 30000)).toBe(true);
});

test('requests made during a rate-limit block wait for the shared gate', async () => {
  const releasers = [];
  const release = () => { while (releasers.length) releasers.shift()(); };
  const responses = [res(429, {}, { 'retry-after': '5' }), res(200, { a: 1 }), res(200, { b: 2 })];
  const sleeps = [];
  const { createClient } = require('../../../src/main/spotify/client');
  let t = 1_000_000;
  const client = createClient({
    getTokens: () => ({ accessToken: 'a', refreshToken: 'r', expiresAt: 1e12 }), setTokens: () => {},
    refreshFn: async () => ({}), fetchImpl: async () => responses.shift(),
    sleep: ms => { sleeps.push(ms); return new Promise(r => { releasers.push(() => { t = Math.max(t, 1_000_000 + 5000); r(); }); }); }, now: () => t,
  });
  const first = client.request('GET', '/a');
  await new Promise(r => setTimeout(r, 10));
  const second = client.request('GET', '/b');
  await new Promise(r => setTimeout(r, 10));
  expect(responses).toHaveLength(2);
  release();
  await new Promise(r => setTimeout(r, 10));
  release();
  await Promise.all([first, second]);
  expect(sleeps[0]).toBe(5000);
  expect(sleeps.length).toBeGreaterThanOrEqual(2);
});

test('concurrent requests near expiry share one refresh', async () => {
  let refreshes = 0;
  const s = setup({ responses: [res(200, {}), res(200, {})], expiresAt: 1_000_000 + 1000,
    refreshFn: async () => { refreshes++; await new Promise(r => setTimeout(r, 20)); return { accessToken: 'a2', refreshToken: 'r2', expiresAt: 99_000_000 }; } });
  await Promise.all([s.client.request('GET', '/a'), s.client.request('GET', '/b')]);
  expect(refreshes).toBe(1);
});
