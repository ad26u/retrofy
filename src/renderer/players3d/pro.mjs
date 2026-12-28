// The workshop every 3D object in Retrofy is made in: shapes with real edges, surfaces, printed labels, a photo
// studio to reflect, and the one way a song is changed (the old one leaves while the new one comes in).
import { THREE, RoundedBoxGeometry, spring, seg, eio, eout, lerp3, bez, once, plan, within, leave, arrive, pushButton, coverCanvas, titleOf, artistOf } from './kit.mjs';
import { toCreasedNormals } from '../vendor/three/utils/BufferGeometryUtils.js';
export { THREE, RoundedBoxGeometry, spring, seg, eio, eout, lerp3, bez, pushButton, titleOf, artistOf };

export const TAU = Math.PI * 2;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const std = o => new THREE.MeshStandardMaterial(o), phy = o => new THREE.MeshPhysicalMaterial(o);
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ease = (s, k, t, dt) => s + (t - s) * (1 - Math.exp(-dt * k));
let seed = 11;
export const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };

// A rounded rectangle whose corners ease into the straights (no visible join in the reflections).
export function rr(w, h, r) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2; r = Math.min(r * 1.28, x, y); const c = r * .36;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.bezierCurveTo(x - c, -y, x, -y + c, x, -y + r);
  s.lineTo(x, y - r); s.bezierCurveTo(x, y - c, x - c, y, x - r, y);
  s.lineTo(-x + r, y); s.bezierCurveTo(-x + c, y, -x, y - c, -x, y - r);
  s.lineTo(-x, -y + r); s.bezierCurveTo(-x, -y + c, -x + c, -y, -x + r, -y); return s;
}
export const circ = (x, y, r) => { const p = new THREE.Path(); p.absarc(x, y, r, 0, TAU, true); return p; };
export const smooth = (g, a = .62) => toCreasedNormals(g, a);
// Extrude toward +z with a real edge fillet; ys: the same lying flat, growing upward.
export function ext(shape, d, b = .2, seg = 5, cs = 20) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(.001, d - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: seg, curveSegments: cs });
  g.translate(0, 0, b); return smooth(g);
}
export const slab = (w, d, r, h, b, seg) => ext(rr(w, d, r), h, b, seg).rotateX(-Math.PI / 2);
// Give the outline bottom to top going outward; `inn` is for surfaces listed from the centre out (dishes, lips).
export const inn = (pts, seg) => lathe([...pts].reverse(), seg);
export const lathe = (pts, seg = 96) => smooth(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), .5);
// A flat ring whose texture runs around (u) and outward (v), so grooves and brushing follow the circle.
export function polar(r0, r1, seg = 160) {
  const g = new THREE.RingGeometry(r0, r1, seg, 1), p = g.attributes.position, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) u.setXY(i, (i % (seg + 1)) / seg, i > seg ? 1 : 0);
  g.rotateX(-Math.PI / 2); const q = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), l = Math.hypot(x, z) || 1; q.set([z / l, 0, -x / l, 1], i * 4); }
  g.setAttribute('tangent', new THREE.BufferAttribute(q, 4)); return g;
}
export function put(parent, geo, mat, p = [0, 0, 0], r, cast = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(...p); if (r) m.rotation.set(...r);
  m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
export const grp = (parent, p = [0, 0, 0]) => { const g = new THREE.Group(); g.position.set(...p); parent.add(g); return g; };
export function many(parent, geo, mat, n, fn, cast = false) {
  const m = new THREE.InstancedMesh(geo, mat, n), o = new THREE.Object3D();
  for (let i = 0; i < n; i++) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); fn(o, i); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
  m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
export const tube = (pts, r, seg = 80, rs = 20) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal'), seg, r, rs);

export function tex(w, h, draw, { srgb = true, rep } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t;
}
export function live(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData = { live: true }; return { g: c.getContext('2d'), t, w, h }; }
// Printed lettering: a clear plane with ink on it.
export function print(parent, w, h, draw, p, r, k = 64) {
  const t = tex(Math.round(w * k), Math.round(h * k), (g, W, H) => { g.scale(k, k); g.textBaseline = 'middle'; draw(g, W / k, H / k); });
  return put(parent, new THREE.PlaneGeometry(w, h), std({ map: t, transparent: true, roughness: .6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), p, r, false);
}
export const FLAT = [-Math.PI / 2, 0, 0], F = 'Inter, "Helvetica Neue", "Segoe UI", Arial, sans-serif';

// Straight brushing for metal faces (world-size UVs, 1 unit = 1 cm).
export const brush = () => tex(512, 512, (g, w, h) => { g.fillStyle = '#909090'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = rnd() < .5 ? 255 : 30; g.fillStyle = `rgba(${v},${v},${v},${rnd(.03, .13)})`; g.fillRect(rnd(-200, w), rnd(0, h), rnd(120, 700), rnd(.5, 1.4)); } }, { srgb: false, rep: [1 / 14, 1 / 14] });
// Photographed wood: its colour, its relief and how it shines (textures/). A picture loads once and is shared; until it
// arrives the surface has the wood's plain colour, and whoever draws it is told when it is there (`onPhoto`).
const PLAIN = { walnut: '#6e432b', oak: '#cfa578', pine: '#c2894f' }, shots = new Map(), told = new Set();
export const onPhoto = fn => { told.add(fn); return () => told.delete(fn); };
function shot(file, plain, srgb) {
  let s = shots.get(file); if (s) return s;
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); if (g) { g.fillStyle = plain; g.fillRect(0, 0, 1024, 1024); }
  s = { c, users: [], srgb }; shots.set(file, s);
  (async () => {
    const r = await fetch(new URL(`../textures/${file}.webp`, import.meta.url)), b = await createImageBitmap(await r.blob());
    g.drawImage(b, 0, 0, 1024, 1024); b.close(); s.users.forEach(t => { t.needsUpdate = true; }); clearTimeout(shot.t); shot.t = setTimeout(() => told.forEach(f => f()), 30);
  })().catch(() => { /* the plain colour stays */ });
  return s;
}
export function wood(name, { rep = [1 / 48, 1 / 48], turn = 0, depth = .7 } = {}) {
  const one = (file, plain, srgb) => { const s = shot(file, plain, srgb), t = new THREE.CanvasTexture(s.c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.rotation = turn; s.users.push(t); t.addEventListener('dispose', () => { s.users = s.users.filter(u => u !== t); }); return t; };
  return { map: one(name, PLAIN[name], true), normalMap: one(`${name}-n`, '#8080ff', false), normalScale: new THREE.Vector2(depth, depth), roughnessMap: one(`${name}-r`, '#b4b4b4', false) };
}

// ---------- a photo studio to reflect ----------
export function studio(renderer) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(60, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float y=p.y;vec3 c=mix(vec3(.30,.28,.27),vec3(.46,.48,.52),smoothstep(-.1,.9,y));c=mix(vec3(.40,.38,.36),c,smoothstep(-.5,.08,y));gl_FragColor=vec4(c,1.);}' })));
  const box = (w, h, x, y, z, k, c = 0xffffff) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  box(34, 20, -10, 40, 6, 5.5, 0xfff6ea);        // the big overhead softbox
  box(9, 36, -44, 14, 12, 6, 0xfff1de);          // tall strip, left
  box(6, 34, 46, 12, -6, 5, 0xe6f0ff);           // cool strip, right
  box(40, 5, 0, 16, -48, 4.5);                   // rim light behind
  box(44, 16, -8, 26, 44, 1.5);                  // a wide soft card near the camera, so the fronts aren't dull
  box(30, 4, 0, 3, 54, .03);
  box(54, 14, -6, -17, 44, 1.25);               // bounce from below, for upright faces seen from above                    // a dark flag, so chrome has something black to hold its shape
  const rt = new THREE.PMREMGenerator(renderer).fromScene(s, .012); return rt.texture;
}
// A soft dark patch under a thing, so it sits on something instead of floating.
export const contactTex = () => tex(256, 256, g => { const k = g.createRadialGradient(128, 128, 8, 128, 128, 128); k.addColorStop(0, 'rgba(16,10,12,.62)'); k.addColorStop(.6, 'rgba(16,10,12,.3)'); k.addColorStop(1, 'rgba(16,10,12,0)'); g.fillStyle = k; g.fillRect(0, 0, 256, 256); });
// The rainbow on a disc: light split by its tracks, computed from where you look and where the lamps are.
export const rainbow = (k = 1) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: k } },
  vertexShader: 'varying vec3 w,r;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;r=normalize(mat3(modelMatrix)*vec3(position.x,0.,position.z));gl_Position=projectionMatrix*viewMatrix*q;}',
  fragmentShader: `uniform float k;varying vec3 w,r;
  vec3 hue(float l){vec3 c=(vec3(l)-vec3(630.,535.,455.))/vec3(62.,52.,40.);return exp(-c*c);}
  void main(){vec3 v=normalize(cameraPosition-w),n=vec3(0.,1.,0.),t=normalize(cross(n,r));vec3 o=vec3(0.);
    vec3 L[3];L[0]=normalize(vec3(-.5,.8,.45));L[1]=normalize(vec3(.75,.55,-.3));L[2]=normalize(vec3(.1,.7,-.75));
    for(int i=0;i<3;i++){vec3 h=L[i]+v;float a=abs(dot(h,normalize(r))),b=dot(h,t);float f=exp(-b*b*9.);for(int j=1;j<4;j++)o+=hue(a*1500./float(j))*f/float(j);}
    gl_FragColor=vec4(o*k,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` });

