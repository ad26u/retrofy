import { deviceHTML, mediaHTML, DEVICE_NAMES, colorFor } from './eras.mjs';
import { createStage } from './players3d/stage.mjs';

const THEME_DEVICES = { vinyls: ['turntable'], y2k: ['tapedeck'], aero: ['cdplayer'], tokyo: ['minidisc'], ipod: ['dock'] };
export const STYLE_NAMES = DEVICE_NAMES;

export function devicesFor(theme) {
  return THEME_DEVICES[theme] || THEME_DEVICES.vinyls;
}

const THEME_OF = Object.fromEntries(Object.entries(THEME_DEVICES).map(([t, [d]]) => [d, t]));

// One device per era. Where WebGL runs, it is a real 3D player that puts the song in itself;
// elsewhere it is the drawn device, which holds the media in its .slot and shows words on its .lcd.
export function createDeck(el, { stage: makeStage = createStage } = {}) {
  let stage = null;
  try { stage = makeStage(el); } catch { stage = null; }
  return stage ? realDeck(el, stage) : drawnDeck(el);
}

function realDeck(el, stage) {
  let style = null, track = null, landed = Promise.resolve();
  const colour = t => colorFor(THEME_OF[style] || 'vinyls', t);
  el.classList.add('gl');
  return {
    realtime: true,
    get style() { return style; },
    get landed() { return landed; },
    setStyle(name) {
      const next = THEME_OF[name] ? name : 'turntable';
      if (next === style) return;
      style = next;
      el.className = `deck gl dev-${style}`;
      el.setAttribute('aria-label', `${DEVICE_NAMES[style]} · drop a song here to play it`);
      stage.show(style, track, track ? colour(track) : undefined);
    },
    setTrack(t) {
      if (!t) { if (track) { track = null; stage.eject(); } el.classList.remove('has-disc'); return; }
      if (track && t.uri && t.uri === track.uri) return;
      track = t;
      el.classList.add('has-disc');
      landed = stage.insert(t, colour(t));
    },
    setArt() {},
    setLcd(text) { stage.setLcd?.(text); },
    setProgress(frac, ms) { stage.setProgress?.(frac, ms); },
    open() {}, close() { el.classList.remove('hot'); }, thud() {},
    setPlaying(on) { stage.setPlaying(!!on); el.classList.toggle('playing', !!on); },
    hasDisc() {},
    slotRect() { return stage.seatRect?.() || el.getBoundingClientRect(); },
    // presses on the player's own buttons, keys and lids (focus mode)
    set onAction(fn) { stage.onAction = fn; },
    set onVolume(fn) { stage.onVolume = fn; },
    say(text) { stage.say?.(text); },
    setVolume(v) { stage.setVolume?.(v); },
    // the room (focus): the words on its wall and the next song on its pile
    prepareRoom() { return stage.prepareRoom?.() || null; },
    get roomOpen() { return !!stage.roomOpen; },
    lookIn() { stage.lookIn?.(); },
    comeIn(sec) { stage.comeIn?.(sec); },
    setLyrics(l) { stage.setLyrics?.(l); },
    setNext(t) { stage.setNext?.(t || null, t ? colour(t) : undefined); },
    showWords(on) { stage.showWords?.(on); },
  };
}

function drawnDeck(el) {
  let style = null;
  let track = null;
  let thudT = 0;
  const slot = () => el.querySelector('.slot');
  const fill = () => {
    const s = slot();
    if (!s) return;
    s.innerHTML = track ? mediaHTML(THEME_OF[style], track, 'device') : '';
  };
  const api = {
    realtime: false,
    set onAction(fn) {},
    set onVolume(fn) {},
    say() {}, setVolume() {}, prepareRoom() { return null; }, lookIn() {}, roomOpen: false, comeIn() {}, setLyrics() {}, setNext() {}, showWords() {},
    get style() { return style; },
    setStyle(name) {
      const next = THEME_OF[name] ? name : 'turntable';
      if (next === style) return;
      style = next;
      el.className = `deck dev-${style}`;
      el.innerHTML = `<div class="dshadow"></div><div class="dev3d">${deviceHTML(style)}</div>`;
      el.setAttribute('aria-label', `${DEVICE_NAMES[style]} · drop a song here to play it`);
      fill();
    },
    setTrack(t) { track = t || null; fill(); el.classList.toggle('has-disc', !!track); },
    setArt(url) { if (track && track.imageUrl !== url) { track = { ...track, imageUrl: url }; fill(); } },
    setLcd(text) { el.querySelectorAll('.lcd').forEach(l => { l.textContent = text || ''; }); },
    setProgress(frac) { const b = el.querySelector('.pbar'); if (b) b.style.width = `${Math.max(0, Math.min(1, frac)) * 100}%`; },
    open() { el.classList.add('open'); el.classList.remove('playing'); },
    close() { el.classList.remove('open', 'hot', 'flying', 'flown'); },
    setPlaying(on) { el.classList.toggle('playing', !!on && !el.classList.contains('open')); },
    // Something landed in it: it gives a little under the weight and settles.
    thud() {
      el.classList.remove('thud');
      void el.offsetWidth;
      el.classList.add('thud');
      clearTimeout(thudT);
      thudT = setTimeout(() => el.classList.remove('thud'), 650);
    },
    hasDisc(on) { el.classList.toggle('has-disc', !!on); },
    slotRect() { const s = slot(); return s ? s.getBoundingClientRect() : el.getBoundingClientRect(); },
  };
  return api;
}
