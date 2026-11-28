const BASE = 'https://lrclib.net';
const UA = 'Retrofy 0.1 (personal project)';
const STAMP = /\[(\d+):(\d+(?:\.\d+)?)\]/g;

function parseLrc(text) {
  const out = [];
  for (const raw of String(text || '').split(/\r?\n/)) {
    const stamps = [...raw.matchAll(STAMP)];
    if (!stamps.length) continue;
    const words = raw.replace(STAMP, '').replace(/<\d+:\d+(?:\.\d+)?>/g, '').trim();
    for (const m of stamps) out.push({ t: Math.round((Number(m[1]) * 60 + Number(m[2])) * 1000), text: words });
  }
  return out.sort((a, b) => a.t - b.t);
}

function plainLines(text, durationMs) {
  const rows = String(text || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const span = Math.max(1, durationMs || rows.length * 4000);
  return rows.map((text, i) => ({ t: Math.round((span * i) / rows.length), text }));
}

async function getJson(path, params, fetchImpl) {
  const u = new URL(BASE + path);
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') u.searchParams.set(k, v);
  const res = await fetchImpl(u.toString(), { headers: { 'User-Agent': UA } });
  if (!res.ok) return null;
  return res.json();
}

function fromRecord(rec, durationMs) {
  if (!rec) return null;
  if (rec.syncedLyrics) return { kind: 'synced', lines: parseLrc(rec.syncedLyrics) };
  if (rec.instrumental) return { kind: 'instrumental', lines: [] };
  if (rec.plainLyrics) return { kind: 'plain', lines: plainLines(rec.plainLyrics, durationMs) };
  return null;
}

async function fetchLyrics(track, fetchImpl = fetch) {
  const none = { kind: 'none', lines: [] };
  if (!track || !track.name) return none;
  const artist = String(track.artists || '').split(',')[0].trim();
  const base = { track_name: track.name, artist_name: artist };
  try {
    const exact = await getJson('/api/get', { ...base, duration: track.durationMs ? Math.round(track.durationMs / 1000) : undefined }, fetchImpl);
    const hit = fromRecord(exact, track.durationMs);
    if (hit) return hit;
    const results = (await getJson('/api/search', base, fetchImpl)) || [];
    const list = Array.isArray(results) ? results : [];
    const best = list.find(r => r.syncedLyrics) || list.find(r => r.instrumental) || list.find(r => r.plainLyrics);
    return fromRecord(best, track.durationMs) || none;
  } catch {
    return none;
  }
}

module.exports = { parseLrc, fetchLyrics };
