// Fetch + decode an image before it is shown, so nothing pops in half-drawn.
// Always resolves (true = ready, false = broken/slow) so callers never hang.
const cache = new Map();

export function preloadImage(url, { timeout = 1500 } = {}) {
  if (!url) return Promise.resolve(false);
  if (cache.has(url)) return cache.get(url);
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  const loaded = typeof img.decode === 'function'
    ? img.decode().then(() => true, () => false)
    : new Promise(res => { img.onload = () => res(true); img.onerror = () => res(false); });
  const p = Promise.race([
    loaded,
    new Promise(res => setTimeout(() => res(false), timeout)),
  ]);
  cache.set(url, p);
  p.then(ok => { if (!ok) cache.delete(url); });
  return p;
}

export const _resetPreload = () => cache.clear();
