const { toTrack, pickImage } = require('./sources');

const PAGE = 50;
const SEARCH_PAGE = 10;

const compact = arr => arr.filter(Boolean);

async function getMe(client) {
  const me = await client.request('GET', '/me');
  return { id: me.id, displayName: me.display_name || me.id };
}

async function pageAll(client, path) {
  const out = [];
  for (let offset = 0; ; offset += PAGE) {
    const d = await client.request('GET', path, { query: { limit: PAGE, offset } });
    out.push(...(d?.items || []));
    if (!d?.next) return out;
  }
}

async function getMyPlaylists(client, userId) {
  const items = await pageAll(client, '/me/playlists');
  return compact(items).map(p => {
    const listable = p.owner?.id === userId || !!p.collaborative;
    return { kind: listable ? 'playlist' : 'spotify-playlist', id: p.id, uri: p.uri, name: p.name, imageUrl: pickImage(p.images), listable, count: Number.isFinite(p.tracks?.total) ? p.tracks.total : Number.isFinite(p.items?.total) ? p.items.total : null };
  });
}

async function getSavedAlbums(client) {
  const items = await pageAll(client, '/me/albums');
  return compact(items).map(({ album: a }) => a && ({ kind: 'album', id: a.id, uri: a.uri, name: a.name, imageUrl: pickImage(a.images), listable: true, count: Number.isFinite(a.total_tracks) ? a.total_tracks : null })).filter(Boolean);
}

async function listTracks(client, source, { offset = 0 } = {}) {
  if (source.kind === 'search') {
    const q = source.id.slice('search:'.length);
    const d = await client.request('GET', '/search', { query: { q, type: 'track', limit: SEARCH_PAGE, offset } });
    const items = d?.tracks?.items || [];
    return { tracks: compact(items.map(t => toTrack(t))), nextOffset: items.length === SEARCH_PAGE ? offset + SEARCH_PAGE : null };
  }
  let path; let fallback = null;
  if (source.kind === 'playlist') path = `/playlists/${source.id}/items`;
  else if (source.kind === 'album') { path = `/albums/${source.id}/tracks`; fallback = source.imageUrl; }
  else if (source.kind === 'liked') path = '/me/tracks';
  else return { tracks: [], nextOffset: null };
  const d = await client.request('GET', path, { query: { limit: PAGE, offset } });
  const items = d?.items || [];
  return { tracks: compact(items.map(i => toTrack(i, fallback))), nextOffset: d?.next ? offset + PAGE : null };
}

const getPlayer = client => client.request('GET', '/me/player');

async function getQueue(client) {
  const d = await client.request('GET', '/me/player/queue');
  if (!d) return [];
  return compact([d.currently_playing, ...(d.queue || [])].map(t => toTrack(t)));
}

async function getRecentlyPlayed(client) {
  const d = await client.request('GET', '/me/player/recently-played', { query: { limit: 10 } });
  return compact((d?.items || []).map(i => toTrack(i)));
}

async function getDevices(client) {
  const d = await client.request('GET', '/me/player/devices');
  return d?.devices || [];
}

const play = (client, deviceId, body) => client.request('PUT', '/me/player/play', { query: { device_id: deviceId }, body });
const pause = client => client.request('PUT', '/me/player/pause');
const resume = client => client.request('PUT', '/me/player/play');
const next = client => client.request('POST', '/me/player/next');
const previous = client => client.request('POST', '/me/player/previous');
const seek = (client, positionMs) => client.request('PUT', '/me/player/seek', { query: { position_ms: Math.max(0, Math.round(positionMs)) } });
const setVolume = (client, percent) => client.request('PUT', '/me/player/volume', { query: { volume_percent: percent } });
const transfer = (client, deviceId, play = false) => client.request('PUT', '/me/player', { body: { device_ids: [deviceId], play } });

// Your top songs and artists on Spotify. range: short_term (~4 weeks), medium_term (~6 months), long_term (~1 year).
async function getTop(client, range, limit = 5) {
  const query = { time_range: range, limit };
  const t = await client.request('GET', '/me/top/tracks', { query });
  const a = await client.request('GET', '/me/top/artists', { query });
  return {
    tracks: compact((t?.items || []).map(x => toTrack(x))),
    artists: compact((a?.items || []).map(x => x && { id: x.id, name: x.name, imageUrl: pickImage(x.images) })),
  };
}

module.exports = { getTop, getMe, getMyPlaylists, getSavedAlbums, listTracks, getPlayer, getQueue, getRecentlyPlayed, getDevices, play, pause, resume, next, previous, seek, transfer, setVolume };
