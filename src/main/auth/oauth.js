const http = require('node:http');
const crypto = require('node:crypto');
const { generateVerifier, challengeFor, buildAuthUrl } = require('./pkce');

const TOKEN_URL = 'https://accounts.spotify.com/api/token';
const PORT = 43821;
const REDIRECT_URI = `http://127.0.0.1:${PORT}/callback`;

class TokenError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

async function postToken(params, fetchImpl, now) {
  const res = await fetchImpl(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params).toString(),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new TokenError(res.status, json.error || `token request failed (${res.status})`);
  return { accessToken: json.access_token, refreshToken: json.refresh_token, expiresAt: now() + json.expires_in * 1000 };
}

function exchangeCode({ clientId, code, verifier, redirectUri = REDIRECT_URI, fetchImpl = fetch, now = Date.now }) {
  return postToken({ grant_type: 'authorization_code', code, redirect_uri: redirectUri, client_id: clientId, code_verifier: verifier }, fetchImpl, now);
}

async function refresh({ clientId, refreshToken, fetchImpl = fetch, now = Date.now }) {
  const t = await postToken({ grant_type: 'refresh_token', refresh_token: refreshToken, client_id: clientId }, fetchImpl, now);
  return { ...t, refreshToken: t.refreshToken || refreshToken };
}

const DONE_PAGE = '<html><body style="font-family:Segoe UI,sans-serif;background:#bfe9ff;text-align:center;padding-top:15%"><h2>You can close this tab</h2><p>Retrofy is connected to Spotify.</p></body></html>';

function waitForCallback({ port = PORT, state, timeoutMs = 5 * 60 * 1000 }) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const u = new URL(req.url, `http://127.0.0.1:${port}`);
      if (u.pathname !== '/callback') { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(DONE_PAGE);
      finish(() => {
        if (u.searchParams.get('state') !== state) throw new Error('state mismatch');
        const err = u.searchParams.get('error');
        if (err) throw new Error(`login refused: ${err}`);
        return u.searchParams.get('code');
      });
    });
    const timer = setTimeout(() => finish(() => { throw new Error('login timed out'); }), timeoutMs);
    function finish(fn) {
      clearTimeout(timer);
      server.close();
      try { resolve(fn()); } catch (e) { reject(e); }
    }
    server.on('error', reject);
    server.listen(port, '127.0.0.1');
  });
}

async function startLogin({ clientId, openExternal, fetchImpl = fetch }) {
  const verifier = generateVerifier();
  const state = crypto.randomBytes(16).toString('hex');
  const codeP = waitForCallback({ state });
  codeP.catch(() => {});
  await openExternal(buildAuthUrl({ clientId, redirectUri: REDIRECT_URI, challenge: challengeFor(verifier), state }));
  const code = await codeP;
  return exchangeCode({ clientId, code, verifier, fetchImpl });
}

module.exports = { PORT, REDIRECT_URI, TokenError, exchangeCode, refresh, waitForCallback, startLogin };
