const MAP = {
  vinyls: { select: 'flick', load: 'sleeve-slide', insert: 'needle-drop', button: 'soft-click' },
  y2k: { select: 'flick', load: 'cart-slide', insert: 'snap', button: 'chrome-click' },
  aero: { select: 'flick', load: 'bubble-rise', insert: 'splash', button: 'glass-tap' },
  tokyo: { select: 'flick', load: 'tray-motor', insert: 'tray-thunk', button: 'click' },
  ipod: { select: 'flick', load: 'click', insert: 'soft-click', button: 'wheel-tick' },
};

export function soundFor(theme, moment) {
  return (MAP[theme] || MAP.vinyls)[moment];
}

let ctx = null;
function audio() {
  if (ctx) return ctx;
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return null;
  try { ctx = new AC(); } catch { ctx = null; }
  return ctx;
}

function tone(c, { type = 'sine', from, to = from, dur, gain = 0.15, at = 0 }) {
  const t = c.currentTime + at;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

function noise(c, { dur, gain = 0.12, freq = 1200, q = 0.8, sweepTo, at = 0, type = 'bandpass' }) {
  const t = c.currentTime + at;
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(c.destination);
  src.start(t); src.stop(t + dur + 0.02);
}

// A soft paper-and-cardboard flick as each item passes: quiet, and quieter still when flipping fast.
let lastFlick = 0;
function flick(c) {
  const t = performance.now(), gap = t - lastFlick;
  if (gap < 90) return;
  lastFlick = t;
  const len = Math.ceil(c.sampleRate * 0.06), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  src.buffer = buf; f.type = 'bandpass'; f.frequency.value = 900 + Math.random() * 300; f.Q.value = 0.8;
  g.gain.value = Math.min(0.05, 0.012 + gap / 12000);
  src.connect(f).connect(g).connect(c.destination); src.start();
}

const SYNTHS = {
  flick,
  'sleeve-slide': c => noise(c, { dur: 0.45, gain: 0.05, freq: 700, sweepTo: 1400, q: 0.7 }),
  'needle-drop': c => { noise(c, { dur: 0.08, gain: 0.05, freq: 2500, q: 1.5 }); noise(c, { dur: 0.6, gain: 0.015, freq: 4000, q: 0.5, at: 0.08 }); },
  'bubble-blip': c => tone(c, { from: 520, to: 980, dur: 0.09, gain: 0.08 }),
  'bubble-rise': c => { tone(c, { from: 300, to: 900, dur: 0.35, gain: 0.07 }); tone(c, { from: 700, to: 1400, dur: 0.12, gain: 0.05, at: 0.25 }); },
  splash: c => { noise(c, { dur: 0.45, gain: 0.14, freq: 900, sweepTo: 300, q: 0.6 }); tone(c, { from: 240, to: 120, dur: 0.25, gain: 0.06 }); },
  'glass-tap': c => tone(c, { from: 1800, to: 1600, dur: 0.12, gain: 0.05, type: 'triangle' }),
  'soft-click': c => noise(c, { dur: 0.03, gain: 0.08, freq: 3000, q: 2 }),
  click: c => { noise(c, { dur: 0.025, gain: 0.1, freq: 2200, q: 3 }); tone(c, { from: 1200, to: 900, dur: 0.03, gain: 0.04, type: 'square' }); },
  tick: c => noise(c, { dur: 0.02, gain: 0.09, freq: 4000, q: 4 }),
  'wheel-tick': c => tone(c, { from: 2600, to: 2400, dur: 0.012, gain: 0.05, type: 'square' }),
  'chrome-click': c => { tone(c, { from: 3200, to: 2600, dur: 0.04, gain: 0.05, type: 'triangle' }); noise(c, { dur: 0.02, gain: 0.05, freq: 5000, q: 5 }); },
  'cart-slide': c => noise(c, { dur: 0.5, gain: 0.07, freq: 600, sweepTo: 1800, q: 1.2 }),
  snap: c => { noise(c, { dur: 0.04, gain: 0.14, freq: 1500, q: 2 }); tone(c, { from: 180, to: 90, dur: 0.08, gain: 0.08 }); },
  'tray-motor': c => { tone(c, { from: 90, to: 110, dur: 0.7, gain: 0.05, type: 'sawtooth' }); noise(c, { dur: 0.7, gain: 0.04, freq: 400, q: 1 }); },
  'tray-thunk': c => { tone(c, { from: 140, to: 60, dur: 0.15, gain: 0.12 }); noise(c, { dur: 0.06, gain: 0.08, freq: 800, q: 1 }); },
};

export const sfx = {
  enabled: true,
  log: [],
  play(theme, moment) {
    if (!this.enabled) return;
    const name = soundFor(theme, moment);
    if (!name) return;
    this.log.push(name);
    const c = audio();
    if (!c) return;
    if (c.state === 'suspended') c.resume().catch(() => {});
    try { SYNTHS[name]?.(c); } catch {}
  },
};

export const playSound = moment => sfx.play(document.body.dataset.theme, moment);
