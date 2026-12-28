// The volume knob that stands next to the player, one look per era, with a lit ring for the level.
// Turn it by dragging (up or around), with the mouse wheel, or with the arrow keys once it has focus.
import * as K from './pro.mjs';
import { liveIn } from './home.mjs';
const { THREE, RoundedBoxGeometry, TAU, std, phy, lathe, inn, polar, put, grp, many, slab, print, wood, brush, studio, icon, FLAT, F } = K;

const A0 = Math.PI * 1.25, SWEEP = Math.PI * 1.5;   // the dial runs from about 7 o'clock round to 5 o'clock
const RING = { vinyls: 0xff9d2e, y2k: 0xff4fc8, aero: 0x1fa2ff, tokyo: 0xe0301c, ipod: 0x1a8cff };

function dispose(obj) {
  obj.traverse(o => {
    o.geometry?.dispose?.();
    for (const m of [].concat(o.material || [])) { for (const k in m) if (m[k]?.isTexture) m[k].dispose(); m.dispose?.(); }
  });
}

function buildKnob(theme) {
  const g = new THREE.Group(), kn = grp(g, [0, 2.9, 0]), ringCol = RING[theme] || RING.vinyls, chrome = std({ color: 0xffffff, metalness: 1, roughness: .06 }), dark = std({ color: 0x141416, roughness: .5 });
  const spun = c => phy({ color: c, metalness: 1, roughness: .28, anisotropy: .85, anisotropyRotation: Math.PI / 2 }), bodyR = 12.4; let track = 9.6;
  const base = (m, edge) => { put(g, lathe([[0, 0], [bodyR - .5, 0], [bodyR, .5], [bodyR, 2.1], [bodyR - .5, 2.7], [bodyR - 1.1, 2.86], [0, 2.86]], 128), m); if (edge) put(g, lathe([[bodyR, 1.1], [bodyR + .16, 1.2], [bodyR + .16, 1.5], [bodyR, 1.6]], 128), edge); };
  const ticks = (c, r = 11) => many(g, new RoundedBoxGeometry(.22, .06, 1, 1, .03), std({ color: c, roughness: .5 }), 31, (o, i) => { const a = A0 - SWEEP * i / 30, big = i % 5 === 0; o.position.set(Math.cos(a) * r, 2.88, -Math.sin(a) * r); o.rotation.y = a + Math.PI / 2; o.scale.set(big ? 1.3 : .7, 1, big ? 1.1 : .6); });
  const grip = (r, h, y, n, m) => many(kn, new THREE.CylinderGeometry(.13, .13, h, 6), m, n, (o, i) => { const a = i / n * TAU; o.position.set(Math.cos(a) * r, y, Math.sin(a) * r); }, true);
  const mark = (y, z, len = 2.6) => put(kn, new RoundedBoxGeometry(.6, .3, len, 3, .14), new THREE.MeshBasicMaterial({ color: ringCol, toneMapped: false }), [0, y, z], null, false);
  if (theme === 'vinyls') {
    const w = wood('walnut', { rep: [1 / 30, 1 / 30], depth: .5 }); base(phy({ ...w, roughness: .8, clearcoat: .4, clearcoatRoughness: .25 }), std({ color: 0xd9ab58, metalness: 1, roughness: .2 })); ticks(0xe8d2a4); const b = spun(0xe2b765);
    put(kn, lathe([[0, 0], [7.6, 0], [7.6, .7], [7.1, 1], [6.8, 1.1], [6.8, 5.4], [6.5, 5.9], [6, 6.1], [5.7, 5.9], [0, 5.8]], 128), b); grip(6.82, 4, 3.2, 72, b); mark(6.05, -4.2);
  } else if (theme === 'y2k') {
    base(phy({ color: 0xcdb8ff, roughness: .1, clearcoat: 1 }), chrome); ticks(0x5b3bb0);
    put(kn, lathe([[0, 0], [7.5, 0], [7.7, .5], [7.4, 1], [0, 1]], 96), chrome); put(kn, lathe([[0, .9], [6.9, .9], [7.1, 2], [6.7, 3.9], [5.4, 5.3], [3, 6.1], [0, 6.3]], 96), phy({ color: 0xff5cc6, roughness: .06, clearcoat: 1, clearcoatRoughness: .01, iridescence: .7, iridescenceIOR: 1.4 })); put(kn, new THREE.SphereGeometry(.55, 24, 16), chrome, [0, 4.9, -5]);
  } else if (theme === 'aero') {
    base(phy({ color: 0xffffff, roughness: .1, clearcoat: 1, clearcoatRoughness: .02 }), phy({ color: 0x0a86e0, roughness: .1, clearcoat: 1 })); ticks(0x8fb6d4);
    put(kn, lathe([[0, 0], [7.4, 0], [7.6, .4], [7.3, .8], [0, .8]], 96), chrome); put(kn, lathe([[0, .7], [6.9, .7], [7, 2.2], [6.3, 4], [4.6, 5.2], [2.2, 5.8], [0, 5.9]], 96), phy({ color: 0x1c95f2, roughness: .04, clearcoat: 1, clearcoatRoughness: .01, emissive: 0x0a5fc0, emissiveIntensity: .25 })); put(kn, new THREE.SphereGeometry(.5, 20, 14), std({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: .7 }), [0, 4.55, -5]);
  } else if (theme === 'tokyo') {
    base(phy({ color: 0xf0eee8, metalness: 1, roughness: .38, roughnessMap: brush(), anisotropy: .5 })); ticks(0x3a3832); const m = spun(0xf0eeea);
    put(kn, lathe([[0, 0], [7.2, 0], [7.2, 4.4], [6.8, 5.1], [6.3, 5.2], [5.9, 4.8], [0, 4.6]], 128), m); grip(7.2, 3.8, 2.3, 110, std({ color: 0xd8d6d0, metalness: 1, roughness: .24 })); mark(4.75, -4.2, 2.2);
  } else {
    track = 11.1; base(phy({ color: 0xffffff, roughness: .12, clearcoat: 1, clearcoatRoughness: .02 })); kn.position.y = 2.86; const gap = std({ color: 0xa4a8ad, roughness: .6 }); put(g, polar(10.1, 10.25), gap, [0, 2.875, 0], null, false); put(g, polar(3.9, 4.05), gap, [0, 2.885, 0], null, false);
    put(kn, inn([[4.05, -.1], [4.1, .05], [7, .0], [9.9, .08], [10.1, -.1]], 128), phy({ color: 0xd3d7dc, roughness: .42 }), [0, .05, 0], null, false); put(kn, inn([[0, 0], [2.4, .05], [3.6, .2], [3.9, -.05]], 64), phy({ color: 0xffffff, roughness: .14, clearcoat: 1 }), [0, .05, 0], null, false);
    print(g, 20, 20, c => { c.fillStyle = '#7d8289'; c.fillRect(2.2, 9.8, 1.6, .4); c.fillRect(16.2, 9.8, 1.6, .4); c.fillRect(16.8, 9.2, .4, 1.6); c.font = `600 1.5px ${F}`; c.textAlign = 'center'; c.fillText('VOLUME', 10, 3.1); }, [0, 3.05, 0], FLAT, 26);
  }
  const tube = theme === 'ipod' ? .5 : .3, flat = new THREE.MeshBasicMaterial({ color: ringCol, toneMapped: false });
  const dim = put(g, new THREE.TorusGeometry(track, tube * .85, 8, 128, SWEEP), std({ color: 0x000000, roughness: .5, transparent: true, opacity: .2 }), [0, 2.9, 0], null, false); dim.rotation.set(-Math.PI / 2, 0, A0 - SWEEP);
  const lit = put(g, new THREE.BufferGeometry(), flat, [0, 2.95, 0], [-Math.PI / 2, 0, 0], false);
  const setLevel = v => {
    lit.geometry.dispose(); lit.geometry = v > .002 ? new THREE.TorusGeometry(track, tube, 8, Math.max(4, Math.round(128 * v)), SWEEP * v) : new THREE.BufferGeometry(); lit.rotation.z = A0 - SWEEP * v;
    if (theme !== 'ipod') kn.rotation.y = (A0 - SWEEP * v) - Math.PI / 2;
  };
  return { g, setLevel, kn };
}

