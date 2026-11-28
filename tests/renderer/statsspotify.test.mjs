// @vitest-environment jsdom
import { body, trk, until, wait, fakeAero } from './helpers.mjs';

let topCalls = [], logins = 0, needPerm = true, played = null;
beforeAll(async () => {
  localStorage.clear();
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  const a = fakeAero();
  a.stats = { spotifyTop: async range => {
    topCalls.push(range);
    if (needPerm) return { error: 'NEEDS_PERMISSION', message: 'x' };
    return { tracks: [trk('s1'), trk('s2')], artists: [{ id: 'ar', name: 'Daft Punk', imageUrl: 'https://i/ar' }] };
  } };
  a.auth.login = async () => { logins++; needPerm = false; return true; };
  a.player.play = async (src, t) => { played = t; return true; };
  window.aero = a;
  await import('../../src/renderer/app.mjs');
  await until(() => document.getElementById('library').classList.contains('on'));
  document.getElementById('stats-btn').click();
}, 15000);

const s = () => document.getElementById('stats');
const q = sel => s().querySelector(sel);

test('switching to "On Spotify" asks once for permission if the old login lacks it', async () => {
  q('[data-src="spotify"]').click();
  expect(await until(() => !q('.st-perm').hidden)).toBe(true);
  expect(q('.st-perm').textContent).toMatch(/permission/i);
  q('.st-perm .btn').click();
  expect(await until(() => logins === 1 && q('.st-perm').hidden)).toBe(true);
});

test('then shows your Spotify top songs and artists, with Spotify time ranges', async () => {
  expect(await until(() => q('.st-song .st-name')?.textContent === 'Song s1')).toBe(true);
  expect([...s().querySelectorAll('.st-artist .st-name')].map(e => e.textContent)).toEqual(['Daft Punk']);
  expect([...s().querySelectorAll('[data-range]')].map(b => b.textContent)).toEqual(['Last 4 weeks', '6 months', 'Year']);
  expect(q('.st-nums').hidden).toBe(true);           // Spotify gives rankings, not minutes
  expect(q('.st-song .st-count')).toBeNull();
  q('[data-range="all"]').click();
  expect(await until(() => topCalls.at(-1) === 'all')).toBe(true);
});

test('a Spotify top song plays when clicked', async () => {
  await until(() => q('.st-song'));
  q('.st-song').click();
  expect(await until(() => played?.uri === 'spotify:track:s1', 3000)).toBe(true);
});

test('back to "On Retrofy" shows your local history again', async () => {
  document.getElementById('stats-btn').click();
  q('[data-src="local"]').click();
  expect(q('.st-nums').hidden).toBe(false);
  expect(q('[data-range="week"]').textContent).toBe('This week');
});
