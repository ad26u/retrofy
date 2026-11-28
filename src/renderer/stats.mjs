import { $ } from './ui.mjs';
import { summarize } from './history.mjs';

const RANGES = [['week', 'This week', 7], ['month', 'This month', 30], ['all', 'All time', null]];
const SPOTIFY_LABELS = { week: 'Last 4 weeks', month: '6 months', all: 'Year' }; // Spotify's own ranges
const STATS_SOURCE = { kind: 'search', id: 'stats', uri: null, name: 'What you listened to', imageUrl: null, listable: true };

export function formatListenTime(minutes) {
  const m = Math.round(minutes);
  if (m < 60) return `${m} min`;
  return m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} h`;
}

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

export function createStats({ getData, onPlay, getSpotifyTop = async () => ({ error: 'SPOTIFY' }), grantPermission = async () => false, now = () => Date.now() }) {
  const root = $('stats');
  let range = 'week';
  let src = 'local';
  let fetchSeq = 0;

  function row(kind, rank, name, sub, count, imageUrl) {
    const r = el('div', `st-row st-${kind}`);
    r.append(el('span', 'st-rank', String(rank)));
    if (kind === 'song') {
      const art = el('i', 'st-art');
      if (imageUrl) art.style.backgroundImage = `url("${imageUrl}")`;
      r.append(art);
    }
    const txt = el('div', 'st-txt');
    txt.append(el('div', 'st-name', name));
    if (sub) txt.append(el('div', 'st-sub dim', sub));
    r.append(txt);
    if (count != null) r.append(el('span', 'st-count dim', `${count} ${count === 1 ? 'play' : 'plays'}`));
    return r;
  }

  function fillLists(tracks, artists) {
    const songs = root.querySelector('.st-songs'), arts = root.querySelector('.st-artists');
    songs.innerHTML = ''; arts.innerHTML = '';
    tracks.forEach(({ track, count }, i) => {
      const r = row('song', i + 1, track.name, track.artists, count, track.imageUrl);
      r.setAttribute('role', 'button'); r.tabIndex = 0; r.title = 'Play';
      r.onclick = () => { close(); onPlay(STATS_SOURCE, track); };
      r.onkeydown = e => { if (e.key === 'Enter') r.click(); };
      songs.append(r);
    });
    artists.forEach(({ name, count }, i) => arts.append(row('artist', i + 1, name, null, count)));
  }

  function setChrome() {
    root.querySelectorAll('[data-src]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.src === src)));
    root.querySelectorAll('[data-range]').forEach(b => {
      b.textContent = src === 'spotify' ? SPOTIFY_LABELS[b.dataset.range] : RANGES.find(r => r[0] === b.dataset.range)[1];
      b.setAttribute('aria-pressed', String(b.dataset.range === range));
    });
    root.querySelector('.st-nums').hidden = src === 'spotify';
    root.querySelector('.st-perm').hidden = true;
    root.querySelector('.st-note').hidden = true;
  }

  async function renderSpotify() {
    const my = ++fetchSeq;
    root.querySelector('.st-empty').hidden = true;
    const r = await getSpotifyTop(range);
    if (my !== fetchSeq || src !== 'spotify') return; // a newer choice was made meanwhile
    if (r && r.error === 'NEEDS_PERMISSION') { root.querySelector('.st-lists').hidden = true; root.querySelector('.st-perm').hidden = false; return; }
    if (!r || r.error) { root.querySelector('.st-lists').hidden = true; root.querySelector('.st-note').hidden = false; return; }
    root.querySelector('.st-lists').hidden = false;
    fillLists(r.tracks.map(track => ({ track, count: null })), r.artists.map(a => ({ name: a.name, count: null })));
  }

  function render() {
    setChrome();
    if (src === 'spotify') { renderSpotify(); return; }
    const days = RANGES.find(r => r[0] === range)[2];
    const s = summarize(getData(), now(), days);
    root.querySelector('.st-time').textContent = formatListenTime(s.minutes);
    root.querySelector('.st-plays').textContent = String(s.plays);
    fillLists(s.topTracks, s.topArtists);
    const empty = s.plays === 0 && s.minutes === 0;
    root.querySelector('.st-empty').hidden = !empty;
    root.querySelector('.st-lists').hidden = empty;
  }

  function build() {
    root.innerHTML = '';
    const head = el('div', 'st-head');
    head.append(el('h3', null, 'What you listened to'));
    const x = el('div', 'btn small-btn st-close', '×'); x.setAttribute('role', 'button'); x.tabIndex = 0; x.title = 'Close (Esc)'; x.onclick = () => close();
    head.append(x);
    const srcs = el('div', 'st-tabs st-srcs');
    for (const [id, label] of [['local', 'On Retrofy'], ['spotify', 'On Spotify']]) {
      const b = el('div', 'btn small-btn', label); b.dataset.src = id; b.setAttribute('role', 'button'); b.tabIndex = 0;
      b.onclick = () => { src = id; render(); };
      srcs.append(b);
    }
    const tabs = el('div', 'st-tabs');
    for (const [id, label] of RANGES) {
      const b = el('div', 'btn small-btn', label); b.dataset.range = id; b.setAttribute('role', 'button'); b.tabIndex = 0;
      b.onclick = () => { range = id; render(); };
      tabs.append(b);
    }
    const nums = el('div', 'st-nums');
    const n1 = el('div', 'st-num'); n1.append(el('b', 'st-time'), el('span', 'dim', 'listening'));
    const n2 = el('div', 'st-num'); n2.append(el('b', 'st-plays'), el('span', 'dim', 'songs played'));
    nums.append(n1, n2);
    const lists = el('div', 'st-lists');
    const c1 = el('div', 'st-col'); c1.append(el('h4', null, 'Top songs'), el('div', 'st-songs'));
    const c2 = el('div', 'st-col'); c2.append(el('h4', null, 'Top artists'), el('div', 'st-artists'));
    lists.append(c1, c2);
    const empty = el('p', 'st-empty dim', 'Nothing yet. A song shows up here after 30 seconds of listening.');
    const perm = el('div', 'st-perm');
    perm.append(el('p', 'dim', 'Retrofy needs your permission once to read your top songs from Spotify.'));
    const allow = el('div', 'btn small-btn', 'Allow in browser'); allow.setAttribute('role', 'button'); allow.tabIndex = 0;
    allow.onclick = async () => { allow.textContent = 'Waiting for Spotify…'; try { await grantPermission(); } finally { allow.textContent = 'Allow in browser'; } render(); };
    perm.append(allow);
    perm.hidden = true;
    const note = el('p', 'st-note dim', "Couldn't load your Spotify stats. Try again in a moment.");
    note.hidden = true;
    root.append(head, srcs, tabs, nums, lists, empty, perm, note);
  }

  function open() { render(); root.parentElement.hidden = false; root.hidden = false; }
  function close() { root.hidden = true; root.parentElement.hidden = true; }

  build();
  root.parentElement.addEventListener('click', e => { if (e.target === root.parentElement) close(); });
  return { open, close, toggle: () => (root.hidden ? open() : close()), get isOpen() { return !root.hidden; } };
}
