import { preloadImage } from './preload.mjs';

export function resolveBackground({ source, selectedTrack, nowPlaying, custom }) {
  if (custom && source?.kind !== 'search') return { type: custom.type, url: custom.url };
  const url = selectedTrack?.imageUrl || nowPlaying?.imageUrl;
  return url ? { type: 'cover', url } : null;
}

export function playerBackgroundOwner({ sources, contextUri, startedSource }) {
  if (contextUri) {
    const hit = sources.find(s => s.uri && s.uri === contextUri);
    if (hit) return hit;
    return startedSource && startedSource.uri === contextUri ? startedSource : null;
  }
  return startedSource || null;
}

const sameBg = (a, b) => (a && b ? a.type === b.type && a.url === b.url : a === b);

export function createBackgroundLayer(host) {
  let current = null;
  let active = null;
  let visible = null;
  const broken = new Set(); // custom files that failed to load: never tried (or flashed) again

  function build(bg, fallbackCover) {
    const layer = document.createElement('div');
    layer.className = 'bg-layer';
    if (bg.type === 'cover') {
      layer.classList.add('bg-cover');
      for (const cls of ['fog a', 'full', 'fog b']) {
        const el = document.createElement('div');
        el.className = cls;
        el.style.backgroundImage = `url("${bg.url}")`;
        layer.appendChild(el);
      }
    } else {
      const el = document.createElement(bg.type === 'video' ? 'video' : 'img');
      if (bg.type === 'video') Object.assign(el, { muted: true, loop: true, autoplay: true, playsInline: true });
      el.src = bg.url;
      el.addEventListener('error', () => {
        broken.add(bg.url);
        if (layer !== active || !visible || visible !== layer) return; // not on screen yet: readiness check handles it
        current = null;
        show(fallbackCover ? { type: 'cover', url: fallbackCover } : null);
      });
      layer.appendChild(el);
    }
    return layer;
  }

  const fallback = url => (url ? { type: 'cover', url } : null);

  function ready(bg, layer) {
    if (bg.type === 'cover' || bg.type === 'image') return preloadImage(bg.url);
    const v = layer.querySelector('video');
    return new Promise(res => {
      const t = setTimeout(() => res(true), 4000); // slow video: show it anyway
      v.addEventListener('loadeddata', () => { clearTimeout(t); res(true); }, { once: true });
      v.addEventListener('error', () => { clearTimeout(t); res(false); }, { once: true });
    });
  }

  function show(bg, { fallbackCover = null } = {}) {
    if (bg && bg.type !== 'cover' && broken.has(bg.url)) bg = fallback(fallbackCover);
    if (sameBg(bg, current)) return;
    current = bg;
    active = bg ? build(bg, fallbackCover) : null;
    const mine = active;
    const fadeOld = () => {
      const gone = visible;
      visible = mine;
      if (gone && gone !== mine) { gone.classList.remove('on'); setTimeout(() => gone.remove(), 700); }
    };
    if (!mine) { fadeOld(); return; }
    ready(bg, mine).then(ok => {
      if (mine !== active) { mine.remove(); return; } // a newer background won
      if (!ok && bg.type !== 'cover') { // broken custom file: never show it, go to the cover
        broken.add(bg.url);
        current = null;
        show(fallback(fallbackCover));
        return;
      }
      // Keep at most two layers: the one on screen now and the new one. Older fading ones go at once.
      host.querySelectorAll('.bg-layer').forEach(l => { if (l !== visible) l.remove(); });
      host.appendChild(mine);
      requestAnimationFrame(() => requestAnimationFrame(() => { if (mine === active) { mine.classList.add('on'); fadeOld(); } }));
    });
  }

  return { show };
}
