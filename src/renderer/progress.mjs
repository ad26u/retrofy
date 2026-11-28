export function interpolateProgress({ progressMs, durationMs, isPlaying, sampledAt }, now) {
  const p = isPlaying ? progressMs + (now - sampledAt) : progressMs;
  return Math.max(0, Math.min(durationMs, p));
}

export function formatTime(ms) {
  const s = Math.floor(Math.max(0, ms) / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

const EASE_LIMIT_MS = 1500;
const smooth = u => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

// Fold a fresh Spotify sample in without a visible jump: small drifts are eased out
// over a window long enough that the shown time never runs backwards.
export function reconcileSample(prev, next, now) {
  if (!next) return next;
  const out = { ...next, corr: 0, corrAt: now, corrWin: 1 };
  if (!prev || prev.trackId !== next.trackId || !prev.isPlaying || !next.isPlaying) return out;
  const corr = displayProgress(prev, now) - interpolateProgress(next, now);
  if (Math.abs(corr) > EASE_LIMIT_MS) return out;
  return { ...out, corr, corrWin: Math.max(1200, 1.6 * Math.abs(corr)) };
}

export function displayProgress(s, now) {
  const base = interpolateProgress(s, now);
  if (!s.corr) return base;
  const left = 1 - smooth((now - s.corrAt) / s.corrWin);
  return Math.max(0, Math.min(s.durationMs, base + s.corr * left));
}
