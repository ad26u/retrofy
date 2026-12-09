// The playing song's cover, hung on the wall behind the shelf: a print the shelf partly hides, and a soft
// wash of its colours over the room. Each era frames it its own way (eras.css). When the song changes, the next
// cover fades in over the old one once it has loaded, so the wall never flashes empty.
const pct = c => '%' + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0');
const cssUrl = url => `url("${String(url).replace(/['"\\()\s<>]/g, pct)}")`;

function loadImage(url) {
  return new Promise(res => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = img.onerror = () => res();
    setTimeout(res, 4000);                    // a slow cover still shows, just later
    img.src = url;
  });
}

export function createWallArt(root, { preload = loadImage } = {}) {
  root.innerHTML = '<div class="layer"><i class="wash"></i><i class="print"></i></div><div class="layer"><i class="wash"></i><i class="print"></i></div>';
  const layers = [...root.children];
  let front = 0, current = null;
  return {
    get url() { return current; },
    async set(url) {
      url = url || null;
      if (url === current) return;
      current = url;
      if (!url) { layers.forEach(l => l.classList.remove('on')); return; }
      await preload(url);
      if (current !== url) return;            // the song changed while this cover was loading
      const next = layers[1 - front], old = layers[front];
      next.style.setProperty('--art', cssUrl(url));
      next.classList.add('on'); old.classList.remove('on');
      front = 1 - front;
    },
  };
}

let shared = null;
// The one on the library screen.
export function wall() {
  if (!shared) {
    const el = document.getElementById('wallart');
    shared = el ? createWallArt(el) : { set() {}, url: null };
  }
  return shared;
}
