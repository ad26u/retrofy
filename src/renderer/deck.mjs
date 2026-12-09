import { deviceHTML, mediaHTML, DEVICE_NAMES } from './eras.mjs';

const THEME_DEVICES = { vinyls: ['turntable'], y2k: ['tapedeck'], aero: ['cdplayer'], xp: ['pc'], ipod: ['dock'] };
export const STYLE_NAMES = DEVICE_NAMES;

export function devicesFor(theme) {
  return THEME_DEVICES[theme] || THEME_DEVICES.vinyls;
}

const THEME_OF = Object.fromEntries(Object.entries(THEME_DEVICES).map(([t, [d]]) => [d, t]));

// One device per era. The device holds the media in its .slot and shows words on its .lcd.
export function createDeck(el) {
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
