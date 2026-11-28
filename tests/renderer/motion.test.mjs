import { springStep, SPRING, isSettled } from '../../src/renderer/motion.mjs';

function run(from, to, ms, v = 0) {
  let s = { x: from, v };
  const trail = [];
  for (let t = 0; t < ms; t += 16) { s = springStep(s, to, 16); trail.push(s.x); }
  return { s, trail };
}

test('spring reaches its target and settles', () => {
  const { s } = run(0, 100, 1500);
  expect(Math.abs(s.x - 100)).toBeLessThan(0.05);
  expect(isSettled(s, 100)).toBe(true);
});
test('spring overshoots a little, like Apple springs (not a dead ease curve)', () => {
  const { trail } = run(0, 100, 1500);
  const peak = Math.max(...trail);
  expect(peak).toBeGreaterThan(100.3);
  expect(peak).toBeLessThan(108);
});
test('spring is quick: most of the way there in ~250ms', () => {
  const { trail } = run(0, 100, 250);
  expect(trail.at(-1)).toBeGreaterThan(80);
});
test('spring keeps its speed when the target changes mid-move (interruptible)', () => {
  let s = { x: 0, v: 0 };
  for (let t = 0; t < 100; t += 16) s = springStep(s, 100, 16);
  const v = s.v;
  s = springStep(s, 200, 16);
  expect(s.v).toBeGreaterThan(v * 0.9);
});
test('a huge frame gap does not explode the spring', () => {
  const s = springStep({ x: 0, v: 0 }, 100, 2000);
  expect(Number.isFinite(s.x)).toBe(true);
  expect(Math.abs(s.x - 100)).toBeLessThan(5);
});
test('spring constants are exported', () => { expect(SPRING.stiffness).toBeGreaterThan(0); });
