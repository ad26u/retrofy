const SELECTED_TOP = 175;
const PACK = 18;
const GAP_ABOVE = 70;
const GAP_BELOW = 150;
const RANGE = 6;
const TILT = 55;
const PILE_TILT = 55;
const PILE_STEP = 18;
const twist = i => ((i * 37) % 7) - 3;

const FLOW_CENTER = 190;
const FLOW_NEAR = 150;
const FLOW_STEP = 42;
const FLOW_TURN = 62;
const FLOW_RANGE = 5;

function flowLayout(count, selectedIndex) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const o = i - selectedIndex;
    const d = Math.abs(o);
    const shift = d === 0 ? 0 : FLOW_NEAR + (d - 1) * FLOW_STEP;
    out.push({
      top: SELECTED_TOP, left: FLOW_CENTER + Math.sign(o) * shift, offsetX: 0,
      scale: d === 0 ? 1.08 : 0.9, rotateX: 0, rotateZ: 0,
      rotateY: o === 0 ? 0 : o < 0 ? FLOW_TURN : -FLOW_TURN,
      tilted: false, z: 100 - d, visible: d <= FLOW_RANGE,
    });
  }
  return out;
}

const FLOAT_STEP = 96;
const FLOAT_RANGE = 3;

function floatLayout(count, selectedIndex) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const o = i - selectedIndex;
    const d = Math.abs(o);
    out.push({
      top: SELECTED_TOP + o * FLOAT_STEP + (o > 0 ? 70 : 0),
      left: d === 0 ? 70 : (i % 2 ? 190 : 0),
      offsetX: 0, rotateX: 0, rotateY: 0, rotateZ: 0, tilted: false,
      scale: d === 0 ? 1 : Math.max(0.3, 0.6 - (d - 1) * 0.1),
      z: 100 - d, visible: d <= FLOAT_RANGE,
    });
  }
  return out;
}

export function computeStackLayout(count, selectedIndex, mode = 'crate') {
  if (mode === 'flow') return flowLayout(count, selectedIndex);
  if (mode === 'float') return floatLayout(count, selectedIndex);
  const out = [];
  for (let i = 0; i < count; i++) {
    const o = i - selectedIndex;
    const d = Math.abs(o);
    let top = SELECTED_TOP;
    if (o < 0) top = SELECTED_TOP - GAP_ABOVE - (d - 1) * PILE_STEP;
    if (o > 0) top = SELECTED_TOP + GAP_BELOW + (d - 1) * PACK;
    out.push({
      top,
      left: 0,
      rotateY: 0,
      offsetX: d === 0 ? 70 : 0,
      scale: d === 0 ? 1.12 : 1 - d * 0.03,
      rotateX: o === 0 ? 0 : o < 0 ? PILE_TILT : -TILT,
      rotateZ: o < 0 ? twist(i) : 0,
      tilted: o !== 0,
      z: 100 - d,
      visible: d <= RANGE,
    });
  }
  return out;
}

import { springStep, isSettled } from './motion.mjs';

export function nextIndex(current, delta, count) {
  if (count <= 0) return 0;
  return Math.max(0, Math.min(count - 1, current + delta));
}

const MODES = { ipod: 'flow', aero: 'float' };
const modeFor = () => MODES[document.body.dataset.theme] || 'crate';

const KEYS = ['x', 'y', 'rx', 'ry', 'rz', 's'];
const targetOf = l => ({ x: l.left + l.offsetX, y: l.top, rx: l.rotateX, ry: l.rotateY, rz: l.rotateZ, s: l.scale });
const transformOf = p => `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, 0) rotateY(${p.ry.toFixed(2)}deg) rotateX(${p.rx.toFixed(2)}deg) rotateZ(${p.rz.toFixed(2)}deg) scale(${p.s.toFixed(4)})`;

const NOTCH = 50;
const TRACKPAD_STEP = 60;
const MIN_STEP_MS = 40;
const IDLE_RESET_MS = 220;

