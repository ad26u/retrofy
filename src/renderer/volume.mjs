// The volume: what the knob shows and what Spotify is told. Turning shows at once; Spotify gets the
// latest level (one request at a time), and for a few seconds after you turn it, Spotify's own (older)
// reading doesn't pull the knob back. Some devices can't change volume: then the knob says so.
const HOLD_MS = 3000;

export function createVolume({ send, now = () => Date.now() }) {
  let level = null, fixed = false, touchedAt = -Infinity, inFlight = false, queued = null;
  const listeners = new Set();
  const emit = () => listeners.forEach(f => f({ level, fixed }));
  const clamp = v => Math.max(0, Math.min(1, v));

  async function flush() {
    if (inFlight || queued == null) return;
    const p = queued; queued = null; inFlight = true;
    let r;
    try { r = await send(p); } catch { r = null; } finally { inFlight = false; }
    if (r && r.error === 'NO_VOLUME') { fixed = true; queued = null; emit(); return; }
    flush();
  }

  const api = {
    get level() { return level; },
    get fixed() { return fixed; },
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    // what Spotify says (0..100), or null when this device's volume can't be changed
    fromSpotify(percent) {
      if (percent === undefined) return;
      if (percent === null) { if (!fixed) { fixed = true; emit(); } return; }
      const was = fixed; fixed = false;
      if (now() - touchedAt < HOLD_MS) { if (was) emit(); return; }
      const v = clamp(percent / 100);
      if (was || level == null || Math.abs(v - level) > .004) { level = v; emit(); }
    },
    turn(v) {
      if (fixed) return;
      level = clamp(v); touchedAt = now(); emit();
      queued = Math.round(level * 100); flush();
    },
    nudge(d) { if (!fixed) api.turn((level ?? .5) + d); },
    words() {
      if (fixed) return 'Volume is fixed here';
      return level == null ? 'Volume' : `Volume ${Math.round(level * 100)}%`;
    },
  };
  return api;
}
