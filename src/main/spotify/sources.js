/** @typedef {{kind:'playlist'|'album'|'liked'|'search'|'spotify-playlist', id:string, uri:string|null, name:string, imageUrl:string|null, listable:boolean}} Source */
/** @typedef {{id:string, uri:string, name:string, artists:string, imageUrl:string|null, durationMs:number}} Track */
/** @typedef {{context_uri?:string, offset?:{uri:string}, uris?:string[]}} PlayBody */

function pickImage(images) {
  if (!Array.isArray(images) || images.length === 0) return null;
  let best = images[0];
  for (const img of images) if (Math.abs((img.width || 0) - 640) < Math.abs((best.width || 0) - 640)) best = img;
  return best.url;
}

/** @returns {Track|null} */
function toTrack(raw, fallbackImage = null) {
  if (!raw || raw.is_local) return null;
  const t = raw.type ? raw : (raw.item || raw.track);
  if (!t || t.type !== 'track' || t.is_local || !t.uri) return null;
  return {
    id: t.id, uri: t.uri, name: t.name,
    artists: (t.artists || []).map(a => a.name).join(', '),
    imageUrl: pickImage(t.album?.images) || fallbackImage,
    durationMs: t.duration_ms,
  };
}

/** @type {Source} */
const LIKED_SOURCE = Object.freeze({ kind: 'liked', id: 'liked', uri: null, name: 'Liked Songs', imageUrl: null, listable: true });

/** @returns {Source} */
function searchSource(query) {
  return { kind: 'search', id: 'search:' + query, uri: null, name: `Search: ${query}`, imageUrl: null, listable: true };
}

/** @returns {PlayBody} */
function buildPlayRequest(source, track, loadedTracks) {
  switch (source.kind) {
    case 'playlist':
    case 'album':
      return track ? { context_uri: source.uri, offset: { uri: track.uri } } : { context_uri: source.uri };
    case 'liked': {
      const i = track ? loadedTracks.findIndex(t => t.uri === track.uri) : 0;
      const from = i < 0 ? [track] : loadedTracks.slice(i);
      return { uris: from.map(t => t.uri) };
    }
    case 'search':
      return { uris: [track.uri] };
    case 'set':
      return { uris: loadedTracks.map(t => t.uri) };
    case 'spotify-playlist':
      return track ? { context_uri: source.uri, offset: { uri: track.uri } } : { context_uri: source.uri };
    default:
      throw new Error(`unknown source kind ${source.kind}`);
  }
}

module.exports = { pickImage, toTrack, LIKED_SOURCE, searchSource, buildPlayRequest };
