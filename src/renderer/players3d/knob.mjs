// The volume knob that stands next to the player, one look per era, with a lit ring for the level.
// Turn it by dragging (up or around), with the mouse wheel, or with the arrow keys once it has focus.
import { THREE, RoundedBoxGeometry, canvasTex, mesh } from './kit.mjs';
import { RoomEnvironment } from '../vendor/three/environments/RoomEnvironment.js';
import { mat, phys, woodTex } from './crateParts.mjs';

const A0 = Math.PI * 1.25, SWEEP = Math.PI * 1.5;   // the dial runs from about 7 o'clock round to 5 o'clock
const RING = { vinyls: 0xffb347, y2k: 0xff6ad5, aero: 0x39a7ff, tokyo: 0xd23a2a, ipod: 0x1a8cff };

function dispose(obj) {
  obj.traverse(o => {
    o.geometry?.dispose?.();
    for (const m of [].concat(o.material || [])) { for (const k in m) if (m[k]?.isTexture) m[k].dispose(); m.dispose?.(); }
  });
}

function buildKnob(theme) {
  const g = new THREE.Group();
  const ringCol = RING[theme] || RING.vinyls;
  let baseM, knobM, capH = 6, R = 7, baseR = 12;
  if (theme === 'vinyls') { baseM = mat({ map: woodTex('#6b4423', '#3a2410'), roughness: .6 }); knobM = mat({ color: 0xc9a056, metalness: 1, roughness: .25 }); }
  else if (theme === 'y2k') { baseM = phys({ color: 0xc8b8ff, roughness: .1, clearcoat: 1 }); knobM = phys({ color: 0xff9ae6, roughness: .12, clearcoat: 1 }); }
  else if (theme === 'aero') { baseM = phys({ color: 0xffffff, roughness: .1, clearcoat: 1 }); knobM = phys({ color: 0xbfe4ff, roughness: .02, clearcoat: 1, transparent: true, opacity: .85 }); }
  else if (theme === 'tokyo') { baseM = mat({ color: 0xf3eee4, roughness: .7 }); knobM = mat({ color: 0xd6d8dc, metalness: 1, roughness: .3 }); }
  else { baseM = phys({ color: 0xffffff, roughness: .2, clearcoat: 1 }); knobM = phys({ color: 0xd9dbde, roughness: .45, clearcoat: .4 }); capH = 2; R = 9; baseR = 12.5; }
  const base = mesh(new THREE.CylinderGeometry(baseR, baseR + .6, 3, 64), baseM, { recv: true }); base.position.y = 1.5; g.add(base);
  const tick = mat({ color: theme === 'ipod' || theme === 'aero' ? 0x9aa3ad : 0x3a2614, roughness: .6 });
  if (theme !== 'ipod') for (let k = 0; k <= 10; k++) {
    const a = A0 - SWEEP * k / 10, t = mesh(new THREE.BoxGeometry(.35, .2, 1.4), tick, { cast: false });
    t.position.set(Math.cos(a) * (baseR - 1.3), 3.05, -Math.sin(a) * (baseR - 1.3)); t.rotation.y = a + Math.PI / 2; g.add(t);
  }
  const trackR = theme === 'ipod' ? 10.9 : R + 1.8, tube = theme === 'ipod' ? .7 : .38;
  const dim = mesh(new THREE.TorusGeometry(trackR, tube * .85, 8, 96, SWEEP), mat({ color: 0x000000, roughness: .5, transparent: true, opacity: .18 }), { cast: false });
  dim.rotation.x = -Math.PI / 2; dim.rotation.z = A0 - SWEEP; dim.position.y = 3.1; g.add(dim);
  const litM = new THREE.MeshBasicMaterial({ color: ringCol, toneMapped: false });   // the light itself: not dimmed by the room
  const lit = mesh(new THREE.BufferGeometry(), litM, { cast: false }); lit.rotation.x = -Math.PI / 2; lit.position.y = 3.15; g.add(lit);
  const kn = new THREE.Group(); kn.position.y = 3; g.add(kn);
  if (theme === 'ipod') {
    const wheel = mesh(new THREE.CylinderGeometry(R, R, capH, 64), knobM); wheel.position.y = capH / 2; kn.add(wheel);
    const hub = mesh(new THREE.CylinderGeometry(3.4, 3.4, capH + .3, 48), phys({ color: 0xffffff, roughness: .2, clearcoat: 1 })); hub.position.y = capH / 2 + .1; kn.add(hub);
    const lab = (txt, a) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.4), new THREE.MeshBasicMaterial({ transparent: true, map: canvasTex(128, 64, c => { c.fillStyle = '#8a9096'; c.font = 'bold 34px Inter, sans-serif'; c.textAlign = 'center'; c.fillText(txt, 64, 44); }) }));
      p.rotation.x = -Math.PI / 2; p.position.set(Math.cos(a) * 6.2, capH + .02, -Math.sin(a) * 6.2); kn.add(p);
    };
    lab('−', Math.PI); lab('+', 0); lab('MENU', Math.PI / 2);
  } else {
    const body = theme === 'y2k'
      ? mesh(new THREE.SphereGeometry(R, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), knobM)
      : mesh(new THREE.CylinderGeometry(R * .86, R, capH, 64), knobM);
    if (theme === 'y2k') body.scale.y = .7; else body.position.y = capH / 2;
    kn.add(body);
    if (theme === 'vinyls' || theme === 'tokyo') for (let k = 0; k < 40; k++) {
      const a = k / 40 * Math.PI * 2, r = mesh(new THREE.BoxGeometry(.4, capH * .9, .5), knobM, { cast: false });
      r.position.set(Math.cos(a) * (R - .05), capH / 2, Math.sin(a) * (R - .05)); r.rotation.y = -a; kn.add(r);
    }
    if (theme === 'aero') { const glow = mesh(new THREE.CylinderGeometry(R * .5, R * .5, .3, 48), mat({ color: 0x39a7ff, emissive: 0x39a7ff, emissiveIntensity: .9 })); glow.position.y = capH + .05; kn.add(glow); }
    const ptr = mesh(new RoundedBoxGeometry(.8, .5, R * .55, 2, .2), new THREE.MeshBasicMaterial({ color: ringCol, toneMapped: false }), { cast: false });
    ptr.position.set(0, theme === 'y2k' ? R * .7 + .05 : capH + .2, -R * .45); kn.add(ptr);
  }
  const setLevel = v => {
    lit.geometry.dispose();
    lit.geometry = v > .002 ? new THREE.TorusGeometry(trackR, tube, 8, Math.max(4, Math.round(96 * v)), SWEEP * v) : new THREE.BufferGeometry();
    lit.rotation.z = A0 - SWEEP * v;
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
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.prepend(canvas);
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  const key = new THREE.DirectionalLight(0xfff2e2, 2.2); key.position.set(-30, 80, 40); key.castShadow = true;
  key.shadow.mapSize.set(512, 512); Object.assign(key.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 200 }); key.shadow.radius = 5;
  scene.add(key);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: .25 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const camera = new THREE.PerspectiveCamera(26, 1, 1, 500);
  camera.position.set(0, 52, 44); camera.lookAt(0, 2, 0);

  let theme = null, knob = null, level = .5, raf = 0, over = false;
  const hover = { x: 0 };
  function size() {
    const r = host.getBoundingClientRect(); if (!r.width) return;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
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
