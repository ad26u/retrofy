// The words in the room: which ones show, how strongly, and where they go on their sheet.
// Pure layout, so it can be checked without a screen; roomView.mjs draws the result.
import { currentLine } from '../lyrics.mjs';
import { singMs } from '../lyricsView.mjs';

export const SHEET = { w: 1920, h: 800 };
const rtl = s => /[\u0590-\u08ff\ufb1d-\ufefc]/.test(s);
const clamp = v => Math.max(0, Math.min(1, v));

// What the wall says at this moment: the line being sung, how far into it, and the one after it.
// Without words to follow it is the song's name.
export function sayAt(lyr, ms, track) {
  const lines = lyr?.lines || [];
  if (lyr?.kind === 'synced' && lines.length) {
    let i = currentLine(lines, ms);
    const text = k => (lines[k]?.text || '').trim();
    if (i >= 0 && !text(i)) return { key: `gap${i}`, text: '♪', part: 1, next: text(i + 1) };
    if (i < 0) return { key: 'start', title: true, text: track?.name || '', part: 1, next: track?.artists || '' };
    return { key: `l${i}`, text: text(i), part: clamp((ms - lines[i].t) / singMs(lines, i)), next: text(i + 1) };
  }
  return { key: `t${track?.uri || ''}`, title: true, text: track?.name || '', part: 1, next: track?.artists || '' };
}

// Break into rows that fit; the letters get smaller before a line takes more than three rows.
export function rows(text, measure, size, maxW, maxRows = 3) {
  const words = String(text).split(/\s+/).filter(Boolean);
  let s = size, out = [];
  for (; ;) {
    out = [[]]; let w = 0;
    const space = measure(' ', s);
    for (const word of words) {
      const ww = measure(word, s);
      if (w && w + ww > maxW) { out.push([]); w = 0; }
      out.at(-1).push({ word, w: ww }); w += ww + space;
    }
    const widest = Math.max(0, ...out.map(r => r.reduce((a, b) => a + b.w, 0) + space * Math.max(0, r.length - 1)));
    if ((out.length <= maxRows && widest <= maxW) || s <= size * .45) return { size: s, space, rows: out };
    s *= .92;
  }
}

// Every word with its place and strength (1 sung, faint before).
export function layout(say, measure, { size = 172, lead = 1.3 } = {}) {
  if (!say.text) return [];
  const right = rtl(say.text), out = [], main = rows(say.text, measure, size, SHEET.w - 40);
  const total = Math.max(1, say.text.length); let y = 0, seen = 0;
  const put = (r, fit, alpha, blur) => {
    let x = right ? SHEET.w - 20 : 20;
    for (const { word, w } of r) {
      out.push({ word, x, y, size: fit.size, rtl: right, a: alpha(word), blur });
      x += (right ? -1 : 1) * (w + fit.space);
    }
    y += fit.size * lead;
  };
  for (const r of main.rows) put(r, main, word => { const at = seen / total; seen += word.length + 1; return say.title ? 1 : .26 + .74 * clamp((say.part - at) / .1 + .35); }, 0);
  if (say.next) {
    const n = rows(say.next, measure, say.title ? size * .5 : size * .8, SHEET.w - 40, 1);
    if (y + n.size < SHEET.h && rtl(say.next) === right) { if (say.title) y += size * .08; put(n.rows[0], n, () => (say.title ? .62 : .13), say.title ? 0 : 4); }
  }
  return out;
}
