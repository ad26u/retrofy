// What each era's shelf holds, what it is called, and how its media and device look.
export const ERA = {
  vinyls: { one: 'record', many: 'records', shelf: 'Crate', on: 'In the crate', empty: 'Nothing on the deck', hint: 'Pick a record from the crate' },
  y2k: { one: 'tape', many: 'tapes', shelf: 'Rack', on: 'On the rack', empty: 'No tape in', hint: 'Pick a tape from the rack' },
  aero: { one: 'CD', many: 'CDs', shelf: 'Shelf', on: 'On the shelf', empty: 'No disc in', hint: 'Pick a CD from the shelf' },
  xp: { one: 'CD', many: 'CDs', shelf: 'Shelf', on: 'On the shelf', empty: 'No disc in', hint: 'Pick a CD from the shelf' },
  ipod: { one: 'song', many: 'songs', shelf: 'Shelf', on: 'On the shelf', empty: 'Nothing playing', hint: 'Pick a cover from the shelf' },
};
export const eraOf = theme => ERA[theme] || ERA.vinyls;

const PALETTES = {
  vinyls: ['#e85d3f', '#1f4e5f', '#c0392b', '#2e3a87', '#0f3d3e', '#3d5a80', '#141414', '#6a4c93', '#264653', '#6b705c'],
  y2k: ['#ff4fa3', '#6a5cff', '#14c8c8', '#ff9f1c', '#7ae582', '#b86bff', '#ff5d73', '#4fc3ff'],
  aero: ['#2a9be6', '#4cc46a', '#5ad1ff', '#7ed957', '#ffd84d', '#9fe0ff', '#ff9ac9', '#1c8fdc'],
  xp: ['#245edb', '#3c9a3c', '#e8711a', '#5fa0ff', '#8a5cc7', '#d9343a', '#1aa0a8', '#f2b51c'],
  ipod: ['#111114', '#f7c21b', '#2d7ff9', '#e8364f', '#13b28a', '#8a4dff', '#ff7a1a', '#f2f2f4'],
};
const SHELLS = ['#4b3d7a', '#c8336f', '#1f8f9a', '#e0a800', '#3a3a46', '#d9d9e6', '#7a2bd9', '#2c6be0'];

function hash(s) {
  let h = 2166136261;
  for (const c of String(s || '')) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export const colorFor = (theme, t) => { const p = PALETTES[theme] || PALETTES.vinyls; return p[hash(t?.id || t?.uri || t?.name) % p.length]; };
const shellFor = t => SHELLS[hash((t?.id || '') + 'shell') % SHELLS.length];

export const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pct = c => '%' + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0');
export const artVar = url => (url ? `--art:url('${String(url).replace(/['"\\()\s<>]/g, pct)}')` : '--art:none');

// The thing that moves: the record, the tape, the disc or the cover.
// `where` is 'item' (inside its sleeve/case on the shelf) or 'device' (in the player, or flying to it).
export function mediaHTML(theme, t, where = 'item') {
  const title = esc(t?.name || ''), artist = esc(t?.artists || ''), art = artVar(t?.imageUrl);
  if (theme === 'y2k') {
    const shell = `--shell:${shellFor(t)}`;
    if (where === 'item') return `<div class="cassette v" style="${shell}"><div class="lab"><b>${title}</b></div><div class="win"><i class="reel a"></i><i class="reel b"></i></div></div>`;
    return `<div class="cassette" style="${shell}"><div class="lab">${title}</div><div class="win"><i class="reel a"></i><i class="reel b"></i></div></div>`;
  }
  if (theme === 'aero') return `<div class="cd" style="${art}"><i></i><b>${artist}</b></div>`;
  if (theme === 'xp') return `<div class="cdr"><b>${title}</b><i>${artist}</i></div>`;
  if (theme === 'ipod') return `<div class="sq" style="${art}"></div>`;
  return `<div class="disc" style="${art}"><i></i></div>`;
}

// One item on the shelf: a sleeve, a case, or an album block, with the media inside.
export function itemHTML(theme, t) {
  const spine = `--spine:${colorFor(theme, t)}`, art = artVar(t?.imageUrl);
  const label = `${esc(t?.artists || '')} · ${esc(t?.name || '')}`;
  if (theme === 'vinyls') {
    return `<div class="rec" style="${spine};${art}"><div class="shadow"></div><div class="media">${mediaHTML(theme, t)}</div>`
      + `<div class="face f"><i></i></div><div class="face bk"><i></i></div><div class="face sd r"><i></i></div><div class="face sd l"><i></i></div><div class="face tp"></div></div>`;
  }
  return `<div class="rec" style="${spine};${art}"><div class="shadow"></div><div class="media">${mediaHTML(theme, t)}</div>`
    + `<div class="face bk"></div><div class="face sd l"><span>${label}</span><i></i></div><div class="face sd r"><i></i></div><div class="face tp"></div>`
    + `<div class="face lid"><div class="art"></div><div class="pl"><i></i></div></div></div>`;
}

// The players. Every device has one .slot where the media lands, and a .lcd for words.
const DEVICES = {
  turntable: `<div class="plinth"><div class="platter"><div class="mat"></div><div class="slot spin"></div><div class="spindle"></div></div>
    <div class="arm"><div class="cw"></div><div class="pv"></div><div class="rod"><div class="hd"></div></div></div>
    <div class="rpm"><span>33</span><span class="off">45</span></div><div class="led"></div><div class="knob"></div><div class="lcd" hidden></div></div>`,
  tapedeck: `<div class="body"><div class="keys"><span>REW</span><span class="pk">PLAY</span><span>FF</span><span>STOP</span></div>
    <div class="door"><div class="slot"></div></div><div class="meter"><i></i><i></i><i></i><i></i><i></i><i></i></div>
    <div class="brandplate">RETROFY · AUTO REVERSE</div><div class="dial"></div><div class="led"></div><div class="lcd" hidden></div></div>`,
  cdplayer: `<div class="body"><div class="shell"></div><div class="well"><div class="slot"></div></div><div class="dome"></div><div class="led"></div><div class="lcd">RETROFY</div></div>`,
  pc: `<div class="tower"><div class="tw"></div><div class="ts"></div><div class="tt"></div>
    <div class="tray"><div class="slot"></div><div class="lipf"></div></div>
    <div class="tf"><div class="bay a"><small>CD-RW</small><span class="act"></span><em></em></div><div class="bay b"></div>
    <div class="logo">RETROFY</div><div class="pwr"></div><div class="ports"><i></i><i></i><b></b><b></b></div><div class="grille"></div></div><div class="lcd" hidden></div></div>`,
  dock: `<div class="pod"><div class="scr"><div class="slot"></div><b class="lcd">Retrofy</b><s><i class="pbar"></i></s></div><div class="btns"><i></i><i></i><i></i></div><div class="strip"></div></div>
    <div class="dock2"><div class="spk l"></div><div class="spk r"></div><div class="dled"></div></div>`,
};
export const DEVICE_NAMES = { turntable: 'Turntable', tapedeck: 'Tape deck', cdplayer: 'CD player', pc: 'PC with CD drive', dock: 'Speaker dock' };
export const deviceHTML = style => DEVICES[style] || DEVICES.turntable;
