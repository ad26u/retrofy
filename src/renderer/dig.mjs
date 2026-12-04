// Dig: pull a few random songs off the shelf.
export function pickSet(count, n, rng = Math.random) {
  const want = Math.min(n, count), out = [];
  while (out.length < want) {
    const i = Math.floor(rng() * count);
    if (!out.includes(i)) out.push(i);
  }
  return out;
}

export function swapPick(set, k, count, rng = Math.random) {
  const out = set.slice();
  if (count <= set.length) return out;
  let i;
  do i = Math.floor(rng() * count); while (set.includes(i));
  out[k] = i;
  return out;
}
