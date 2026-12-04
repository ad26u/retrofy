import { $ } from './ui.mjs';
import { pickSet, swapPick } from './dig.mjs';
import { eraOf, esc, artVar } from './eras.mjs';

// Dig: flip fast through the shelf, slow down, and pull a few songs out one by one.
const wait = ms => new Promise(r => setTimeout(r, ms));
const reduce = () => { try { return !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

export function createDig({ shelf, tracks, onPlaySet, playSound = () => {} }) {
  let n = 3, picks = [], busy = false;
  const host = $('library');
  const words = () => eraOf(document.body.dataset.theme);
  const showCount = () => { $('dig-count').textContent = `${n} ${n === 1 ? words().one : words().many}`; };
  const setCount = v => { n = Math.max(1, Math.min(5, v)); showCount(); };
  $('dig-minus').onclick = () => setCount(n - 1);
  $('dig-plus').onclick = () => setCount(n + 1);

  function pickHTML(i, k) {
    const t = tracks()[i];
    return `<div class="art" style="${artVar(t.imageUrl)}"></div><h4>${esc(t.name)}</h4><p>${esc(t.artists)}</p><button data-n="${k}">↻ Change</button>`;
  }
  function addPick(i, k) {
    const el = document.createElement('div');
    el.className = 'pick';
    el.innerHTML = pickHTML(i, k);
    $('dig-set').appendChild(el);
    const a = shelf().frontRect(i), b = el.querySelector('.art').getBoundingClientRect();
    if (a && b.width && el.animate && !reduce()) {
      el.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width})`, opacity: 0.6 }, { transform: 'none', opacity: 1 }],
        { duration: 650, easing: 'cubic-bezier(.34,1.4,.64,1)' });
    }
  }
  function close() { $('dig-set').hidden = true; $('dig-bar').hidden = true; host.classList.remove('dim'); }

  async function dig() {
    const s = shelf(), count = tracks().filter(t => !t.isSourceCover).length;
    if (busy || !s || !count || s.locked) return;
    busy = true; close(); s.lock(true);
    try {
      const quick = reduce();
      for (let k = 0, d = 140; k < (quick ? 0 : 12); k++, d *= 1.14) { s.select(Math.floor(Math.random() * tracks().length)); await wait(d); }
      picks = pickSet(tracks().length, n).filter(i => !tracks()[i].isSourceCover);
      $('dig-set').innerHTML = ''; $('dig-set').hidden = false; host.classList.add('dim');
      for (let k = 0; k < picks.length; k++) { s.select(picks[k]); await wait(quick ? 0 : 700); addPick(picks[k], k); playSound('select'); }
      $('dig-bar').hidden = false;
    } finally { s.lock(false); busy = false; }
  }

  $('dig-set').addEventListener('click', e => {
    const b = e.target.closest('button[data-n]');
    if (!b) return;
    const k = +b.dataset.n;
    picks = swapPick(picks, k, tracks().length);
    const card = b.closest('.pick'), i = picks[k];
    const swap = () => { card.innerHTML = pickHTML(i, k); card.animate?.([{ transform: 'rotateY(-90deg)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.34,1.4,.64,1)' }); };
    const out = card.animate?.([{ transform: 'rotateY(0)' }, { transform: 'rotateY(90deg)' }], { duration: 180 });
    if (out) out.onfinish = swap; else swap();
    playSound('select');
  });
  $('dig-btn').onclick = dig;
  $('dig-again').onclick = dig;
  $('dig-play').onclick = () => { const set = picks.slice(); close(); if (set.length) { shelf().select(set[0]); setTimeout(() => onPlaySet(set), 450); } };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('dig-set').hidden) close(); });

  return { dig, close, refreshWords: showCount, get open() { return !$('dig-set').hidden; } };
}
