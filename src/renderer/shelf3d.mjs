import { shelfPose, wheelTarget, SHELF_FEEL } from './shelfLayout.mjs';
import { itemHTML, mediaHTML } from './eras.mjs';

// The shelf: your songs as records, tapes, CDs or covers on a real 3D shelf.
// Hover to flip through, click the one in front to play, or drag it onto the player.
const WINDOW = 36;          // items kept in the page on each side of the focus
const NOTCH = 50, TRACKPAD_STEP = 60, IDLE_RESET_MS = 220;
const K = (2 * Math.PI / 0.75) ** 2, C = 2 * 0.95 * Math.sqrt(K); // calm, weighty spring

function spring(s, t, dt) {
  let d = Math.min(dt, 0.05);
  while (d > 0) { const h = Math.min(d, 1 / 240); s.v += (-K * (s.x - t) - C * s.v) * h; s.x += s.v * h; d -= h; }
  return s;
}
const reduceMotion = () => { try { return !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// view: the real 3D shelf (shelfView.mjs). Without it (no WebGL) the shelf is drawn with page elements instead.
export function createShelf3d({ host, scene, recs, rigs, lip, deckEl, deck, view = null }, hooks) {
  const h = { onSelect() {}, onUserSelect() {}, onPass() {}, onActivate() {}, onNearEnd() {}, onDrop() {}, ...hooks };
  let items = [];
  let theme = document.body.dataset.theme;
  const els = new Map();
  const S = { f: { x: 0, v: 0 }, tx: { x: 0, v: 0 }, ty: { x: 0, v: 0 } };
  let target = 0, mx = 0.5, my = 0.5, over = false, locked = false, dragI = -1, scale = 1;
  let cur = -1, raf = null, last = 0;

  const feel = () => SHELF_FEEL[theme] || SHELF_FEEL.vinyls;
  const count = () => items.length;

  function make(i) {
    const wrap = document.createElement('div');
    wrap.innerHTML = itemHTML(theme, items[i]);
    const el = wrap.firstElementChild;
    el.dataset.i = i;
    el.title = `${items[i].name} — ${items[i].artists}`;
    recs.appendChild(el);
    els.set(i, el);
    markOut(i, el);
    return el;
  }

  function sync() {
    if (view) return;
    const c = Math.round(S.f.x);
    for (const [i, el] of els) if (Math.abs(i - c) > WINDOW + 4 && i !== dragI) { el.remove(); els.delete(i); }
    for (let i = Math.max(0, c - WINDOW); i <= Math.min(count() - 1, c + WINDOW); i++) if (!els.has(i)) make(i);
  }

  let viewBusy = false;
  function layout(dt = 0, real = dt) {
    if (view) { viewBusy = view.frame({ f: S.f.x, tx: S.tx.x * .9, ty: S.ty.x * .9, dragI }, dt, real); return; }
    const f = feel(), gl0 = theme === 'vinyls' ? 0.06 : 0.1, gl1 = theme === 'vinyls' ? 0.16 : 0.2;
    for (const [i, el] of els) {
      const p = shelfPose(i - S.f.x, f);
      el.style.transform = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,${p.z.toFixed(1)}px) rotateY(${p.ry.toFixed(2)}deg)`;
      // Only touch what changed: a changed variable makes the browser redo that item's style (and for the gloss,
      // repaint it), which across a whole shelf on a big screen is what made scrolling stutter.
      const v = el._v || (el._v = {});
      const pull = i === dragI ? '0' : p.pull.toFixed(2), sh = p.shade.toFixed(2), gl = (gl0 + p.pull * gl1).toFixed(2);
      if (v.pull !== pull) el.style.setProperty('--pull', v.pull = pull);
      if (v.sh !== sh) el.style.setProperty('--sh', v.sh = sh);
      if (v.gl !== gl) el.style.setProperty('--gl', v.gl = gl);
      // An item to the right of the front one is turned so its right side faces you, and the other way round; its far side and its back
      // can't be seen, so they are left out (fewer layers for the browser to draw on big screens).
      const side = i === dragI ? '' : (i - S.f.x) >= .5 ? 'on-r' : (i - S.f.x) <= -.5 ? 'on-l' : '';
      if (v.side !== side) { if (v.side) el.classList.remove(v.side); if (side) el.classList.add(side); v.side = side; }
      el.classList.toggle('front', p.pull > 0.5);
      el.classList.toggle('lifted', i === dragI);
    }
  }

  function rig() {
    if (view) return;
    const t = `scale(${scale}) rotateX(${(7 + S.ty.x).toFixed(2)}deg) rotateY(${S.tx.x.toFixed(2)}deg)`;
    rigs.forEach(r => { r.style.transform = t; });
  }

  function frame(now) {
    const dt = last ? (now - last) / 1000 : 1 / 60;
    last = now;
    if (reduceMotion()) { S.f = { x: target, v: 0 }; S.tx = { x: 0, v: 0 }; S.ty = { x: 0, v: 0 }; } else {
      spring(S.f, target, dt); spring(S.tx, (mx - 0.5) * 7, dt); spring(S.ty, (my - 0.5) * -4, dt);
    }
    sync(); rig(); layout(Math.min(dt, .05), dt);
    const n = clamp(Math.round(S.f.x), 0, Math.max(0, count() - 1));
    if (count() && n !== cur) { cur = n; h.onPass(n); }
    const settled = Math.abs(S.f.x - target) < 0.001 && Math.abs(S.f.v) < 0.001 && Math.abs(S.tx.v) < 0.001 && Math.abs(S.ty.v) < 0.001;
    if (settled && (view ? !viewBusy : !over) && dragI < 0) { S.f.x = target; if (!view) layout(); raf = null; last = 0; return; }
    raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };

  let selectedIdx = 0;
  function setTarget(t, { user = false } = {}) {
    if (!count()) return;
    target = clamp(t, 0, count() - 1);
    const n = Math.round(target);
    if (n !== selectedIdx) { selectedIdx = n; h.onSelect(n); if (user) h.onUserSelect(n); }
    if (count() - n <= 4) h.onNearEnd();
    wake();
  }

  function fit() {
    const w = window.innerWidth || 1280, hh = scene.clientHeight || 380;
    scale = clamp(Math.min(w / 1250, hh / 380), 0.5, 1.3);
    view?.resize(scale);
    wake();
  }
  window.addEventListener('resize', fit);

  function zone() {
    if (view) return view.zone();
    const l = lip.getBoundingClientRect(), hgt = 270 * scale;
    return { left: Math.max(0, l.left), right: Math.min(window.innerWidth, l.right), top: l.top - hgt, bottom: l.bottom };
  }

  // The mouse only tilts the shelf a little, for depth. Flipping is the wheel, the arrows or a click.
  host.addEventListener('pointermove', e => {
    if (press) return;
    const z = zone();
    const inside = e.clientX >= z.left && e.clientX <= z.right && e.clientY >= z.top && e.clientY <= z.bottom;
    if (!inside) { if (over) { over = false; mx = 0.5; my = 0.5; view?.hover(-1); wake(); } return; }
    over = true;
    if (view) { const i = locked ? -1 : view.pick(e.clientX, e.clientY); view.hover(i); scene.style.cursor = i < 0 ? '' : 'pointer'; scene.title = i < 0 ? '' : `${items[i].name} — ${items[i].artists}`; }
    mx = e.clientX / window.innerWidth; my = (e.clientY - z.top) / Math.max(1, z.bottom - z.top);
    wake();
  });
  host.addEventListener('pointerleave', () => { view?.hover(-1); over = false; mx = 0.5; my = 0.5; wake(); });

  let acc = 0, lastWheel = 0;
  scene.addEventListener('wheel', e => {
    e.preventDefault();
    if (locked) return;
    const t = performance.now(), dy = e.deltaMode === 1 ? e.deltaY * 40 : (e.deltaY || e.deltaX);
    if (!dy) return;
    if (t - lastWheel > IDLE_RESET_MS || Math.sign(dy) !== Math.sign(acc)) acc = 0;
    lastWheel = t;
    const step = dir => setTarget(wheelTarget(target, dir, count()), { user: true });
    if (Math.abs(dy) >= NOTCH) { acc = 0; step(Math.sign(dy)); return; }
    acc += dy;
    if (Math.abs(acc) >= TRACKPAD_STEP) { const dir = Math.sign(acc); acc -= dir * TRACKPAD_STEP; step(dir); }
  }, { passive: false });

  // Grab the one in front and put it on the player yourself.
  let press = null, ghost = null, dragged = false;
  const mediaOf = i => els.get(i)?.querySelector('.media');
  // Where the moving thing starts: the media inside, or the cover itself when the era has no media (iPod).
  function srcRect(i) {
    if (view) return view.rect(i);
    const el = els.get(i);
    if (!el) return null;
    const m = el.querySelector('.media').getBoundingClientRect();
    if (m.width > 2 && m.height > 2) return m;
    return (el.querySelector('.lid .art, .f') || el).getBoundingClientRect();
  }
  let playingUri = null;
  const markOut = (i, el) => el.classList.toggle('out', !!playingUri && items[i]?.uri === playingUri);
  function makeGhost(i, size) {
    const g = document.createElement('div');
    g.className = 'ghost';
    const pic = view?.still(i, size.width, size.height);
    if (pic) { g.appendChild(pic); g.classList.add('real'); g._free = pic._free; } else g.innerHTML = mediaHTML(theme, items[i], 'device');
    Object.assign(g.style, { left: '0px', top: '0px', width: size.width + 'px', height: size.height + 'px' });
    host.appendChild(g);
    return g;
  }
  function ghostSize() {
    // with a real 3D player the one in your hand is hand-sized; a tape is wider than it is tall
    if (view) return { vinyls: { width: 190, height: 190 }, y2k: { width: 196, height: 128 }, aero: { width: 176, height: 176 }, tokyo: { width: 140, height: 140 }, ipod: { width: 176, height: 176 } }[theme];
    if (deck.realtime) return theme === 'y2k' ? { width: 150, height: 96 } : { width: 140, height: 140 };
    const r = deck.slotRect();
    const k = r.width ? Math.max(1, 150 / Math.max(r.width, r.height)) : 1;
    return { width: (r.width || 160) * k, height: (r.height || 160) * k };
  }
  const isOver = (el, x, y) => { const r = el.getBoundingClientRect(); return x > r.left && x < r.right && y > r.top && y < r.bottom; };

  const at = e => { if (view) return view.pick(e.clientX, e.clientY); const r = e.target.closest('.rec'); return r ? +r.dataset.i : -1; };
  (view ? scene : recs).addEventListener('pointerdown', e => {
    if (locked || e.button !== 0) return;
    const i = at(e);
    if (i < 0) return;
    if (Math.abs(i - S.f.x) >= 0.5) return;
    press = { i, x: e.clientX, y: e.clientY };
    dragged = false;
    try { scene.setPointerCapture(e.pointerId); } catch {}
  });
  scene.addEventListener('pointermove', e => {
    if (!press) return;
    if (!ghost) {
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < 7) return;
      ghost = makeGhost(press.i, ghostSize());
      dragI = press.i; locked = true; dragged = true;
      host.classList.add('dragging');
      wake();
    }
    const w = parseFloat(ghost.style.width), hh = parseFloat(ghost.style.height);
    ghost.style.transform = `translate(${e.clientX - w / 2}px,${e.clientY - hh / 2}px) rotate(${(e.clientX - press.x) / 5}deg) scale(.95)`;
    deckEl.classList.toggle('hot', isOver(deckEl, e.clientX, e.clientY));
  }, true);
  function endDrag() {
    if (!press) return;
    const p = press; press = null;
    if (!ghost) { if (!locked) h.onActivate(p.i); return; } // a plain click on the one in front plays it
    const g = ghost; ghost = null;
    const hot = deckEl.classList.contains('hot');
    deckEl.classList.remove('hot');
    if (hot) { deck.setTrack(items[p.i]); deck.open(); deckEl.classList.add('flying'); }
    host.classList.remove('dragging');
    const from = g.getBoundingClientRect();
    let to = hot ? deck.slotRect() : (srcRect(p.i) || from);
    if (hot && deck.realtime) {
      // it goes into the player's seat, getting smaller as it goes in, and the 3D player takes it from there
      const gw = parseFloat(g.style.width), gh = parseFloat(g.style.height);
      const k = to.width / Math.max(gw, gh), cx = to.left + to.width / 2, cy = to.top + to.height / 2;
      to = { left: cx - gw * k / 2, top: cy - gh * k / 2, width: gw * k, height: gh * k };
      g.classList.add('into');
    }
    land(g, from, to, hot ? 480 : 560).then(() => {
      dragI = -1; locked = false; wake();
      deckEl.classList.remove('flying');
      if (hot) { deck.thud?.(); h.onDrop(p.i); }
    });
  }
  scene.addEventListener('pointerup', endDrag);
  scene.addEventListener('pointercancel', () => { if (!ghost) { press = null; return; } endDrag(); });

  function land(g, from, to, ms, arc = false) {
    g.style.transform = 'none'; g.style.transformOrigin = '0 0';
    Object.assign(g.style, { left: to.left + 'px', top: to.top + 'px', width: to.width + 'px', height: to.height + 'px' });
    const sx = from.width / Math.max(1, to.width), sy = from.height / Math.max(1, to.height), dx = from.left - to.left, dy = from.top - to.top;
    if (reduceMotion() || !g.animate) { g._free?.(); g.remove(); return Promise.resolve(); }
    const frames = arc
      ? [{ transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})` }, { transform: `translate(${dx * 0.45}px,${dy * 0.45 - 90}px) scale(${(sx + 1) / 2},${(sy + 1) / 2})`, offset: 0.5 }, { transform: 'none' }]
      : [{ transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})` }, { transform: 'none' }];
    return new Promise(res => {
      const a = g.animate(frames, { duration: ms, easing: arc ? 'cubic-bezier(.3,.7,.2,1)' : 'cubic-bezier(.34,1.25,.64,1)' });
      const done = () => { g._free?.(); g.remove(); res(); };
      a.onfinish = done; a.oncancel = done;
      setTimeout(() => { if (g.isConnected) done(); }, ms + 400);
    });
  }

  (view ? scene : recs).addEventListener('click', e => {
    if (dragged) { dragged = false; return; }
    const i = at(e);
    if (i < 0 || locked) return;
    if (Math.abs(i - S.f.x) >= 0.5) setTarget(i, { user: true });
  });

  const api = {
    setItems(tracks, { keepSelection = false } = {}) {
      items = tracks.slice();
      els.forEach(el => el.remove()); els.clear(); view?.setItems(items, { grow: keepSelection });
      if (!keepSelection) { target = 0; S.f = { x: 0, v: 0 }; selectedIdx = 0; }
      target = clamp(target, 0, Math.max(0, count() - 1));
      selectedIdx = Math.round(target);
      cur = selectedIdx; // no flick sound for the first look
      fit(); sync(); layout(); wake();
      if (count()) h.onSelect(selectedIdx);
    },
    select(i) { setTarget(Math.round(i)); },
    // Songs just put on the shelf from a crate slide in along the shelf from its left end and line up:
    // the far end fills first and the one in front comes last, so none of them crosses another, the
    // shelf board or the middle of the screen.
    // from: where they were lifted out of their crate (the 3D shelf carries them from there).
    // leave: the songs on the shelf are gathered up and taken home; true if there was anything to carry.
    leave(home, onHome = () => {}) {
      if (view && !reduceMotion() && view.leave(home, onHome)) { wake(); return true; }
      onHome(); return false;
    },
    deal({ stagger = 22, settle = 450, from = null } = {}) {
      if (view) { if (reduceMotion()) return 0; const n = view.deal({ from }); wake(); return n; }
      if (reduceMotion() || !els.size) return 0;
      const f = feel(), k = scale || 1;
      const left = (window.innerWidth || 1280) / 2 / k + 260;     // just past the left edge of the window
      const order = [...els].map(([i, el]) => ({ el, x: shelfPose(i - S.f.x, f).x })).sort((a, b) => b.x - a.x);
      order.forEach(({ el, x }, n) => {
        el.style.setProperty('--dx', `${(-(x + left)).toFixed(0)}px`);
        el.style.animationDelay = `${n * stagger}ms`;
        el.classList.remove('deal'); void el.offsetWidth; el.classList.add('deal');
      });
      clearTimeout(api._dealT);
      if (globalThis.__retrofyHold) return els.size;      // frame-by-frame checks keep it for stepping
      api._dealT = setTimeout(() => els.forEach(el => { el.classList.remove('deal'); el.style.animationDelay = ''; }), (order.length - 1) * stagger + settle);
      return els.size;
    },
    relayout() { theme = document.body.dataset.theme; view?.setTheme(theme); els.forEach(el => el.remove()); els.clear(); fit(); sync(); layout(); wake(); },
    get selected() { return selectedIdx; },
    get count() { return count(); },
    get locked() { return locked; },
    lock(on) { locked = !!on; },
    selectedRect() { return srcRect(selectedIdx); },
    markPlaying(uri) { playingUri = uri || null; view?.markPlaying(playingUri); els.forEach((el, i) => markOut(i, el)); },
    frontRect(i) { if (view) return view.rect(i); const el = els.get(i); return el ? (el.querySelector('.lid .art, .f') || el).getBoundingClientRect() : null; },
    // The media leaves its sleeve and flies into the player.
    flyToDevice(i) {
      const src = srcRect(i);
      if (!src || !items[i]) return Promise.resolve();
      deck.open();
      dragI = i; wake();
      const trayFirst = deckEl.classList.contains('dev-pc') && !reduceMotion() ? 520 : 0; // the drive tray slides out first
      return new Promise(res => setTimeout(res, trayFirst)).then(() => {
        const to = deck.slotRect();
        const g = makeGhost(i, { width: to.width, height: to.height });
        return land(g, src, to, 900, true);
      }).then(() => { dragI = -1; wake(); });
    },
  };
  if (view) { view.setTheme(theme); new MutationObserver(wake).observe(document.body, { attributes: true, attributeFilter: ['class'] }); }   // dark mode: draw it again
  fit();
  return api;
}
