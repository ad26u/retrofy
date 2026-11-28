export const STYLES = ['discman', 'tray', 'boombox'];
export const STYLE_NAMES = { discman: 'Discman', tray: 'Stereo', boombox: 'Boombox', handheld: 'Handheld', pc: 'Desktop PC', player: 'MP3 player', mdplayer: 'Disc player', orb: 'Glass orb' };
const ALL = [...STYLES, 'handheld', 'pc', 'player', 'mdplayer', 'orb'];
const THEME_DEVICES = { aero: ['orb'], y2k: ['discman'], psp: ['handheld'], xp: ['pc'], ipod: ['player'] };

export function devicesFor(theme) {
  return THEME_DEVICES[theme] || THEME_DEVICES.aero;
}

export function nextStyle(name) {
  const i = STYLES.indexOf(name);
  return STYLES[(i + 1) % STYLES.length] || STYLES[0];
}

const PLAIN_DISC = 'conic-gradient(from 0deg,#e8e8f0,#a8f0ff,#ffd6f5,#fff6b0,#b6ffcf,#e8e8f0)';

export function createDeck(el) {
  let style = STYLES[0];
  const faces = () => el.querySelectorAll('.face');
  const api = {
    get style() { return style; },
    setStyle(name) {
      style = ALL.includes(name) ? name : STYLES[0];
      ALL.forEach(s => el.classList.toggle(s, s === style));
    },
    setArt(url) {
      faces().forEach(f => { f.style.backgroundImage = url ? `url("${url}")` : PLAIN_DISC; });
      el.querySelectorAll('.screen-art').forEach(f => { f.style.backgroundImage = url ? `url("${url}")` : ''; });
    },
    setLcd(text) { const l = el.querySelector('.lcd'); if (l) l.textContent = text || ''; },
    open() { el.classList.add('open'); el.classList.remove('playing'); },
    close() { el.classList.remove('open', 'drop-ready', 'flying', 'flown'); },
    setPlaying(on) { el.classList.toggle('playing', !!on); },
    hasDisc(on) { el.classList.toggle('has-disc', !!on); },
  };
  return api;
}

export function wireDrop(el, deck, onDropIndex) {
  el.addEventListener('dragover', e => {
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    el.classList.add('drop-ready');
    deck.open();
  });
  el.addEventListener('dragleave', () => { el.classList.remove('drop-ready'); deck.close(); });
  el.addEventListener('drop', e => {
    e.preventDefault();
    el.classList.remove('drop-ready');
    const i = Number(e.dataTransfer?.getData('text/aero-index'));
    if (Number.isInteger(i) && i >= 0) onDropIndex(i);
    else deck.close();
  });
}
