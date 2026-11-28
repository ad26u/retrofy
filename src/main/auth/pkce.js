const crypto = require('node:crypto');

const SCOPES = 'user-read-playback-state user-modify-playback-state user-read-currently-playing playlist-read-private playlist-read-collaborative user-library-read user-read-recently-played user-top-read';
const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';

function generateVerifier() {
  const bytes = crypto.randomBytes(64);
  let out = '';
  for (const b of bytes) out += CHARS[b % CHARS.length];
  return out;
}

function challengeFor(verifier) {
  return crypto.createHash('sha256').update(verifier).digest('base64url');
}

function buildAuthUrl({ clientId, redirectUri, challenge, state }) {
  const u = new URL('https://accounts.spotify.com/authorize');
  u.search = new URLSearchParams({
    client_id: clientId, response_type: 'code', redirect_uri: redirectUri,
    code_challenge_method: 'S256', code_challenge: challenge, state, scope: SCOPES,
  }).toString();
  return u.toString();
}

module.exports = { SCOPES, generateVerifier, challengeFor, buildAuthUrl };
