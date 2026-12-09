// Shared parts for the real 3D players: three.js, textures drawn in code, springs and easing,
// and the song's cover as a texture (with a drawn stand-in until, or unless, the real one loads).
import * as THREE from '../vendor/three/three.module.min.js';
export { THREE };
export { RoundedBoxGeometry } from '../vendor/three/geometries/RoundedBoxGeometry.js';

export const rnd = (a, b) => a + Math.random() * (b - a);

export function canvasTex(w, h, draw, { srgb = true, repeat } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

// A canvas redrawn every frame (displays, screens).
export function liveTex(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return { c, g: c.getContext('2d'), t };
}

export function mesh(geo, mat, { cast = true, recv = false } = {}) {
  const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; return m;
}

// ---------- motion ----------
export function spring(s, t, dt, f = 1.2, z = .7) {
  const k = (2 * Math.PI * f) ** 2, c = 2 * z * Math.sqrt(k);
  let d = Math.min(dt, .05);
  while (d > 0) { const h = Math.min(d, 1 / 240); s.v += (-k * (s.x - t) - c * s.v) * h; s.x += s.v * h; d -= h; }
}
export const seg = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
export const eio = t => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);   // ease in and out
export const eout = t => 1 - (1 - t) ** 3;                                       // arrive gently
export const ein = t => t * t * t;                                               // leave gently
export const lerp = (a, b, k) => a + (b - a) * k;
export const lerp3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
export const bez = (p0, p1, p2, u) => p0.map((v, i) => (1 - u) * (1 - u) * v + 2 * (1 - u) * u * p1[i] + u * u * p2[i]);
export const once = (t, prev, at) => t >= at && prev < at;

// ---------- the song ----------
export const titleOf = t => String(t?.name || 'Retrofy');
export const artistOf = t => String(t?.artists || '');

// The cover as a square canvas: a calm drawn stand-in at once, then the real cover when it arrives.
// Covers load with CORS so the canvas stays clean for WebGL; if the host refuses, the stand-in stays.
export function coverCanvas(track, color = '#c8323a', onReady = () => {}) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = color; g.fillRect(0, 0, 512, 512);
  g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(330, 300, 170, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.92)'; g.font = 'bold 40px Inter, Arial, sans-serif';
  wrapText(g, titleOf(track), 32, 80, 448, 46, 3);
  g.font = '28px Inter, Arial, sans-serif'; g.fillStyle = 'rgba(255,255,255,.75)'; g.fillText(artistOf(track).slice(0, 30), 32, 470);
  const url = track?.imageUrl;
  if (url && /^(https:\/\/|data:image\/)/.test(url)) {
    const img = new Image(); img.crossOrigin = 'anonymous'; img.decoding = 'async';
    img.onload = () => { try { g.drawImage(img, 0, 0, 512, 512); onReady(c); } catch { /* keep the stand-in */ } };
    img.src = url;
  }
  return c;
}

export function wrapText(g, txt, x, y, maxW, lh, maxLines = 2) {
  let line = '', n = 0;
  for (const word of String(txt).split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (g.measureText(next).width > maxW && line) {
      g.fillText(line, x, y + n * lh); line = word;
      if (++n >= maxLines) return;
    } else line = next;
  }
  if (line) g.fillText(line, x, y + n * lh);
}

// A texture made from the cover; it refreshes itself when the real cover arrives.
export function coverTexture(track, color) {
  let tex = null;
  const c = coverCanvas(track, color, () => { if (tex) tex.needsUpdate = true; });
  tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

// Shared finishes. Each player makes its own set, so a colour change on one never touches another.
export function finishes() {
  return {
    chrome: new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: .08 }),
    satin: new THREE.MeshStandardMaterial({ color: 0xd6d8dc, metalness: 1, roughness: .28 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x18191c, metalness: .2, roughness: .55 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: .95 }),
    white: new THREE.MeshPhysicalMaterial({ color: 0xf6f7f8, roughness: .25, clearcoat: 1, clearcoatRoughness: .06 }),
  };
}

// Turns a stored GLB (base64) into a scene, without any network or file access.
export async function parseGLB(b64) {
  const { GLTFLoader } = await import('../vendor/three/loaders/GLTFLoader.js');
  const bytes = Uint8Array.from(atob(b64), ch => ch.charCodeAt(0)).buffer;
  return (await new GLTFLoader().parseAsync(bytes, '')).scene;
}
export function part(scene, name, mat) {
  const o = scene.getObjectByName(name).clone(true);
  o.traverse(m => { if (m.isMesh) { m.material = mat; m.castShadow = true; m.receiveShadow = true; } });
  return o;
}

// ---------- changing the song like a person would ----------
// One timeline for every player. With a song already in, the old one pops/lifts first and leaves toward the
// shelf while the new one is already on its way in (the two pass each other, like one hand trading for another);
// then the new one is seated and the lid/door/flap closes. Times in seconds.
export function plan(hasOld) {
  return hasOld
    ? { open: [0, .35], out: [.2, 1.05], in: [.55, 1.35], seat: [1.3, 1.8], close: [1.8, 2.15], end: 2.3 }
    : { open: [0, .35], out: null, in: [.1, .85], seat: [.8, 1.3], close: [1.3, 1.65], end: 1.8 };
}
export const within = (t, w) => (w ? seg(t, w[0], w[1]) : 0);
// The old one: up off its seat first, then away along a curve toward the shelf side.
export function leave(u, seat, hover, via, aside) {
  const up = eio(Math.min(1, u / .35)), go = eio(Math.max(0, (u - .3) / .7));
  return go > 0 ? bez(hover, via, aside, go) : lerp3(seat, hover, up);
}
// The new one: arrives along its own curve (higher and nearer than the old one leaves), settles over the seat.
export const arrive = (u, away, via, hover) => bez(away, via, hover, eout(u));

// A button you can press with the mouse in focus mode: it goes in and springs back.
export function pushButton(obj, action, label, { dir = [0, -1, 0], depth = .25 } = {}) {
  const base = obj.position.clone(), s = { x: 0, v: 0 };
  let held = 0;
  return {
    obj, action, label,
    press() { held = .12; },
    update(dt) {
      if (held > 0) held -= dt;
      spring(s, held > 0 ? 1 : 0, dt, 4, .55);
      obj.position.set(base.x + dir[0] * depth * s.x, base.y + dir[1] * depth * s.x, base.z + dir[2] * depth * s.x);
    },
  };
}
