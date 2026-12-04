// Where each item on the shelf sits, given how far it is from the one in focus (d, in items).
// The focused item faces you and comes forward; the others turn away and pack together.
export const SHELF_FEEL = {
  vinyls: { g1: 150, g: 34, ry: 72, z: -130, lift: 58 },
  y2k: { g1: 128, g: 26, ry: 74, z: -120, lift: 46 },
  aero: { g1: 160, g: 18, ry: 76, z: -130, lift: 40 },
  xp: { g1: 160, g: 18, ry: 76, z: -130, lift: 40 },
  ipod: { g1: 160, g: 18, ry: 76, z: -130, lift: 40 },
};

const n0 = v => v || 0; // no negative zero

export function shelfPose(d, f) {
  const a = Math.min(Math.abs(d), 1), s = Math.sign(d);
  return {
    x: n0(s * (f.g1 * a + f.g * Math.max(Math.abs(d) - 1, 0))),
    ry: n0(-s * f.ry * a),
    z: n0(f.z * a + (1 - a) * 50),
    y: n0(-(1 - a) * f.lift),
    pull: 1 - a,
    shade: a * 0.42,
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// The mouse x maps straight onto the shelf: far left is the first song, far right the last.
export function scrubIndex(x, left, span, count) {
  if (count <= 1 || span <= 0) return 0;
  return clamp((x - left) / span * (count - 1), 0, count - 1);
}

export function wheelTarget(current, dir, count) {
  return clamp(Math.round(current) + dir, 0, Math.max(0, count - 1));
}
