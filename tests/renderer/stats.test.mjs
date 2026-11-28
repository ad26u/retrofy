// @vitest-environment jsdom
import { body, until, wait, fakeAero } from './helpers.mjs';

const now = Date.now();
const p = (id, artists, agoDays) => ({ uri: 'spotify:track:' + id, id, name: 'Song ' + id, artists, imageUrl: 'https://i/' + id, at: now - agoDays * 86400000 });
const pad = n => String(n).padStart(2, '0');
const today = (() => { const d = new Date(now); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; })();
let played = null;

beforeAll(async () => {
  localStorage.clear();
  localStorage.setItem('aero.history', JSON.stringify({
    plays: [p('a', 'Daft Punk', 1), p('a', 'Daft Punk', 2), p('b', 'Justice', 3), p('old', 'Old Band', 20)],
    ms: { [today]: 125 * 60000 },
  }));
  document.body.innerHTML = body;
  globalThis.requestAnimationFrame = cb => setTimeout(cb, 16);
  const a = fakeAero();
  a.player.play = async (src, t) => { played = { src, t }; return true; };
  window.aero = a;
  await import('../../src/renderer/app.mjs');
  await until(() => document.getElementById('library').classList.contains('on'));
}, 15000);

const panel = () => document.getElementById('stats');
const key = k => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));

test('the Listened button opens your week: time, plays, top songs and artists', () => {
  document.getElementById('stats-btn').click();
  expect(panel().hidden).toBe(false);
  expect(panel().querySelector('.st-time').textContent).toBe('2 h 5 min');
  expect(panel().querySelector('.st-plays').textContent).toBe('3');
  const songs = [...panel().querySelectorAll('.st-song .st-name')].map(e => e.textContent);
  expect(songs).toEqual(['Song a', 'Song b']);
  expect(panel().querySelector('.st-song .st-count').textContent).toBe('2 plays');
  expect([...panel().querySelectorAll('.st-artist .st-name')].map(e => e.textContent)).toEqual(['Daft Punk', 'Justice']);
});

test('All time includes older plays', () => {
  panel().querySelector('[data-range="all"]').click();
  expect(panel().querySelector('[data-range="all"]').getAttribute('aria-pressed')).toBe('true');
  expect(panel().querySelector('.st-plays').textContent).toBe('4');
});

test('Esc closes it, S opens it again', () => {
  key('Escape');
  expect(panel().hidden).toBe(true);
  key('s');
  expect(panel().hidden).toBe(false);
});

test('clicking a top song plays it', async () => {
  panel().querySelector('.st-song').click();
  expect(await until(() => played, 3000)).toBe(true);
  expect(played.t.uri).toBe('spotify:track:a');
  expect(panel().hidden).toBe(true);
}, 8000);
