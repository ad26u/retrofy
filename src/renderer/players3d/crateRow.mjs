// The row of real 3D crates under the shelf: one crate per playlist (or album), a few at a time.
// Hover lifts a crate, a click or dragging it up onto the shelf puts its songs on the shelf: the crate
// rises toward the shelf and comes back down empty, while the one that was up there fills again.
// The canvas reaches up over the shelf's lip so a crate can be carried up there; only the band the crates
// stand in takes the mouse, through plain buttons laid over each crate (also what the keyboard reaches).
import { THREE, spring } from './kit.mjs';
import { RoomEnvironment } from '../vendor/three/environments/RoomEnvironment.js';
import { buildCrate } from './crateParts.mjs';

export const PAGE = 3;
const STEP = 43, REACH = 150;              // crate spacing (world units); how far the canvas reaches above the band (px)

function dispose(obj) {
  obj.traverse(o => {
    o.geometry?.dispose?.();
    for (const m of [].concat(o.material || [])) { for (const k in m) if (m[k]?.isTexture) m[k].dispose(); m.dispose?.(); }
  });
}

// host: the band the crates stand in. onPick(list) when a crate is put on the shelf.
export function createCrateRow(host, { onPick = () => {}, onPage = () => {} } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'crates-gl'; canvas.setAttribute('aria-hidden', 'true');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { return null; }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping ?? THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;   // keeps the covers' colours true
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(canvas);
  const hits = document.createElement('div'); hits.className = 'crate-hits'; host.appendChild(hits);
  const prev = Object.assign(document.createElement('button'), { className: 'crate-page prev', type: 'button', textContent: '‹', title: 'More crates' });
  const next = Object.assign(document.createElement('button'), { className: 'crate-page next', type: 'button', textContent: '›', title: 'More crates' });
  prev.setAttribute('aria-label', 'Previous crates'); next.setAttribute('aria-label', 'More crates');
  host.append(prev, next);
  const tag = document.createElement('div'); tag.className = 'crate-tag'; tag.textContent = 'On the shelf'; host.appendChild(tag);

  // Light like a shop: a warm key from the front left (so the covers read), a cool fill, and a rim from
  // behind that draws the crates' edges out of the wall.
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .55;
  const key = new THREE.DirectionalLight(0xfff0dc, 2.6); key.position.set(-55, 120, 120); key.castShadow = true;
  key.shadow.mapSize.set(2048, 1024); Object.assign(key.shadow.camera, { left: -110, right: 110, top: 80, bottom: -60, near: 1, far: 420 });
  key.shadow.radius = 8; key.shadow.bias = -.0005; key.shadow.normalBias = .4;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xdfeaff, .75); fill.position.set(80, 50, 90); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, 1.5); rim.position.set(10, 90, -140); scene.add(rim);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a68, .35));
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), new THREE.ShadowMaterial({ opacity: .22 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const camera = new THREE.PerspectiveCamera(24, 1, 1, 1000);
  camera.position.set(0, 58, 146); camera.lookAt(0, 13, 0);

  let theme = 'vinyls', lists = [], page = 0, activeId = null, slots = [], raf = 0, last = 0, w = 0, h = 0, dragging = null, rebuildAfterFlight = 0;
  const pages = () => Math.max(1, Math.ceil(lists.length / PAGE));

  // ---------- size: the camera frames the band; the canvas reaches REACH px above it ----------
  function size() {
    const r = host.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    w = r.width; h = r.height;
    canvas.style.height = `${h + REACH}px`;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(w, h + REACH, false);
    camera.aspect = w / h;
    camera.setViewOffset(w, h, 0, -REACH, w, h + REACH);   // same framing as the band, with room above it
    camera.updateProjectionMatrix();
    return true;
  }
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { if (size()) { place(); wake(); } }) : null;
  ro?.observe(host);

  // ---------- the crates on this page ----------
  function build() {
    slots.forEach(s => { scene.remove(s.root); dispose(s.root); s.btn.remove(); });
    slots = [];
    const shown = lists.slice(page * PAGE, page * PAGE + PAGE);
    const x0 = -STEP * (PAGE - 1) / 2;
    shown.forEach((l, i) => {
      const root = buildCrate(theme, { ...l, on: l.id === activeId }, page * PAGE + i, wake);
      const holder = new THREE.Group(); holder.add(root); scene.add(holder);
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'crate-hit';
      btn.setAttribute('aria-label', l.id === activeId ? `${l.name} (on the shelf)` : `Put ${l.name} on the shelf`);
      btn.title = l.name;
      hits.appendChild(btn);
      const s = { list: l, root: holder, btn, x: x0 + i * STEP, ry: (i - 1) * .06, lift: { x: 0, v: 0 }, dx: { x: 0, v: 0 }, dy: { x: 0, v: 0 }, fly: 0, hover: false };
      holder.position.set(s.x, 0, 0); holder.rotation.y = s.ry;
      wire(s); slots.push(s);
    });
    prev.hidden = next.hidden = pages() < 2;
    prev.disabled = page === 0; next.disabled = page >= pages() - 1;
    place(); wake();
  }

  // pixels per world unit at the crates, for dragging by hand
  function ppu() {
    const a = new THREE.Vector3(0, 8, 0).project(camera), b = new THREE.Vector3(10, 8, 0).project(camera);
    return Math.abs(b.x - a.x) / 2 * w / 10;
  }
  const toBand = v => ({ x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * (h + REACH) - REACH });
  // lay the buttons over the crates (and the tag over the one on the shelf)
  function place() {
    if (!w) return;
    let tagged = false;
    for (const s of slots) {
      const W = 36 / 2, H = 34;
      const a = toBand(new THREE.Vector3(s.x - W, 0, 17).project(camera)), b = toBand(new THREE.Vector3(s.x + W, H, -17).project(camera));
      Object.assign(s.btn.style, { left: `${Math.min(a.x, b.x)}px`, top: `${Math.max(0, Math.min(a.y, b.y))}px`, width: `${Math.abs(b.x - a.x)}px`, height: `${Math.max(a.y, b.y) - Math.max(0, Math.min(a.y, b.y))}px` });
      if (s.list.id === activeId) {
        const t = toBand(new THREE.Vector3(s.x + s.dx.x, 21 + s.lift.x + s.dy.x, 6).project(camera));
        tag.style.left = `${t.x}px`; tag.style.top = `${t.y}px`; tagged = true;
      }
    }
    tag.hidden = !tagged;
  }

  // ---------- your hand ----------
  function wire(s) {
    const b = s.btn;
    b.addEventListener('pointerenter', () => { s.hover = true; wake(); });
    b.addEventListener('pointerleave', () => { s.hover = false; wake(); });
    b.addEventListener('focus', () => { s.hover = true; wake(); });
    b.addEventListener('blur', () => { s.hover = false; wake(); });
    b.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      dragging = { s, x0: e.clientX, y0: e.clientY, moved: false, top: host.getBoundingClientRect().top, k: ppu() };
      b.setPointerCapture?.(e.pointerId);
    });
    b.addEventListener('pointermove', e => {
      const d = dragging; if (!d || d.s !== s) return;
      const mx = e.clientX - d.x0, my = e.clientY - d.y0;
      if (!d.moved && Math.hypot(mx, my) < 6) return;
      d.moved = true; host.classList.add('carrying');
      // the crate follows your hand (up the screen is up) as far as the shelf's lip, and waits there to be let go
      s.dx.x = mx / d.k; s.dy.x = Math.min(-my / d.k, (REACH - 30) / d.k); s.dx.v = s.dy.v = 0;
      host.classList.toggle('over-shelf', e.clientY < d.top + 10);
      wake();
    });
    const end = e => {
      const d = dragging; if (!d || d.s !== s) return;
      dragging = null; host.classList.remove('carrying', 'over-shelf');
      if (!d.moved) return;                      // a plain click: handled by 'click'
      s.btn.dataset.dragged = '1';
      if (e.clientY < d.top + 10) pick(s); else wake();   // let go over the shelf: it goes up; anywhere else it springs back
    };
    b.addEventListener('pointerup', end);
    b.addEventListener('pointercancel', end);
    b.addEventListener('click', () => {
      if (b.dataset.dragged) { delete b.dataset.dragged; return; }
      pick(s);
    });
  }

  function pick(s) {
    if (s.list.id === activeId) { s.lift.v += 40; wake(); return; }   // already up there: a little hop
    s.fly = 0.0001; wake();
    onPick(s.list, s.btn.getBoundingClientRect());
  }

  // ---------- motion ----------
  function tick(now) {
    raf = 0;
    const dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60; last = now;
    let busy = false;
    for (const s of slots) {
      if (s.fly > 0) {                           // up to the shelf, then back down empty
        s.fly += dt / .9;
        const u = Math.min(1, s.fly), up = Math.sin(Math.PI * u);
        s.root.position.set(s.x + s.dx.x * (1 - u), up * 34 + s.dy.x * (1 - u), -up * 30);
        s.root.rotation.set(-up * .25, s.ry, 0);
        if (u >= 1) { s.fly = 0; s.dx.x = s.dy.x = 0; s.lift.x = 0; if (rebuildAfterFlight) { clearTimeout(rebuildAfterFlight); rebuildAfterFlight = 0; build(); return; } }
        busy = true; continue;
      }
      const held = dragging?.s === s && dragging.moved;
      spring(s.lift, s.hover || held ? 5 : 0, dt, 2.2, .6);
      if (!held) { spring(s.dx, 0, dt, 1.6, .7); spring(s.dy, 0, dt, 1.6, .7); }
      s.root.position.set(s.x + s.dx.x, s.lift.x + Math.max(0, s.dy.x), 0);
      s.root.scale.setScalar(1 + s.lift.x * .01);
      const ready = held && host.classList.contains('over-shelf');
      s.root.rotation.set(-s.lift.x * .03 - Math.max(0, s.dy.x) * .006 - (ready ? .18 : 0), s.ry + s.dx.x * .004, ready ? Math.sin(now / 90) * .03 : 0);
      if (held || Math.abs(s.lift.v) > .01 || Math.abs(s.lift.x - (s.hover ? 5 : 0)) > .01 || Math.abs(s.dx.x) + Math.abs(s.dy.x) > .01) busy = true;
    }
    renderer.render(scene, camera);
    place();
    if (busy && !document.hidden) raf = requestAnimationFrame(tick); else last = 0;
  }
  function wake() { if (!raf && w) raf = requestAnimationFrame(tick); }

  prev.addEventListener('click', () => { if (page > 0) { page--; build(); onPage(page); } });
  next.addEventListener('click', () => { if (page < pages() - 1) { page++; build(); onPage(page); } });
  document.addEventListener('visibilitychange', wake);
  size();

  return {
    get page() { return page; },
    // lists: [{ id, name, count, tracks }]; the crate whose id is activeId stands empty (its songs are on the shelf)
    set(next, active = activeId) {
      lists = next || []; activeId = active;
      page = Math.min(page, pages() - 1);
      build();
    },
    setActive(id) {
      if (id === activeId) return;
      activeId = id;
      // the crate going up finishes its trip first; the page is rebuilt when it lands (or soon, if nothing is drawing)
      if (slots.some(s => s.fly > 0)) { clearTimeout(rebuildAfterFlight); rebuildAfterFlight = setTimeout(() => { rebuildAfterFlight = 0; build(); }, 2500); }
      else build();
    },
    // new covers for one list (they arrive after the crate is shown)
    setTracks(id, tracks) {
      const l = lists.find(x => x.id === id); if (!l) return;
      l.tracks = tracks;
      const s = slots.find(x => x.list.id === id);
      if (!s || s.fly > 0) return;
      const i = slots.indexOf(s);
      const old = s.root.children[0]; if (old) { s.root.remove(old); dispose(old); } s.root.add(buildCrate(theme, { ...l, on: l.id === activeId }, page * PAGE + i, wake)); wake();
    },
    showPageOf(id) { const i = lists.findIndex(l => l.id === id); if (i >= 0 && Math.floor(i / PAGE) !== page) { page = Math.floor(i / PAGE); build(); } },
    visible() { return slots.map(s => s.list); },
    setTheme(t) { if (t === theme) return; theme = t; build(); },
    refresh() { if (size()) { place(); wake(); } },
    destroy() { cancelAnimationFrame(raf); ro?.disconnect(); slots.forEach(s => dispose(s.root)); renderer.dispose(); canvas.remove(); hits.remove(); prev.remove(); next.remove(); tag.remove(); },
  };
}