// Transport symbols drawn as shapes, so they look the same on every computer.
export function icon(c, k, x, y, s) {
  const tri = (a, d) => { c.beginPath(); c.moveTo(a - d * s * .5, y - s * .62); c.lineTo(a + d * s * .5, y); c.lineTo(a - d * s * .5, y + s * .62); c.fill(); };
  if (k === 'play') tri(x + s * .08, 1.2);
  if (k === 'next') { tri(x - s * .45, 1); tri(x + s * .45, 1); }
  if (k === 'prev') { tri(x - s * .45, -1); tri(x + s * .45, -1); }
  if (k === 'pause') { c.fillRect(x - s * .5, y - s * .6, s * .34, s * 1.2); c.fillRect(x + s * .16, y - s * .6, s * .34, s * 1.2); }
  if (k === 'stop') c.fillRect(x - s * .5, y - s * .5, s, s);
  if (k === 'open') { c.beginPath(); c.moveTo(x - s * .65, y + s * .12); c.lineTo(x, y - s * .62); c.lineTo(x + s * .65, y + s * .12); c.fill(); c.fillRect(x - s * .65, y + s * .32, s * 1.3, s * .24); }
}
// One line of text that shrinks to fit, then ends in …
export function line(g, text, x, y, maxW, size, weight = 600, font = F, min = .62) {
  let s = size, t = String(text || ''); const set = () => { g.font = `${weight} ${s}px ${font}`; };
  set(); while (g.measureText(t).width > maxW && s > size * min) { s -= size * .04; set(); }
  if (g.measureText(t).width > maxW) { while (t.length > 1 && g.measureText(t + '…').width > maxW) t = t.slice(0, -1); t = t.trimEnd() + '…'; }
  g.fillText(t, x, y); return s;
}
// A printed label that belongs to a song: drawn at once, and again when the real cover arrives.
export function label(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData = { song: true }; let turn = 0;
  return { t, set(track, color, ready) {
    const me = ++turn; let art = null;
    const paint = () => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.textAlign = 'left'; g.clearRect(0, 0, w, h); g.save(); draw(g, art, track, color || '#c8323a', w, h); g.restore(); t.needsUpdate = true; };
    art = coverCanvas(track, color, () => { if (me === turn && art) { paint(); ready?.(); } }, { plain: true }); paint();
  } };
}
export const shortTime = ms => { const s = Math.max(0, Math.floor((ms || 0) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// ---------- changing the song ----------
// Two of everything (records, tapes, discs, players), so the old one can leave while the new one arrives.
// make() -> { g, set(track, color), ... }; the points are where it sits, hovers, and passes on its way out and in.
export function changer({ make, seat, hover, outVia, aside, away, inVia, tilt = k => [-.5 * k, .3 * k, .2 * k], out, inn: into, delay = 0, thud = 4, onSeat, onTake }) {
  const two = [make(), make()]; let cur = 0, T = -1, L = null, next = null, leaving = null, loaded = false;
  two.forEach(m => { m.g.visible = false; });
  const hold = (m, p, k, side = 1) => { m.g.position.set(...p); m.g.rotation.set(...tilt(k, side)); };
  const outAt = out || (u => leave(u, seat, hover, outVia, aside)), inAt = into || ((a, d) => (d > 0 ? lerp3(hover, seat, d) : arrive(a, away, inVia, hover)));
  const times = has => { const p = plan(has); if (!has || !delay) return p; const s = w => [w[0] + delay, w[1] + delay]; return { open: p.open, out: s(p.out), in: s(p.in), seat: s(p.seat), close: s(p.close), end: p.end + delay }; };
  return {
    two, hold, seat,
    get now() { return two[cur]; }, get busy() { return T >= 0; }, get loaded() { return loaded; }, get leaving() { return !!leaving; },
    place(track, color) { const m = two[cur]; m.set(track, color); m.g.visible = true; hold(m, seat, 0); two[1 - cur].g.visible = false; loaded = true; },
    // the room did the changing: this one is in now
    adopt(track, color, unit) { T = -1; next = leaving = null; if (unit && two.includes(unit)) cur = two.indexOf(unit); else two[cur].set(track, color); hold(two[cur], seat, 0); two[cur].g.visible = true; two[1 - cur].g.visible = false; loaded = true; },
    insert(track, color) {
      T = 0; leaving = loaded ? two[cur] : null; if (leaving) { cur = 1 - cur; onTake?.(leaving); }
      next = two[cur]; next.set(track, color); next.g.visible = false; hold(next, away, 1); L = times(!!leaving); loaded = false;
    },
    eject() { if (!loaded || T >= 0) return; T = 0; leaving = two[cur]; onTake?.(leaving); next = null; L = times(true); loaded = false; },
    // one step; true while the lid or door has to stand open
    step(dt, api) {
      if (T < 0) return false;
      const p = T; T += dt;
      if (leaving) {
        const u = within(T, L.out);
        if (u > 0) hold(leaving, outAt(u), eio(Math.max(0, (u - .3) / .7)), -1);
        if (u >= 1) { leaving.g.visible = false; leaving = null; }
      }
      if (next) {
        const a = within(T, L.in), d = eio(within(T, L.seat));
        next.g.visible = T >= L.in[0]; hold(next, inAt(a, d), 1 - eout(a));
        if (once(T, p, L.seat[1])) { onSeat?.(next); api.thud(thud); }
      }
      const open = T < L.close[0];
      if (once(T, p, L.close[1])) api.thud(thud * .6);
      if (T > L.end) { T = -1; loaded = !!next; next = null; if (loaded) api.started(); }
      return open;
    },
  };
}
// What every player does the same way: songs in and out, the lid by hand, playing, progress, volume.
export function player({ root, body, view, controls, seatPoint, ch, lid = false, hum = false, parts = {}, update }) {
  const S = { play: false, lid: false, prog: 0, ms: 0, vol: .5, track: null, open: 0 };
  return {
    root, body, view, controls, seatPoint, parts, media: ch,
    get humming() { return hum && S.play; }, get busy() { return ch.busy; }, get loaded() { return ch.loaded; }, get lidOpen() { return S.lid; },
    place(t, c) { S.track = t; ch.place(t, c); },
    insert(t, c) { S.play = false; S.lid = false; S.track = t; S.prog = S.ms = 0; ch.insert(t, c); },
    eject() { S.play = false; S.lid = false; S.track = null; ch.eject(); },
    // by hand: open it and the song stops; close it and it plays on
    setLid(on) { if (!lid || !ch.loaded || ch.busy) return false; S.lid = !!on; if (on) S.play = false; return true; },
    adopt(t) { S.track = t; S.prog = S.ms = 0; S.play = S.lid = false; },
    setPlaying(on) { if (on) S.lid = false; S.play = !!on && ch.loaded; },
    setProgress(f, ms) { if (Number.isFinite(f)) S.prog = clamp(f); if (Number.isFinite(ms)) S.ms = ms; },
    setVolume(v) { if (Number.isFinite(v)) S.vol = clamp(v); },
    update(dt, t, api) { const open = ch.step(dt, api); S.open = open || S.lid ? 1 : 0; if (S.play) S.ms += dt * 1000; update(dt, t, S, api); controls.forEach(c => c.update(dt)); },
  };
}
// A control that only turns or slides for the volume.
export const volumeOnly = (obj, label, o = {}) => ({ obj, action: null, label, turn: !o.slide, slide: !!o.slide, only: true, press() {}, update() {}, spin: o.spin });