export function createStack(el, { onSelect, onActivate, onNearEnd, onUserSelect = () => {} }) {
  let items = [];
  let selected = 0;
  let springs = [];
  let targets = [];
  let raf = null;
  let last = 0;

  const covers = () => el.querySelectorAll('.cover');

  function frame() {
    const t = performance.now();
    const dt = last ? Math.max(1, t - last) : 16;
    last = t;
    let moving = false;
    covers().forEach((c, i) => {
      const sp = springs[i], tg = targets[i];
      if (!sp || !tg) return;
      const p = {};
      for (const k of KEYS) {
        sp[k] = springStep(sp[k], tg[k], dt);
        if (isSettled(sp[k], tg[k], k === 's' ? 0.0005 : 0.01)) sp[k] = { x: tg[k], v: 0 };
        else moving = true;
        p[k] = sp[k].x;
      }
      c.style.transform = transformOf(p);
    });
    raf = moving ? requestAnimationFrame(frame) : null;
    if (!raf) last = 0;
  }

  function render({ instant = false } = {}) {
    const layout = computeStackLayout(items.length, selected, modeFor());
    covers().forEach((c, i) => {
      const l = layout[i];
      c.classList.toggle('sel', i === selected);
      c.classList.toggle('tilted', l.tilted);
      c.style.zIndex = l.z;
      c.style.opacity = l.visible ? 1 : 0;
      c.style.pointerEvents = l.visible ? 'auto' : 'none';
      const tg = targetOf(l);
      targets[i] = tg;
      if (instant || !springs[i]) springs[i] = Object.fromEntries(KEYS.map(k => [k, { x: tg[k], v: 0 }]));
      c.style.transform = transformOf(Object.fromEntries(KEYS.map(k => [k, springs[i][k].x])));
    });
    if (!instant && !raf) { last = 0; raf = requestAnimationFrame(frame); }
  }

  function select(i) {
    if (!items.length) return;
    const prev = selected;
    selected = nextIndex(i, 0, items.length);
    render();
    if (selected !== prev || i === 0) onSelect(selected);
    if (items.length - selected <= 3) onNearEnd();
  }

  let acc = 0, lastWheel = 0, lastStep = 0;
  function step(dir) {
    const t = performance.now();
    if (t - lastStep < MIN_STEP_MS) return;
    lastStep = t;
    const before = selected;
    select(nextIndex(selected, dir, items.length));
    if (selected !== before) onUserSelect();
  }
  el.addEventListener('wheel', e => {
    e.preventDefault();
    const t = performance.now();
    const dy = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY;
    if (!dy) return;
    if (t - lastWheel > IDLE_RESET_MS || Math.sign(dy) !== Math.sign(acc)) acc = 0;
    lastWheel = t;
    if (Math.abs(dy) >= NOTCH) { acc = 0; step(Math.sign(dy)); return; }
    acc += dy;
    if (Math.abs(acc) >= TRACKPAD_STEP) { const dir = Math.sign(acc); acc -= dir * TRACKPAD_STEP; step(dir); }
  }, { passive: false });

  return {
    setItems(tracks, { keepSelection = false } = {}) {
      el.querySelectorAll('.cover').forEach(c => c.remove());
      items = tracks;
      tracks.forEach((t, i) => {
        const c = document.createElement('div');
        c.className = 'cover';
        if (t.imageUrl) c.style.backgroundImage = `url("${t.imageUrl}")`;
        else { c.classList.add('placeholder'); c.textContent = '♫'; }
        c.title = `${t.name} — ${t.artists}`;
        c.onclick = () => { if (i === selected) onActivate(i); else { select(i); onUserSelect(); } };
        c.setAttribute('draggable', 'true');
        c.addEventListener('dragstart', e => {
          e.dataTransfer.setData('text/aero-index', String(i));
          e.dataTransfer.effectAllowed = 'copy';
        });
        el.appendChild(c);
      });
      if (!keepSelection) selected = 0;
      selected = nextIndex(selected, 0, items.length);
      springs = keepSelection ? springs.slice(0, tracks.length) : [];
      targets = [];
      render({ instant: !keepSelection });
      if (items.length) onSelect(selected);
    },
    select,
    relayout: () => render(),
    get selected() { return selected; },
    selectedRect() { const c = el.querySelectorAll('.cover')[selected]; return c ? c.getBoundingClientRect() : null; },
  };
}
