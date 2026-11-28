import { createListenLog, summarize, COUNT_AFTER_MS } from '../../src/renderer/history.mjs';

const T = (id, artists = 'Artist ' + id) => ({ id, uri: 'spotify:track:' + id, name: 'Song ' + id, artists, imageUrl: 'img' + id });
const DAY = 86400000;
const BASE = new Date(2026, 10, 25, 12, 0, 0).getTime();

function play(log, track, ms, start) {
  for (let t = 0; t <= ms; t += 1500) log.tick(track, true, start + t);
  return start + ms;
}

test('a song counts as played after 30 seconds of listening, once', () => {
  const log = createListenLog();
  play(log, T('a'), 20000, BASE);
  expect(log.data().plays).toHaveLength(0);
  play(log, T('a'), 60000, BASE + 21500);
  expect(log.data().plays).toHaveLength(1);
  expect(COUNT_AFTER_MS).toBe(30000);
});

test('paused time and long gaps (sleep, lag) do not count as listening', () => {
  const log = createListenLog();
  log.tick(T('a'), true, BASE);
  for (let t = 1500; t < 120000; t += 1500) log.tick(T('a'), false, BASE + t);
  log.tick(T('a'), true, BASE + 10 * 60000); // woke up 10 min later
  expect(log.data().plays).toHaveLength(0);
  const s = summarize(log.data(), BASE + 11 * 60000, 7);
  expect(s.minutes).toBeLessThan(1);
});

test('summary: minutes, plays, top songs and top artists for the week', () => {
  const log = createListenLog();
  let t = BASE - 2 * DAY;
  for (let i = 0; i < 3; i++) { t = play(log, T('a', 'Daft Punk'), 40000, t + 2000); t = play(log, T('b'), 1, t + 2000); }
  t = play(log, T('c', 'Daft Punk, Pharrell'), 40000, t + 2000);
  t = play(log, T('d'), 40000, t + 2000);
  const s = summarize(log.data(), BASE, 7);
  expect(s.plays).toBe(5);
  expect(s.topTracks[0].track.name).toBe('Song a');
  expect(s.topTracks[0].count).toBe(3);
  expect(s.topArtists[0]).toEqual({ name: 'Daft Punk', count: 4 });
  expect(s.minutes).toBeGreaterThanOrEqual(3);
  expect(s.minutes).toBeLessThan(4);
});

test('the week leaves out older plays, all-time keeps them', () => {
  const log = createListenLog();
  play(log, T('old'), 40000, BASE - 20 * DAY);
  play(log, T('new'), 40000, BASE - DAY);
  expect(summarize(log.data(), BASE, 7).topTracks.map(x => x.track.name)).toEqual(['Song new']);
  expect(summarize(log.data(), BASE, null).plays).toBe(2);
});

test('history survives a restart through the saved data', () => {
  let saved = null;
  const log = createListenLog({ save: d => { saved = JSON.stringify(d); } });
  play(log, T('a'), 40000, BASE);
  log.flush(BASE + 40000); // on quit, the last seconds are saved too
  const again = createListenLog({ load: () => JSON.parse(saved) });
  expect(again.data().plays).toHaveLength(1);
  expect(summarize(again.data(), BASE + 41000, 7).minutes).toBeGreaterThan(0.6);
});

test('very old history is trimmed so storage stays small', () => {
  const log = createListenLog();
  play(log, T('ancient'), 40000, BASE - 200 * DAY);
  play(log, T('now'), 40000, BASE);
  expect(log.data().plays.map(p => p.name)).toEqual(['Song now']);
  expect(Object.keys(log.data().ms).every(k => k >= '2026-05')).toBe(true);
});

test('an empty history gives a clean empty summary', () => {
  expect(summarize(createListenLog().data(), BASE, 7)).toEqual({ minutes: 0, plays: 0, topTracks: [], topArtists: [] });
});

test('slow checks while the window is hidden (every ~10s) still count as listening', () => {
  const log = createListenLog();
  for (let t = 0; t <= 40000; t += 10000) log.tick(T('bg'), true, BASE + t);
  expect(log.data().plays).toHaveLength(1);
});
