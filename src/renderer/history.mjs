// Local listening history: built from what actually plays, kept on this computer only.
export const COUNT_AFTER_MS = 30000; // like Spotify: 30s of listening = one play
const MAX_GAP_MS = 15000;            // longer gaps (sleep, lag) are not listening; hidden-window checks are ~10s
const KEEP_DAYS = 120;
const MAX_PLAYS = 4000;
const DAY = 86400000;

const pad = n => String(n).padStart(2, '0');
const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

export function createListenLog({ load = () => null, save = () => {} } = {}) {
  let data = { plays: [], ms: {} };
  try { const d = load(); if (d && Array.isArray(d.plays) && d.ms) data = d; } catch {}
  let session = null;
  let unsaved = 0;

  function trim(now) {
    const cut = now - KEEP_DAYS * DAY;
    data.plays = data.plays.filter(p => p.at >= cut).slice(-MAX_PLAYS);
    const cutKey = dayKey(cut);
    for (const k of Object.keys(data.ms)) if (k < cutKey) delete data.ms[k];
  }
  function persist(now) { trim(now); unsaved = 0; try { save(data); } catch {} }

  return {
    tick(track, playing, now) {
      if (!track || !track.uri) { session = null; return; }
      if (!session || session.uri !== track.uri) { session = { uri: track.uri, ms: 0, counted: false, last: now }; return; }
      const dt = now - session.last;
      session.last = now;
      if (!playing || dt <= 0 || dt > MAX_GAP_MS) return;
      session.ms += dt;
      const k = dayKey(now);
      data.ms[k] = (data.ms[k] || 0) + dt;
      unsaved += dt;
      if (!session.counted && session.ms >= COUNT_AFTER_MS) {
        session.counted = true;
        data.plays.push({ uri: track.uri, id: track.id, name: track.name, artists: track.artists, imageUrl: track.imageUrl || null, at: now });
        persist(now);
      } else if (unsaved >= 15000) persist(now);
    },
    flush(now = Date.now()) { if (unsaved > 0) persist(now); },
    data: () => data,
  };
}

const top = (counts, n = 5) => [...counts.values()].sort((a, b) => b.count - a.count || b.last - a.last).slice(0, n);

export function summarize(data, now, days = 7) {
  const from = days == null ? -Infinity : now - days * DAY;
  const fromKey = days == null ? '' : dayKey(from + DAY);
  const plays = data.plays.filter(p => p.at >= from && p.at <= now);
  const ms = Object.entries(data.ms).filter(([k]) => k >= fromKey && k <= dayKey(now)).reduce((s, [, v]) => s + v, 0);
  const tracks = new Map(), artists = new Map();
  for (const p of plays) {
    const t = tracks.get(p.uri) || { track: { id: p.id, uri: p.uri, name: p.name, artists: p.artists, imageUrl: p.imageUrl }, count: 0, last: 0 };
    t.count++; t.last = Math.max(t.last, p.at); tracks.set(p.uri, t);
    for (const name of String(p.artists || '').split(', ').filter(Boolean)) {
      const a = artists.get(name) || { name, count: 0, last: 0 };
      a.count++; a.last = Math.max(a.last, p.at); artists.set(name, a);
    }
  }
  return {
    minutes: Math.round((ms / 60000) * 10) / 10,
    plays: plays.length,
    topTracks: top(tracks).map(({ track, count }) => ({ track, count })),
    topArtists: top(artists).map(({ name, count }) => ({ name, count })),
  };
}
