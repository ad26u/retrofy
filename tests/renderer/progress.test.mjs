import { interpolateProgress, formatTime } from '../../src/renderer/progress.mjs';

test('advances by elapsed time when playing', () =>
  expect(interpolateProgress({ progressMs: 1000, durationMs: 10000, isPlaying: true, sampledAt: 5000 }, 6500)).toBe(2500));
test('frozen when paused', () =>
  expect(interpolateProgress({ progressMs: 1000, durationMs: 10000, isPlaying: false, sampledAt: 5000 }, 9000)).toBe(1000));
test('clamped at duration', () =>
  expect(interpolateProgress({ progressMs: 9000, durationMs: 10000, isPlaying: true, sampledAt: 0 }, 50000)).toBe(10000));
test('formatTime gives m:ss', () => {
  expect(formatTime(0)).toBe('0:00');
  expect(formatTime(65_400)).toBe('1:05');
});

import { reconcileSample, displayProgress } from '../../src/renderer/progress.mjs';

test('a small drift from a new Spotify sample is eased in, not snapped', () => {
  const prev = { trackId: 'a', progressMs: 10000, durationMs: 200000, isPlaying: true, sampledAt: 0 };
  const next = { trackId: 'a', progressMs: 10700, durationMs: 200000, isPlaying: true, sampledAt: 1000 };
  const r = reconcileSample(prev, next, 1000);
  expect(displayProgress(r, 1000)).toBeCloseTo(11000, 0);
  const later = displayProgress(r, 1600);
  expect(later).toBeGreaterThan(11300);
  expect(later).toBeLessThan(11600);
  expect(displayProgress(r, 3000)).toBeCloseTo(12700, 0);
});
test('display time never runs backwards while easing a drift', () => {
  const prev = { trackId: 'a', progressMs: 10000, durationMs: 200000, isPlaying: true, sampledAt: 0 };
  const next = { trackId: 'a', progressMs: 10200, durationMs: 200000, isPlaying: true, sampledAt: 1000 };
  const r = reconcileSample(prev, next, 1000);
  let last = -1;
  for (let t = 1000; t < 3000; t += 16) { const p = displayProgress(r, t); expect(p).toBeGreaterThanOrEqual(last); last = p; }
});
test('a big jump (seek, new song, pause) snaps right away', () => {
  const prev = { trackId: 'a', progressMs: 10000, durationMs: 200000, isPlaying: true, sampledAt: 0 };
  expect(displayProgress(reconcileSample(prev, { ...prev, progressMs: 90000, sampledAt: 1000 }, 1000), 1000)).toBe(90000);
  expect(displayProgress(reconcileSample(prev, { ...prev, trackId: 'b', progressMs: 500, sampledAt: 1000 }, 1000), 1000)).toBe(500);
  expect(displayProgress(reconcileSample(prev, { ...prev, isPlaying: false, progressMs: 10800, sampledAt: 1000 }, 1000), 1000)).toBe(10800);
  expect(displayProgress(reconcileSample(null, { ...prev, sampledAt: 1000 }, 1000), 1000)).toBe(10000);
});
