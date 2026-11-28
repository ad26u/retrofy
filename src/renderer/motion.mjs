// Apple-style spring: response ~0.42s, damping fraction ~0.82 (a small overshoot).
const RESPONSE = 0.42;
const DAMPING_FRACTION = 0.82;
const stiffness = (2 * Math.PI / RESPONSE) ** 2;
export const SPRING = { stiffness, damping: 2 * DAMPING_FRACTION * Math.sqrt(stiffness) };

const SUB = 1 / 240;

export function springStep({ x, v }, target, dtMs, { stiffness: k, damping: c } = SPRING) {
  let dt = Math.min(dtMs / 1000, 2); // fixed small sub-steps keep long frame gaps stable
  while (dt > 0) {
    const h = Math.min(SUB, dt);
    v += (-k * (x - target) - c * v) * h;
    x += v * h;
    dt -= h;
  }
  return { x, v };
}

export const isSettled = ({ x, v }, target, eps = 0.01) => Math.abs(x - target) < eps && Math.abs(v) < eps * 10;
