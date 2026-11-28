const { generateVerifier, challengeFor, buildAuthUrl } = require('../../../src/main/auth/pkce');

test('verifier is 64 url-safe chars', () => {
  expect(generateVerifier()).toMatch(/^[A-Za-z0-9\-._~]{64}$/);
});
test('challenge matches RFC 7636 vector', () => {
  expect(challengeFor('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'))
    .toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
});
test('auth url has pkce params and exact scopes', () => {
  const u = new URL(buildAuthUrl({ clientId: 'cid', redirectUri: 'http://127.0.0.1:43821/callback', challenge: 'ch', state: 'st' }));
  expect(u.origin + u.pathname).toBe('https://accounts.spotify.com/authorize');
  expect(u.searchParams.get('code_challenge_method')).toBe('S256');
  expect(u.searchParams.get('response_type')).toBe('code');
  expect(u.searchParams.get('scope')).toBe('user-read-playback-state user-modify-playback-state user-read-currently-playing playlist-read-private playlist-read-collaborative user-library-read user-read-recently-played user-top-read');
});