// host: the element the knob sits in. onTurn(level 0..1) while you turn it; level is the app's to set back.
export function createKnob(host, { onTurn = () => {} } = {}) {
  const canvas = document.createElement('canvas'); canvas.className = 'knob-gl'; canvas.setAttribute('aria-hidden', 'true');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { return null; }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.prepend(canvas);
  const scene = new THREE.Scene();
  scene.environment = studio(renderer); scene.environmentIntensity = .95;
  const key = new THREE.DirectionalLight(0xfff1df, 1.8); key.position.set(-30, 80, 40); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 200 }); key.shadow.radius = 5;
  scene.add(key);
  liveIn(renderer, scene, { key, changed: () => draw() });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: .25 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const camera = new THREE.PerspectiveCamera(26, 1, 1, 500);
  camera.position.set(0, 52, 44); camera.lookAt(0, 2, 0);

  let theme = null, knob = null, level = .5, raf = 0, over = false;
  const hover = { x: 0 };
  function size() {
    const r = host.getBoundingClientRect(); if (!r.width) return;
    renderer.setPixelRatio(Math.min(2.5, (window.devicePixelRatio || 1) * 1.25));
    renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; camera.updateProjectionMatrix();
  }
  function draw() {
    if (raf) return;
    raf = requestAnimationFrame(function step() {
      raf = 0;
      hover.x += ((over ? 1 : 0) - hover.x) * .25;
      if (knob) knob.g.position.y = hover.x * .8;
      renderer.render(scene, camera);
      if (Math.abs((over ? 1 : 0) - hover.x) > .01) draw();
    });
  }
  new ResizeObserver(() => { size(); draw(); }).observe(host);
  K.onPhoto(draw);

  // ---------- your hand ----------
  let drag = null;
  const center = () => { const r = host.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * .5 }; };
  const ang = e => { const c = center(); return Math.atan2(e.clientY - c.y, e.clientX - c.x); };
  host.addEventListener('pointerdown', e => {
    if (e.button !== 0 || host.getAttribute('aria-disabled') === 'true') return;
    drag = { y: e.clientY, a: ang(e), v: level };
    host.setPointerCapture?.(e.pointerId); host.focus?.({ preventScroll: true }); e.preventDefault();
  });
  host.addEventListener('pointermove', e => {
    if (!drag) return;
    // up raises it; going round it (clockwise) raises it too, whichever you do
    let da = ang(e) - drag.a; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
    drag.a = ang(e);
    const byUp = (drag.y - e.clientY) / 160; drag.y = e.clientY;
    drag.v = Math.max(0, Math.min(1, drag.v + byUp + da / SWEEP * .9));
    onTurn(drag.v);
  });
  const end = () => { drag = null; };
  host.addEventListener('pointerup', end); host.addEventListener('pointercancel', end);
  host.addEventListener('pointerenter', () => { over = true; draw(); });
  host.addEventListener('pointerleave', () => { over = false; draw(); });
  host.addEventListener('wheel', e => {
    if (host.getAttribute('aria-disabled') === 'true') return;
    e.preventDefault(); e.stopPropagation();
    onTurn(Math.max(0, Math.min(1, level + (e.deltaY < 0 ? .04 : -.04))));
  }, { passive: false });
  host.addEventListener('keydown', e => {
    if (host.getAttribute('aria-disabled') === 'true') return;
    const d = { ArrowUp: .05, ArrowRight: .05, ArrowDown: -.05, ArrowLeft: -.05, PageUp: .1, PageDown: -.1 }[e.key];
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? 1 : d != null ? Math.max(0, Math.min(1, level + d)) : null;
    if (to == null) return;
    e.preventDefault(); e.stopPropagation(); onTurn(to);
  });

  return {
    setTheme(t) {
      if (t === theme) return;
      theme = t;
      if (knob) { scene.remove(knob.g); dispose(knob.g); }
      knob = buildKnob(t); knob.setLevel(level); scene.add(knob.g); size(); draw();
    },
    setLevel(v) { const n = Math.max(0, Math.min(1, v)); if (Math.abs(n - level) < .001 && knob) return; level = n; knob?.setLevel(level); draw(); },
    get level() { return level; },
    destroy() { cancelAnimationFrame(raf); if (knob) dispose(knob.g); renderer.dispose(); canvas.remove(); },
  };
}
