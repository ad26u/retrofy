// Which song comes after this one. In order, the list it plays from says so at once; shuffled, or from somewhere else, only
// Spotify knows, and its answer counts only when it already knows about the song that is playing.
export function nextInList(tracks, uri, shuffle) {
  if (shuffle || !uri) return null;
  const i = tracks.findIndex(t => t?.uri === uri), t = i >= 0 ? tracks[i + 1] : null;
  return t?.uri && !t.isSourceCover ? t : null;
}
export function nextInQueue(queue, uri) {
  if (!Array.isArray(queue) || !queue.length) return { track: null, late: false };
  if (queue[0]?.uri !== uri) return { track: null, late: true };
  return { track: queue.slice(1).find(t => t?.uri && t.uri !== uri) || null, late: false };
}
