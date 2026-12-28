// The light of the everyday view. The wall, the board, the lamp and the table were worked out in Blender as the same room you
// step into (rooms-src/home.py); this gives everything that stands there live (songs, crates, player, knob) that same light:
// a panorama of the room around them, and its lamps as softboxes.
import { THREE } from './kit.mjs';

const HOME = new URL('../home/', import.meta.url);
export const VIEW = { w: 224, up: 72, down: 56 };   // what the wall picture covers (units of the shelf; its board's top is 0)
// key: the sun or the moon through the window; front: the soft light from behind you; lamp: the one on the wall. [colour, strength]
const LIGHT = {
  vinyls: { day: { key: [0xffe2c4, 1.5], front: [0xffeedd, 5.2], lamp: [0xff9a4a, 18], room: 1.5, side: [0xffd2ac, 5] }, night: { key: [0x9db8ff, .5], front: [0xffe0c6, 4.2], lamp: [0xff9242, 16], room: 1.2, side: [0xff9c58, 2] } },
  y2k: { day: { key: [0xc4b4ff, 1.2], front: [0xf6e6ff, 5], lamp: [0xff48b8, 14], room: 2.2, side: [0x7f9cff, 4] }, night: { key: [0x7f8cff, .45], front: [0xecd8ff, 4], lamp: [0xff48b8, 14], room: 1.8, side: [0x6078ff, 3] } },
  aero: { day: { key: [0xffe3bd, 1.7], front: [0xf4faff, 4.6], lamp: [0xffd9a8, 5], room: 1.1, side: [0x9fe4ff, 3] }, night: { key: [0x9fd8ff, .6], front: [0xd8ecff, 3.6], lamp: [0x58d8ff, 9], room: 1.2, side: [0x3fc0ff, 3] } },
  tokyo: { day: { key: [0xffd2a4, .9], front: [0xffeedd, 4.8], lamp: [0xff9a50, 16], room: 2.4, side: [0x8fa4ff, 3] }, night: { key: [0x8fa4ff, .4], front: [0xffe4cc, 4], lamp: [0xff9a50, 14], room: 2, side: [0x7f94ff, 2.4] } },
  ipod: { day: { key: [0xffd0a0, 1.5], front: [0xfff2e6, 4.8], lamp: [0xffb070, 14], room: 1.1, side: [0xfff0e0, 3] }, night: { key: [0x9db8ff, .5], front: [0xffe8d4, 4], lamp: [0xffa860, 14], room: 1, side: [0xffb27a, 2] } },
};
export const lightOf = (theme, night) => (LIGHT[theme] || LIGHT.vinyls)[night ? 'night' : 'day'];

// Radiance pictures (.hdr): four bytes a pixel, colour and a shared exponent, packed row by row.
export function readHdr(buf) {
  const d = new Uint8Array(buf); let i = 0; while (!(d[i] === 10 && d[i + 1] === 10)) if (++i > 4096) throw new Error('home: not an .hdr');
  let j = i += 2; while (d[j] !== 10) j++; const m = /-Y (\d+) \+X (\d+)/.exec(String.fromCharCode(...d.subarray(i, j))); if (!m) throw new Error('home: .hdr size');
  const h = +m[1], w = +m[2], px = new Float32Array(w * h * 4), row = new Uint8Array(w * 4); let o = j + 1;
  for (let y = 0; y < h; y++) {
    if (d[o] === 2 && d[o + 1] === 2) { o += 4; for (let c = 0; c < 4; c++) for (let x = 0; x < w;) { let n = d[o++]; if (n > 128) { n -= 128; const v = d[o++]; while (n--) row[x++ * 4 + c] = v; } else while (n--) row[x++ * 4 + c] = d[o++]; } }
    else { row.set(d.subarray(o, o + w * 4)); o += w * 4; }
    for (let x = 0; x < w; x++) { const k = 2 ** (row[x * 4 + 3] - 136), q = (y * w + x) * 4; px[q] = row[x * 4] * k; px[q + 1] = row[x * 4 + 1] * k; px[q + 2] = row[x * 4 + 2] * k; px[q + 3] = 1; }
  }
  return { w, h, px };
}
const seen = new Map();
const panorama = name => { if (!seen.has(name)) seen.set(name, fetch(new URL(`${name}-env.hdr`, HOME)).then(r => { if (!r.ok && r.status) throw new Error(`home: ${name} ${r.status}`); return r.arrayBuffer(); }).then(readHdr).catch(e => { seen.delete(name); throw e; })); return seen.get(name); };

async function around(renderer, theme, night) {
  const p = await panorama(`${theme}-${night ? 'night' : 'day'}`), L = lightOf(theme, night), s = new THREE.Scene();
  const t = new THREE.DataTexture(p.px, p.w, p.h, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
  // the picture's middle is the wall (-z), its right side is on your right (+x)
  s.add(new THREE.Mesh(new THREE.SphereGeometry(60, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { t: { value: t }, k: { value: L.room } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform sampler2D t;uniform float k;varying vec3 p;void main(){vec3 d=normalize(p);vec2 u=vec2(atan(d.x,-d.z)/6.2831853+.5,.5-asin(clamp(d.y,-1.,1.))/3.1415927);gl_FragColor=vec4(texture2D(t,u).rgb*k,1.);}' })));
  const box = (w, h, x, y, z, [c, k]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  box(70, 34, 0, 20, 50, L.front); box(9, 34, -46, 14, 14, L.side); box(16, 12, -34, 34, 26, [L.key[0], L.key[1] * 5]); box(9, 7, 24, 24, -8, L.lamp); box(5, 30, 48, 10, 4, [L.lamp[0], L.lamp[1] * .3]);
  const g = new THREE.PMREMGenerator(renderer), rt = g.fromScene(s, .008); g.dispose(); t.dispose(); s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); return rt;
}

// Keeps a scene in the room's light, whichever era and time of day it is. key/rim: its lamps that throw shadows. changed(): draw again.
export function liveIn(renderer, scene, { key, rim, k = 1, changed = () => {} } = {}) {
  let now = '', rt = null, gone = false; const old = scene.environment;
  const look = async () => {
    const theme = document.body.dataset.theme, night = document.body.classList.contains('dark'), want = `${theme}-${night}`; if (!theme || want === now) return; now = want;
    try { const got = await around(renderer, theme, night); if (gone || now !== want) { got.dispose(); return; } rt?.dispose(); rt = got; } catch (e) { console.warn('[home]', e.message); return; }   // the studio light stays
    const L = lightOf(theme, night); scene.environment = rt.texture; scene.environmentIntensity = k; scene.userData.home = L;
    if (key) { key.color.set(L.key[0]); key.intensity = L.key[1]; } if (rim) { rim.color.set(L.lamp[0]); rim.intensity = L.lamp[1] * .07; rim.position.set(60, 46, 10); }
    changed();
  };
  const mo = new MutationObserver(look); mo.observe(document.body, { attributes: true, attributeFilter: ['data-theme', 'class'] }); look();
  return () => { gone = true; mo.disconnect(); rt?.dispose(); scene.environment = old; };
}
