import fs from 'node:fs';
import { computeStackLayout, nextIndex } from '../../src/renderer/stack.mjs';

test('selected item is on top and centered', () => {
  const l = computeStackLayout(10, 4);
  expect(l[4].z).toBe(Math.max(...l.map(x => x.z)));
  expect(l[4].scale).toBeGreaterThan(l[3].scale);
});
test('empty list gives empty layout', () => expect(computeStackLayout(0, 0)).toEqual([]));
test('selected cover sits at the same top regardless of index', () => {
  expect(computeStackLayout(10, 0)[0].top).toBe(computeStackLayout(10, 7)[7].top);
});
test('nextIndex clamps wheel moves to the list', () => {
  expect(nextIndex(0, -1, 5)).toBe(0);
  expect(nextIndex(4, 1, 5)).toBe(4);
  expect(nextIndex(2, 1, 5)).toBe(3);
  expect(nextIndex(0, 1, 0)).toBe(0);
});

test('crate feel: selected case stands upright, earlier cases tip forward, later cases lean back', () => {
  const l = computeStackLayout(10, 4);
  expect(l[4].rotateX).toBe(0);
  expect(l[3].rotateX).toBeGreaterThan(30);
  expect(l[5].rotateX).toBeLessThan(-30);
});
test('crate feel: tipped cases pack tighter than the gap around the selected case', () => {
  const l = computeStackLayout(10, 4);
  expect(l[6].top - l[5].top).toBeLessThan(l[5].top - l[4].top);
  expect(l[3].top - l[2].top).toBeLessThan(l[4].top - l[3].top);
});

test('pile is clearly visible: moderate tilt, readable step, thick edges, 6 each side', () => {
  const l = computeStackLayout(14, 7);
  const step = Math.abs(l[5].top - l[6].top);
  expect(step).toBeGreaterThanOrEqual(14);
  expect(step).toBeLessThanOrEqual(24);
  expect(l[6].rotateX).toBeGreaterThanOrEqual(45);
  expect(l[6].rotateX).toBeLessThanOrEqual(62);
  expect(l[1].visible).toBe(true);
  expect(l[0].visible).toBe(false);
  expect(l[6].tilted).toBe(true);
  expect(l[7].tilted).toBe(false);
  expect(l[8].tilted).toBe(true);
  expect(Math.abs(l[3].rotateZ)).toBeLessThanOrEqual(3);
  const css = fs.readFileSync('src/renderer/styles/aero.css', 'utf8');
  expect(css).toMatch(/\.cover\.tilted\{[^}]*0 \d+px 0 /);
});
