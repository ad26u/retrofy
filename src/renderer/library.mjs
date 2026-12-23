import { $, isErr } from './ui.mjs';
import { createShelf3d } from './shelf3d.mjs';
import { deck } from './deckController.mjs';
import { createShelfView } from './players3d/shelfView.mjs';
import { canRun3D } from './players3d/stage.mjs';

const aero = window.aero;

export const state = { sources: [], source: null, tracks: [], nextOffset: null, loading: false, query: '', lastSource: null };
const hooks = { onUserSelect: () => {}, onPass: () => {}, onSelection: () => {}, onActivate: () => {}, onDrop: () => {}, onSourceChange: () => {}, onSources: () => {}, onTracks: () => {}, onDeal: () => {}, onAuthLost: () => {} };

let stack;
let lastQuery = '';

export function setHooks(h) { Object.assign(hooks, h); }
export const selectedTrack = () => state.tracks[stack?.selected ?? 0] || null;
export const stackApi = () => stack;

function check(r) {
  if (isErr(r)) {
    if (r.error === 'AUTH_LOST') hooks.onAuthLost();
    throw Object.assign(new Error(r.message), { code: r.error });
  }
  return r;
}

function showEmpty(text) {
  $('lib-empty').hidden = !text;
  $('lib-empty').textContent = text || '';
}

function fillSelect() {
  const sel = $('source-select');
  sel.innerHTML = '';
  const groups = [['Your library', s => s.kind === 'liked'], ['Your playlists', s => s.kind === 'playlist'], ['Albums', s => s.kind === 'album'], ['Spotify and followed', s => s.kind === 'spotify-playlist']];
  for (const [label, f] of groups) {
    const list = state.sources.filter(f);
    if (!list.length) continue;
    const g = document.createElement('optgroup'); g.label = label;
    for (const s of list) { const o = document.createElement('option'); o.value = s.id; o.textContent = s.name; g.appendChild(o); }
    sel.appendChild(g);
  }
}

const sourceCoverItem = s => ({ id: s.id, uri: null, name: s.name, artists: 'Playlist · press Play to start', imageUrl: s.imageUrl, durationMs: 0, isSourceCover: true });

const wait = ms => new Promise(r => setTimeout(r, ms));

// The loaded songs go on the shelf: straight away, or carried there out of their crate.
async function putUp(source, from) {
  if (!from) { stack.setItems(state.tracks); return; }
  await from.gone;
  const at = state.source === source && state.tracks.length ? await from.take() : null;
  if (state.source !== source) return;
  stack.setItems(state.tracks);
  from.end();
  if (state.tracks.length) hooks.onDeal(stack.deal({ from: at }));
}

async function loadSource(source, { from = null } = {}) {
  state.source = source;
  state.tracks = [];
  state.nextOffset = null;
  $('bg-btn').hidden = source.kind === 'search';
  hooks.onSourceChange(source);
  // a crate was picked: the songs on the shelf go back to theirs while the new ones are fetched
  if (from) { from.gone = wait(stack.leave(from.home(), from.refill) ? 280 : 0); showEmpty(''); }
  if (!source.listable) {
    state.tracks = [sourceCoverItem(source)];
    showEmpty('');
    await putUp(source, from);
    return;
  }
  const r = source.kind === 'search'
    ? check(await aero.library.search(state.query, 0))
    : check(await aero.library.tracks(source, 0));
  if (state.source !== source) return;
  state.tracks = r.tracks;
  state.nextOffset = r.nextOffset;
  if (source.kind !== 'search') hooks.onTracks(source.id, r.tracks);
  await putUp(source, from);
  if (state.source === source) showEmpty(r.tracks.length ? '' : source.kind === 'search' ? 'No songs found' : 'This playlist is empty');
}

async function loadMore() {
  const source = state.source;
  if (!source || state.loading || state.nextOffset == null) return;
  state.loading = true;
  try {
    const r = source.kind === 'search'
      ? check(await aero.library.search(state.query, state.nextOffset))
      : check(await aero.library.tracks(source, state.nextOffset));
    if (state.source !== source) return;
    state.tracks = state.tracks.concat(r.tracks);
    state.nextOffset = r.nextOffset;
    stack.setItems(state.tracks, { keepSelection: true });
  } finally { state.loading = false; }
}

function setPanel(t) {
  $('sel-title').textContent = t ? t.name : '—';
  $('sel-artist').textContent = t ? t.artists : '—';
}

// Put a playlist or album on the shelf (from the crates, or the list when there are no crates).
export function chooseSource(id, { from = null } = {}) {
  const s = state.sources.find(x => x.id === id);
  if (!s) return;
  if ($('source-select').value !== id) $('source-select').value = id;
  $('search-input').value = ''; state.query = ''; lastQuery = ''; state.lastSource = s;
  loadSource(s, { from }).catch(() => { from?.end(); showEmpty("Couldn't load this. Try again."); });
}

export async function startLibrary({ onAuthLost }) {
  hooks.onAuthLost = onAuthLost;
  let view = null;
  if (!stack && canRun3D()) { try { view = createShelfView($('scene'), { below: () => $('crates')?.getBoundingClientRect().bottom - 30 }); } catch { view = null; } document.body.classList.toggle('gl-shelf', !!view); }
  if (!stack) stack = createShelf3d({
    view,
    host: $('library'), scene: $('scene'), recs: $('recs'),
    rigs: [$('rig0'), $('rig'), $('rig2')], lip: document.querySelector('#rig2 .lip'),
    deckEl: $('deck'), deck,
  }, {
    onSelect: i => { setPanel(state.tracks[i]); hooks.onSelection(state.tracks[i]); },
    onUserSelect: () => hooks.onUserSelect(),
    onPass: i => hooks.onPass(i),
    onActivate: i => hooks.onActivate(i),
    onDrop: i => hooks.onDrop(i),
    onNearEnd: () => { loadMore().catch(() => {}); },
  });

  state.sources = check(await aero.library.sources());
  fillSelect();
  $('source-select').onchange = () => chooseSource($('source-select').value);

  let t;
  const norm = v => v.trim().replace(/\s+/g, ' ');
  function runSearch() {
    clearTimeout(t);
    const q = norm($('search-input').value);
    if (q.toLowerCase() === lastQuery.toLowerCase()) return; // same words: nothing new to fetch
    lastQuery = q;
    state.query = q;
    if (!q) { if (state.lastSource) loadSource(state.lastSource).catch(() => {}); return; }
    if (state.source?.kind !== 'search') state.lastSource = state.source;
    loadSource({ kind: 'search', id: 'search:' + q, uri: null, name: 'Search', imageUrl: null, listable: true }).catch(() => showEmpty("Search failed. Try again."));
  }
  $('search-input').oninput = () => { clearTimeout(t); t = setTimeout(runSearch, 400); };
  $('search-input').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); runSearch(); } };

  hooks.onSources(state.sources, state.sources[0]?.id || null);
  if (state.sources.length) {
    state.lastSource = state.sources[0];
    await loadSource(state.sources[0]).catch(() => showEmpty("Couldn't load this. Try again."));
  }
}
