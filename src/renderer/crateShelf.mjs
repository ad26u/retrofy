// The crates under the shelf: one per playlist or album. Picking one (a click, or carrying it up to the shelf)
// puts its songs on the shelf. The crates in view fill with covers from their own songs, fetched one
// playlist at a time and only once; a playlist whose songs can't be listed shows its own cover.
const COVERS = 4;

function distinctCovers(tracks) {
  const seen = new Set(), out = [];
  for (const t of tracks || []) {
    if (!t?.imageUrl || seen.has(t.imageUrl)) continue;
    seen.add(t.imageUrl); out.push(t);
    if (out.length === COVERS) break;
  }
  return out;
}

export function createCrateShelf({ host, makeRow, loadTracks, onPick }) {
  const known = new Map();       // source id -> covers
  let sources = [], active = null, busy = false, theme = null;
  const row = makeRow(host, {
    onPick: (list, rect) => { const s = sources.find(x => x.id === list.id); if (!s) return; const trip = makeTrip(active, s.id); api.setActive(s.id); onPick(s, trip); },
    onPage: () => fill(),
  });

  // The way from one crate to another, for whoever moves the songs: where the old ones go home to, and lifting
  // the new ones out. Without a crate to go to (it is on another page) the places are null.
  function makeTrip(oldId, newId) {
    if (!row?.take) return null;
    row.begin(oldId, newId);
    return {
      home: () => (oldId && oldId !== newId ? row.spot(oldId) : null),
      refill: () => (oldId ? row.refill(oldId) : null),
      take: () => row.take(newId),
      end: () => row.end(newId),
    };
  }

  const asList = s => ({ id: s.id, name: s.name, count: Number.isFinite(s.count) ? s.count : null, tracks: known.get(s.id) || (s.imageUrl ? [{ name: s.name, artists: '', imageUrl: s.imageUrl }] : []) });

  async function fill() {
    if (!row || busy) return;
    busy = true;
    try {
      for (;;) {
        const want = row.visible().map(l => sources.find(s => s.id === l.id)).find(s => s && s.listable && !known.has(s.id));
        if (!want) break;
        let tracks = [];
        try { tracks = await loadTracks(want); } catch { tracks = []; }
        const covers = distinctCovers(tracks);
        known.set(want.id, covers.length ? covers : asList(want).tracks);
        row.setTracks(want.id, known.get(want.id));
      }
    } finally { busy = false; }
  }

  const api = {
    live: !!row,
    setSources(list, activeId = active) {
      sources = (list || []).filter(s => s && s.kind !== 'search');
      active = activeId;
      row?.set(sources.map(asList), active);
      row?.showPageOf(active);
      fill();
    },
    setActive(id) { active = id; row?.setActive(id); },
    // songs already loaded for a playlist (the one on the shelf): their covers fill its crate
    know(id, tracks) {
      const c = distinctCovers(tracks);
      if (!c.length) return;
      known.set(id, c); row?.setTracks(id, c);
    },
    setTheme(t) { if (t !== theme) { theme = t; row?.setTheme(t); } },
    refresh() { row?.refresh(); },
  };
  return api;
}
