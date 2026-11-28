const BASE = 'https://api.spotify.com/v1';

class SpotifyError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
class AuthLostError extends Error {
  constructor(message = 'Spotify login expired') { super(message); }
}
class RateLimitedError extends SpotifyError {
  constructor(retryAfterSec) { super(429, `Spotify is busy. Try again in ${Math.ceil(retryAfterSec / 60)} min.`); this.retryAfterSec = retryAfterSec; }
}

const MAX_WAIT_MS = 30_000;

function createClient({ getTokens, setTokens, refreshFn, fetchImpl = fetch, sleep = ms => new Promise(r => setTimeout(r, ms)), now = Date.now }) {
  let refreshing = null;
  let blockedUntil = 0;

  function doRefresh() {
    refreshing ??= refreshOnce().finally(() => { refreshing = null; });
    return refreshing;
  }

  async function gate() {
    const wait = blockedUntil - now();
    if (wait > 0) await sleep(wait);
  }

  async function refreshOnce() {
    const t = getTokens();
    if (!t) throw new AuthLostError();
    try {
      const next = await refreshFn(t.refreshToken);
      setTokens(next);
      return next;
    } catch (e) {
      if (e.status === 400 || e.status === 401) throw new AuthLostError();
      throw e;
    }
  }

  async function token() {
    const t = getTokens();
    if (!t) throw new AuthLostError();
    if (t.expiresAt - now() < 60_000) return (await doRefresh()).accessToken;
    return t.accessToken;
  }

  async function send(method, path, query, body, accessToken) {
    const qs = query ? '?' + new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined && v !== null)).toString() : '';
    const opts = { method, headers: { Authorization: `Bearer ${accessToken}` } };
    if (body !== undefined) { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
    return fetchImpl(BASE + path + qs, opts);
  }

  async function parse(res) {
    const text = await res.text();
    if (!text) return null;
    try { return JSON.parse(text); } catch { return null; }
  }

  async function request(method, path, { query, body } = {}) {
    await gate();
    let res = await send(method, path, query, body, await token());
    if (res.status === 401) res = await send(method, path, query, body, (await doRefresh()).accessToken);
    if (res.status === 401) throw new AuthLostError();
    if (res.status === 429) {
      const secs = Number(res.headers.get('retry-after')) || 1;
      blockedUntil = Math.max(blockedUntil, now() + secs * 1000);
      if (secs * 1000 > MAX_WAIT_MS) throw new RateLimitedError(secs);
      await gate();
      res = await send(method, path, query, body, await token());
      if (res.status === 429) throw new RateLimitedError(Number(res.headers.get('retry-after')) || 1);
    }
    const data = await parse(res);
    if (res.ok) return data;
    throw new SpotifyError(res.status, data?.error?.message || `Spotify request failed (${res.status})`);
  }

  return { request };
}

module.exports = { createClient, SpotifyError, AuthLostError, RateLimitedError };
