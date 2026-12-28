// The row of real 3D crates under the shelf: one crate per playlist (or album), a few at a time.
// Hover lifts a crate, a click or dragging it up onto the shelf puts its songs on the shelf: they are lifted out
// of the crate together (take) and the shelf carries them on from there; the ones that were up there come back
// to their own crate and are lowered into it (refill). The crates themselves stay where they stand.
// The canvas reaches up over the shelf's lip so a crate can be carried up there; only the band the crates
// stand in takes the mouse, through plain buttons laid over each crate (also what the keyboard reaches).
import { THREE, spring } from './kit.mjs';
import { studio, onPhoto } from './pro.mjs';
import { liveIn } from './home.mjs';
import { buildCrate } from './crateParts.mjs';

export const PAGE = 3;
const STEP = 43, REACH = 150;              // crate spacing (world units); how far the canvas reaches above the band (px)

// Shared woods, plastics and shapes stay for the next crate; only this crate's own cases and label go.
function dispose(obj) { obj.traverse(o => o.userData.free?.()); }

// host: the band the crates stand in. onPick(list) when a crate is put on the shelf.
export function createCrateRow(host, { onPick = () => {}, onPage = () => {} } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'crates-gl'; canvas.setAttribute('aria-hidden', 'true');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { return null; }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping ?? THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;   // keeps the covers' colours true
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
  scene.environment = studio(renderer); scene.environmentIntensity = .9;
  const key = new THREE.DirectionalLight(0xfff1df, 1.9); key.position.set(-50, 105, 110); key.castShadow = true;
  key.shadow.mapSize.set(2048, 1024); Object.assign(key.shadow.camera, { left: -105, right: 105, top: 80, bottom: -60, near: 1, far: 420 });
  key.shadow.radius = 6; key.shadow.bias = -.0005; key.shadow.normalBias = .3;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xe4eeff, .9); rim.position.set(60, 70, -120); scene.add(rim);
  liveIn(renderer, scene, { key, rim, changed: () => wake() });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), new THREE.ShadowMaterial({ opacity: .22 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const camera = new THREE.PerspectiveCamera(24, 1, 1, 1000);
  camera.position.set(0, 58, 146); camera.lookAt(0, 13, 0);

  let theme = 'vinyls', lists = [], page = 0, activeId = null, slots = [], raf = 0, last = 0, w = 0, h = 0, dragging = null;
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
      const full = l.id !== activeId, root = buildCrate(theme, { ...l, on: !full }, page * PAGE + i, wake);
      const holder = new THREE.Group(); holder.add(root); scene.add(holder);
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'crate-hit';
      btn.setAttribute('aria-label', l.id === activeId ? `${l.name} (on the shelf)` : `Put ${l.name} on the shelf`);
      btn.title = l.name;
      hits.appendChild(btn);
      const s = { list: l, root: holder, btn, x: x0 + i * STEP, ry: (i - 1) * .06, lift: { x: 0, v: 0 }, dx: { x: 0, v: 0 }, dy: { x: 0, v: 0 }, up: 0, move: null, full, busy: false, hover: false };
      holder.position.set(s.x, 0, 0); holder.rotation.y = s.ry;
      wire(s); slots.push(s);
    });
    prev.hidden = next.hidden = pages() < 2;
    prev.disabled = page === 0; next.disabled = page >= pages() - 1;
    place(); wake();
  }

  // give one crate its songs (or take them away) without touching the others
  function rebuild(s, full, up = 0) {
    const old = s.root.children[0]; if (old) { s.root.remove(old); dispose(old); }
    s.full = full; s.up = up; s.root.add(buildCrate(theme, { ...s.list, on: !full }, page * PAGE + slots.indexOf(s), wake)); wake();
  }
  // every crate that isn't in the middle of something: full, except the one whose songs are on the shelf
  function settle() {
    for (const s of slots) {
      const on = s.list.id === activeId;
      s.btn.setAttribute('aria-label', on ? `${s.list.name} (on the shelf)` : `Put ${s.list.name} on the shelf`);
      if (!s.busy && s.full === on) rebuild(s, !on);
    }
    place(); wake();
  }
  // where the front song of a crate is on the page once it is lifted clear, for the shelf to take over from
  function spot(s, up = 1) {
    const c = s.root.children[0]?.userData, q = c?.poses[0]; if (!q || !w) return null;
    s.root.updateMatrixWorld(true);
    const at = y => toBand(new THREE.Vector3(q.at.x, q.at.y + up * c.clear, q.at.z).add(new THREE.Vector3(0, y, 0).applyEuler(new THREE.Euler(q.rx, 0, 0))).applyMatrix4(s.root.matrixWorld).project(camera));
    const r = host.getBoundingClientRect(), a = at(0), b = at(c.tall);
    return { x: r.left + a.x, y: r.top + a.y, h: Math.hypot(a.x - b.x, a.y - b.y), ry: s.root.rotation.y, poses: c.poses };
  }
  // the songs of one crate go up (out of it) or down (into it)
  function carry(s, to, secs) {
    s.move?.done(false);
    return new Promise(res => { s.move = { from: s.up, to, t: 0, secs, done: ok => { s.move = null; res(ok); } }; wake(); });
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
      if (s.list.id === activeId && !s.busy) {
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
    s.lift.v += 26; wake();
    onPick(s.list, s.btn.getBoundingClientRect());
  }

  // ---------- motion ----------
  function tick(now) {
    raf = 0;
    const dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60; last = now;
    let busy = false; const landed = [];
    for (const s of slots) {
      if (s.move) {
        const m = s.move; m.t = Math.min(1, m.t + dt / m.secs);
        const e = m.t * m.t * m.t * (m.t * (m.t * 6 - 15) + 10); s.up = m.from + (m.to - m.from) * e;   // starts and stops softly
        busy = true; if (m.t >= 1) landed.push(m);
      }
      const g = s.root.children[0]?.userData; if (g?.songs) g.songs.position.y = s.up * g.clear;
      const held = dragging?.s === s && dragging.moved;
      spring(s.lift, s.hover || held ? 5 : 0, dt, 2.2, .6);
      if (!held) { spring(s.dx, 0, dt, 1.6, .7); spring(s.dy, 0, dt, 1.6, .7); }
      s.root.position.set(s.x + s.dx.x, s.lift.x + Math.max(0, s.dy.x), 0);
      s.root.scale.setScalar(1 + s.lift.x * .01);
      const ready = held && host.classList.contains('over-shelf');
      s.root.rotation.set(-s.lift.x * .03 - Math.max(0, s.dy.x) * .006 - (ready ? .18 : 0), s.ry + s.dx.x * .004, ready ? Math.sin(now / 90) * .03 : 0);
      if (held || Math.abs(s.lift.v) > .01 || Math.abs(s.lift.x - (s.hover ? 5 : 0)) > .01 || Math.abs(s.dx.x) + Math.abs(s.dy.x) > .01) busy = true;
    }
    const dark = document.body.classList.contains('dark'); key.intensity = dark ? 1.1 : 1.9; scene.environmentIntensity = dark ? .45 : .9;
    renderer.render(scene, camera);
    place();
    landed.forEach(m => m.done(true));
    if (busy && !document.hidden) raf = requestAnimationFrame(tick); else last = 0;
  }
  function wake() { if (!raf && w) raf = requestAnimationFrame(tick); }

  prev.addEventListener('click', () => { if (page > 0) { page--; build(); onPage(page); } });
  next.addEventListener('click', () => { if (page < pages() - 1) { page++; build(); onPage(page); } });
  document.addEventListener('visibilitychange', wake);
  onPhoto(wake);
  new MutationObserver(wake).observe(document.body, { attributes: true, attributeFilter: ['class'] });   // dark mode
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
      activeId = id; settle();
    },
    // ---------- songs on their way ----------
    // From here to end() these two crates are moved by hand, not snapped to full or empty.
    begin(oldId, newId) { for (const s of slots) if (s.list.id === oldId || s.list.id === newId) s.busy = true; },
    spot(id) { const s = slots.find(x => x.list.id === id); if (!s) return null; if (!s.full) { rebuild(s, true, 1); s.root.children[0].userData.songs.visible = false; } return spot(s); },
    // lift the songs out: resolves with where they are, and they are gone from the crate from the next frame on
    async take(id) {
      const s = slots.find(x => x.list.id === id); if (!s || !s.full) return null;
      if (!await carry(s, 1, .3)) return null;
      const at = spot(s); s.root.children[0].userData.songs.visible = false; s.full = false; wake(); return at;
    },
    // the songs have arrived over their crate: lower them into it
    async refill(id) {
      const s = slots.find(x => x.list.id === id); if (!s) return;
      if (!s.full) rebuild(s, true, 1);
      s.up = 1; s.root.children[0].userData.songs.visible = true; await carry(s, 0, .36); s.busy = false; settle();
    },
    end(id) { for (const s of slots) if (!id || s.list.id === id) s.busy = false; settle(); },
    // new covers for one list (they arrive after the crate is shown)
    setTracks(id, tracks) {
      const l = lists.find(x => x.id === id); if (!l) return;
      l.tracks = tracks;
      const s = slots.find(x => x.list.id === id);
      if (!s) return;
      s.list = l; if (s.busy || !s.full) return;
      rebuild(s, true);
    },
    showPageOf(id) { const i = lists.findIndex(l => l.id === id); if (i >= 0 && Math.floor(i / PAGE) !== page) { page = Math.floor(i / PAGE); build(); } },
    visible() { return slots.map(s => s.list); },
    setTheme(t) { if (t === theme) return; theme = t; build(); },
    refresh() { if (size()) { place(); wake(); } },
    destroy() { cancelAnimationFrame(raf); ro?.disconnect(); slots.forEach(s => dispose(s.root)); renderer.dispose(); canvas.remove(); hits.remove(); prev.remove(); next.remove(); tag.remove(); },
  };
}
