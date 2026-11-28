import { $ } from './ui.mjs';

export const SHELF_MAX = 12;
const KEY = 'aero.shelf';

export const onShelf = (list, track) => !!track && list.some(x => x.track.uri === track.uri);

export function addToShelf(list, item) {
  return [item, ...list.filter(x => x.track.uri !== item.track.uri)].slice(0, SHELF_MAX);
}

export function removeFromShelf(list, track) {
  return list.filter(x => x.track.uri !== track.uri);
}

const slimSource = s => ({ kind: s.kind, id: s.id, uri: s.uri, name: s.name, imageUrl: s.imageUrl, listable: s.listable });

export function createShelf({ getSelected, getSource, onPlay }) {
  let list = [];
  try { list = JSON.parse(localStorage.getItem(KEY)) || []; } catch { list = []; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch {} };

  function renderStar() {
    const on = onShelf(list, getSelected());
    const star = $('star-btn');
    star.setAttribute('aria-pressed', String(on));
    star.textContent = on ? '★' : '☆';
    star.title = on ? 'Remove from your shelf' : 'Add to your shelf';
  }

  function render() {
    const el = $('shelf');
    el.innerHTML = '';
    el.hidden = list.length === 0;
    list.forEach(item => {
      const b = document.createElement('div');
      b.className = 'shelf-item';
      b.setAttribute('role', 'button');
      b.tabIndex = 0;
      b.title = `${item.track.name} — ${item.track.artists}`;
      if (item.track.imageUrl) b.style.backgroundImage = `url("${item.track.imageUrl}")`;
      b.onclick = () => onPlay(item.source, item.track);
      b.onkeydown = e => { if (e.key === 'Enter') b.click(); };
      const rm = document.createElement('span');
      rm.className = 'rm';
      rm.textContent = '×';
      rm.title = 'Remove from your shelf';
      rm.onclick = e => { e.stopPropagation(); list = removeFromShelf(list, item.track); save(); render(); };
      b.appendChild(rm);
      el.appendChild(b);
    });
    renderStar();
  }

  $('star-btn').onclick = () => {
    const t = getSelected();
    if (!t || t.isSourceCover) return;
    list = onShelf(list, t) ? removeFromShelf(list, t) : addToShelf(list, { source: slimSource(getSource()), track: t });
    save();
    render();
  };

  render();
  return { refresh: renderStar };
}
