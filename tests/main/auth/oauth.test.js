const http = require('node:http');
const { exchangeCode, refresh, waitForCallback } = require('../../../src/main/auth/oauth');

function fakeFetch(json, capture) {
  return async (url, opts) => { capture && capture.push({ url, opts }); return { ok: true, status: 200, json: async () => json }; };
}

test('exchangeCode posts code_verifier and returns expiresAt = now + expires_in*1000', async () => {
  const calls = [];
  const t = await exchangeCode({
    clientId: 'cid', code: 'c', verifier: 'v', redirectUri: 'http://127.0.0.1:43821/callback',
    fetchImpl: fakeFetch({ access_token: 'a', refresh_token: 'r', expires_in: 3600 }, calls), now: () => 1000,
  });
  expect(t).toEqual({ accessToken: 'a', refreshToken: 'r', expiresAt: 1000 + 3600 * 1000 });
  expect(calls[0].url).toBe('https://accounts.spotify.com/api/token');
  const body = new URLSearchParams(calls[0].opts.body);
  expect(body.get('code_verifier')).toBe('v');
  expect(body.get('grant_type')).toBe('authorization_code');
});

test('refresh keeps previous refreshToken when response has none', async () => {
  const t = await refresh({ clientId: 'cid', refreshToken: 'old', fetchImpl: fakeFetch({ access_token: 'a2', expires_in: 10 }), now: () => 0 });
  expect(t).toEqual({ accessToken: 'a2', refreshToken: 'old', expiresAt: 10000 });
});

test('refresh throws with status when token endpoint rejects', async () => {
  const f = async () => ({ ok: false, status: 400, json: async () => ({ error: 'invalid_grant' }) });
  await expect(refresh({ clientId: 'c', refreshToken: 'x', fetchImpl: f })).rejects.toMatchObject({ status: 400 });
});

test('loopback rejects callback with wrong state', async () => {
  const p = waitForCallback({ port: 43899, state: 'good' });
  const settled = p.then(() => null, e => e);
  await new Promise(r => setTimeout(r, 50));
  await new Promise(r => http.get('http://127.0.0.1:43899/callback?code=x&state=bad', res => { res.resume(); res.on('end', r); }));
  expect((await settled).message).toMatch(/state mismatch/);
});

test('loopback resolves the code on matching state', async () => {
  const p = waitForCallback({ port: 43898, state: 'good' });
  await new Promise(r => setTimeout(r, 50));
  await new Promise(r => http.get('http://127.0.0.1:43898/callback?code=xyz&state=good', res => { res.resume(); res.on('end', r); }));
  await expect(p).resolves.toBe('xyz');
});
