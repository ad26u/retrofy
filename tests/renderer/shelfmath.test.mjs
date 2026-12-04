import { shelfPose, scrubIndex, SHELF_FEEL, wheelTarget } from '../../src/renderer/shelfLayout.mjs';
import { pickSet, swapPick } from '../../src/renderer/dig.mjs';

const feel = { g1: 150, g: 34, ry: 72, z: -130, lift: 58 };

test('the focused item faces you, pulled forward and fully out', () => {
  const p = shelfPose(0, feel);
  expect(p).toMatchObject({ x: 0, ry: 0, pull: 1, shade: 0 });
  expect(p.z).toBe(50);
  expect(p.y).toBe(-58);
});

test('neighbours turn away and pack tighter the further they are', () => {
  const r1 = shelfPose(1, feel), r3 = shelfPose(3, feel), l3 = shelfPose(-3, feel);
  expect(r1).toMatchObject({ x: 150, ry: -72, pull: 0, z: -130, y: 0 });
  expect(r3.x).toBe(150 + 2 * 34);
  expect(l3.x).toBe(-(150 + 2 * 34));
  expect(l3.ry).toBe(72);
  expect(r3.shade).toBeGreaterThan(0);
});

test('half way between items blends smoothly', () => {
  const p = shelfPose(0.5, feel);
  expect(p.x).toBeCloseTo(75);
  expect(p.pull).toBeCloseTo(0.5);
});

test('every era has its own shelf feel', () => {
  for (const t of ['vinyls', 'y2k', 'aero', 'xp', 'ipod']) expect(SHELF_FEEL[t].g1).toBeGreaterThan(0);
});

test('mouse position maps straight onto the shelf and stays inside it', () => {
  expect(scrubIndex(100, 100, 1000, 11)).toBe(0);
  expect(scrubIndex(600, 100, 1000, 11)).toBe(5);
  expect(scrubIndex(5000, 100, 1000, 11)).toBe(10);
  expect(scrubIndex(-50, 100, 1000, 11)).toBe(0);
  expect(scrubIndex(300, 100, 1000, 1)).toBe(0);
});

test('a wheel notch moves exactly one item', () => {
  expect(wheelTarget(4.4, 1, 10)).toBe(5);
  expect(wheelTarget(4.6, -1, 10)).toBe(4);
  expect(wheelTarget(9, 1, 10)).toBe(9);
  expect(wheelTarget(0, -1, 10)).toBe(0);
});

test('dig picks distinct songs, never more than there are', () => {
  let s = 0.1; const rng = () => (s = (s * 9301 + 0.49297) % 1);
  const set = pickSet(20, 3, rng);
  expect(set).toHaveLength(3);
  expect(new Set(set).size).toBe(3);
  expect(pickSet(2, 5, rng).sort()).toEqual([0, 1]);
  expect(pickSet(0, 3, rng)).toEqual([]);
});

test('changing one pick gives a song not already in the set', () => {
  let s = 0.3; const rng = () => (s = (s * 9301 + 0.49297) % 1);
  const set = [0, 1, 2];
  const next = swapPick(set, 1, 4, rng);
  expect(next[0]).toBe(0); expect(next[2]).toBe(2);
  expect(next[1]).toBe(3);
  expect(swapPick([0, 1], 0, 2, rng)).toEqual([0, 1]); // nothing else to swap in
});
